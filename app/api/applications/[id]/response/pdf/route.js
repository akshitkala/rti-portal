import path from "path";
import PDFDocument from "pdfkit";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Application } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { canManageApplication } from "@/lib/permissions";
import { errorResponse } from "@/lib/http";

const LATIN_FONT = path.join(process.cwd(), "lib", "fonts", "NotoSans-Regular.ttf");
const DEVANAGARI_FONT = path.join(process.cwd(), "lib", "fonts", "NotoSansDevanagari-Regular.ttf");
const DEVANAGARI_RE = /([\u0900-\u097F\uA8E0-\uA8FF\u1CD0-\u1CFF]+)/;

function writeMixedParagraph(doc, text, options = {}) {
  const parts = String(text || "").split(DEVANAGARI_RE).filter((p) => p.length > 0);
  if (parts.length === 0) {
    doc.font(LATIN_FONT).text("", options);
    return;
  }
  parts.forEach((part, index) => {
    const isDevanagari = DEVANAGARI_RE.test(part);
    const isLast = index === parts.length - 1;
    doc.font(isDevanagari ? DEVANAGARI_FONT : LATIN_FONT).text(part, {
      ...options,
      continued: !isLast,
    });
  });
}

function buildResponsePdf(app) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 54,
      info: { Title: `RTI Response - ${app.reference}` },
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(14);
    writeMixedParagraph(doc, `RTI Reference: ${app.reference}`);
    doc.moveDown(0.3);
    doc.fontSize(12);
    writeMixedParagraph(doc, `Subject: ${app.subject}`);
    if (app.department) {
      doc.moveDown(0.2);
      doc.fontSize(10);
      writeMixedParagraph(doc, `Department: ${app.department}`);
    }
    doc.moveDown(0.8);
    doc.font(LATIN_FONT).fontSize(12).text("Official Response");
    doc.moveDown(0.4);
    doc.fontSize(11);

    const paragraphs = String(app.officialResponse.body).split(/\r?\n/);
    for (const para of paragraphs) {
      if (para.trim() === "") {
        doc.moveDown(0.5);
      } else {
        writeMixedParagraph(doc, para, { lineGap: 3 });
      }
    }

    doc.end();
  });
}

export async function GET(_, { params }) {
  try {
    const user = await requireUser();
    await connectDb();
    const app = await Application.findById((await params).id).populate("citizen", "name");
    if (!app) throw new Error("Application not found");
    if (user.role === "citizen" && String(app.citizen._id) !== user.id) throw new Error("FORBIDDEN");
    if (user.role === "officer" && !canManageApplication(user, app)) throw new Error("FORBIDDEN");
    if (!app.officialResponse?.body) throw new Error("Official response not published");
    const pdfBuffer = await buildResponsePdf(app);
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${app.reference}-response.pdf"`,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
