import pdf from "pdf-parse/lib/pdf-parse.js";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Application } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { canManageApplication } from "@/lib/permissions";
import { errorResponse } from "@/lib/http";
import { audit } from "@/lib/audit";
import { createEmbedding } from "@/lib/ai";
import { uploadToGridFS } from "@/lib/gridfs";
import { filterVisibleDocuments } from "@/lib/documents";

const allowed = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE = 8 * 1024 * 1024;

export async function POST(req, { params }) {
  try {
    const user = await requireUser(["citizen", "officer", "admin"]);
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) throw new Error("A file is required");
    if (file.size === 0) throw new Error("File cannot be empty");
    if (!allowed.includes(file.type) || file.size > MAX_SIZE) {
      throw new Error("Use a PDF, PNG, or JPEG smaller than 8 MB");
    }

    await connectDb();
    const app = await Application.findById((await params).id);
    if (!app) throw new Error("Application not found");
    if (user.role === "citizen" && String(app.citizen) !== user.id) {
      throw new Error("FORBIDDEN");
    }
    if (user.role !== "citizen" && !canManageApplication(user, app)) {
      throw new Error("FORBIDDEN");
    }

    const source = user.role === "citizen" ? "citizen" : user.role === "officer" ? "officer" : "admin";
    const buffer = Buffer.from(await file.arrayBuffer());
    const gridfsId = await uploadToGridFS({
      buffer,
      filename: file.name,
      contentType: file.type,
      metadata: {
        applicationId: String(app._id),
        reference: app.reference,
        source,
        uploadedBy: user.id,
      },
    });

    let extractedText = "";
    if (file.type === "application/pdf") {
      try {
        extractedText = (await pdf(buffer)).text.slice(0, 20000);
      } catch {
        extractedText = "";
      }
    }

    let embedding = [];
    if (extractedText) {
      try {
        embedding = await createEmbedding(extractedText);
      } catch {
        embedding = [];
      }
    }

    app.documents.push({
      originalName: file.name,
      gridfsId,
      mimeType: file.type,
      size: file.size,
      source,
      uploadedBy: user.id,
      uploadedAt: new Date(),
      includeInReply: false,
      extractedText,
      embedding,
    });

    await app.save();
    await audit(user.id, "document.uploaded", "Application", app._id, {
      name: file.name,
      source,
      gridfsId: String(gridfsId),
      textExtracted: Boolean(extractedText),
    });

    const plainApp = app.toObject();
    plainApp.documents = filterVisibleDocuments(user, plainApp);

    return NextResponse.json({
      document: app.documents.at(-1),
      application: plainApp,
      textExtracted: Boolean(extractedText),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
