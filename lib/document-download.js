export function documentDownloadHeaders(doc, { fallbackName, contentType, length } = {}) {
  const filename = String(doc?.originalName || fallbackName || "document").split(/[\\/]/).pop() || "document";
  const asciiName = filename.replace(/[^A-Za-z0-9._-]/g, "_") || "document";
  const encodedName = encodeURIComponent(filename).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );

  return {
    "Content-Type": doc?.mimeType || contentType || "application/octet-stream",
    "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    ...(Number.isFinite(length) ? { "Content-Length": String(length) } : {}),
  };
}
