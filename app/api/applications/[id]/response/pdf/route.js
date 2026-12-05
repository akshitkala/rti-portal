import path from "path";
import PDFDocument from "pdfkit";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Application } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { canManageApplication } from "@/lib/permissions";
import { errorResponse } from "@/lib/http";
import { normalizeLang } from "@/lib/i18n";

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

function buildResponsePdf(app, lang = "en") {
  const isHi = normalizeLang(lang) === "hi";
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
    writeMixedParagraph(doc, `${isHi ? "आरटीआई संदर्भ" : "RTI Reference"}: ${app.reference}`);
    doc.moveDown(0.3);
    doc.fontSize(12);
    writeMixedParagraph(doc, `${isHi ? "विषय" : "Subject"}: ${app.subject}`);
    if (app.department) {
      doc.moveDown(0.2);
      doc.fontSize(10);
      writeMixedParagraph(doc, `${isHi ? "विभाग" : "Department"}: ${app.department}`);
    }
    doc.moveDown(0.8);
    doc.fontSize(12);
    writeMixedParagraph(doc, isHi ? "आधिकारिक उत्तर" : "Official Response");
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

    if (app.pioDecision?.outcome) {
      doc.moveDown(0.8);
      doc.fontSize(10);
      writeMixedParagraph(
        doc,
        `${isHi ? "निर्णय परिणाम" : "Decision outcome"}: ${app.pioDecision.outcome}`
      );
      if (app.pioDecision.reasons) {
        writeMixedParagraph(
          doc,
          `${isHi ? "कारण" : "Reasons"}: ${app.pioDecision.reasons}`
        );
      }
      if (app.pioDecision.appealParticulars) {
        writeMixedParagraph(
          doc,
          `${isHi ? "प्रथम अपील विवरण" : "Appeal rights"}: ${
            isHi
              ? "आरटीआई अधिनियम धारा 19(1) के अंतर्गत 30 दिनों के भीतर प्रथम अपीलीय प्राधिकारी के समक्ष प्रथम अपील दायर की जा सकती है।"
              : app.pioDecision.appealParticulars
          }`
        );
      }
    }

    doc.end();
  });
}

export async function GET(req, { params }) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const lang = normalizeLang(url.searchParams.get("lang") || req.cookies?.get("rti_lang")?.value);
    await connectDb();
    const app = await Application.findById((await params).id).populate("citizen", "name");
    if (!app) throw new Error("Application not found");
    if (user.role === "citizen" && String(app.citizen._id) !== user.id) throw new Error("FORBIDDEN");
    if (user.role !== "citizen" && !canManageApplication(user, app)) throw new Error("FORBIDDEN");
    if (!app.officialResponse?.body) throw new Error("Official response not published");
    const pdfBuffer = await buildResponsePdf(app, lang);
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
