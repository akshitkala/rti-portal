import { readFile } from "fs/promises";
import path from "path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Appeal, Application } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { canViewAppeal } from "@/lib/appeals";
import { findApplicationDocument, getDocumentSource, isIssuedReply } from "@/lib/documents";
import { documentDownloadHeaders } from "@/lib/document-download";
import { downloadFromGridFS } from "@/lib/gridfs";

export async function GET(_, { params }) {
  try {
    const user = await requireUser(["citizen", "faa", "admin"]);
    const { id, docId } = await params;

    await connectDb();
    const appeal = await Appeal.findById(id).lean();
    if (!appeal) throw new Error("Appeal not found");
    if (!canViewAppeal(user, appeal)) throw new Error("FORBIDDEN");

    const app = await Application.findById(appeal.application).lean();
    if (!app) throw new Error("Application not found");

    const doc = findApplicationDocument(app, docId);
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const isRelevant =
      getDocumentSource(doc) === "citizen" || (Boolean(doc.includeInReply) && isIssuedReply(app));
    if (!isRelevant) {
      throw new Error("FORBIDDEN");
    }

    if (doc.gridfsId) {
      const result = await downloadFromGridFS(doc.gridfsId);
      if (!result) {
        return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
      }
      return new NextResponse(Readable.toWeb(result.stream), {
        status: 200,
        headers: documentDownloadHeaders(doc, {
          fallbackName: result.file.filename,
          contentType: result.file.contentType,
          length: result.file.length,
        }),
      });
    }

    if (doc.path) {
      try {
        const legacyBuffer = await readFile(path.join(process.cwd(), "uploads", path.basename(doc.path)));
        return new NextResponse(legacyBuffer, {
          status: 200,
          headers: documentDownloadHeaders(doc, { fallbackName: path.basename(doc.path), length: legacyBuffer.length }),
        });
      } catch {
        return NextResponse.json({ error: "Legacy file not found on disk" }, { status: 404 });
      }
    }

    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  } catch (e) {
    return errorResponse(e);
  }
}
