import test from "node:test";
import assert from "node:assert/strict";
import { documentDownloadHeaders } from "../lib/document-download.js";

test("download headers preserve the original name and include a Unicode-safe filename", () => {
  const headers = documentDownloadHeaders({
    originalName: "सूचना आवेदन.pdf",
    mimeType: "application/pdf",
  }, { fallbackName: "gridfs-id", length: 696 });

  assert.equal(headers["Content-Type"], "application/pdf");
  assert.equal(headers["Content-Length"], "696");
  assert.match(headers["Content-Disposition"], /filename="_+_+\.pdf"/);
  assert.match(headers["Content-Disposition"], /filename\*=UTF-8''%E0%A4/);
});

test("GridFS filename is used when legacy application metadata has no original name", () => {
  const headers = documentDownloadHeaders({}, { fallbackName: "original-scan.png" });
  assert.match(headers["Content-Disposition"], /filename="original-scan\.png"/);
});
