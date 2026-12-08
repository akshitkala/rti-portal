import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("dashboards preload data on server and guard against client-side fetch-after-render", () => {
  for (const pagePath of ["app/dashboard/citizen/page.jsx", "app/dashboard/officer/page.jsx"]) {
    const src = read(pagePath);
    assert.ok(src.includes("getPortalInitialData"), `${pagePath} must preload initialData via getPortalInitialData`);
    assert.ok(src.includes("initialData={initialData}"), `${pagePath} must pass initialData to Portal`);
  }

  const faaPage = read("app/dashboard/faa/page.jsx");
  assert.ok(faaPage.includes("getFaaInitialData"), "app/dashboard/faa/page.jsx must preload via getFaaInitialData");
  assert.ok(faaPage.includes("initialAppeals={appeals}"), "app/dashboard/faa/page.jsx must pass initialAppeals to FaaPortal");

  const portal = read("components/portal.jsx");
  assert.ok(portal.includes("if (initialData) return;"), "Portal must skip on-mount API waterfall when initialData is provided");

  const faaPortal = read("components/faa-portal.jsx");
  assert.ok(faaPortal.includes("if (initialAppeals) return;"), "FaaPortal must skip on-mount API waterfall when initialAppeals is provided");
});

test("AuthModalProvider does not re-fetch /api/auth/me on every pathname change and sessionUser is cached per request", () => {
  const authModal = read("components/auth-modal.jsx");
  assert.ok(!authModal.includes("[pathname, refreshUser]"), "AuthModalProvider must not re-fetch /api/auth/me on every pathname change");

  const auth = read("lib/auth.js");
  assert.ok(auth.includes("cache("), "lib/auth.js must wrap sessionUser with React.cache()");
});
