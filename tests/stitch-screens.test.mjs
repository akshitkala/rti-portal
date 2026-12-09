import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

test("Landing, Auth, and Tracking routes implement Stitch desktop & mobile screens", () => {
  const landing = read("app/page.jsx");
  assert.match(landing, /id="landing-mobile-drawer"/);
  assert.match(landing, /aria-controls="landing-mobile-drawer"/);
  assert.match(landing, /id="how-it-works"/);
  assert.match(landing, /id="faq"/);

  const auth = read("components/auth-modal.jsx");
  assert.match(auth, /export function AuthStandalonePage/);
  assert.doesNotMatch(auth, /Quick fill a sample account/);
  assert.doesNotMatch(auth, /Citizen portal/);
  assert.match(auth, /pattern="\[6-9\]\[0-9\]\{9\}"/);
  assert.match(auth, /minLength=\{isLogin \? undefined : 10\}/);

  const login = read("app/(auth)/login/page.jsx");
  assert.match(login, /AuthStandalonePage mode="login"/);
  const register = read("app/(auth)/register/page.jsx");
  assert.match(register, /AuthStandalonePage mode="register"/);

  const track = read("app/track/page.jsx");
  assert.match(track, /WorkspaceShell/);
  assert.match(track, /Track by reference number/);
  assert.match(track, /lg:grid-cols-12/);
});

test("Citizen, Officer, FAA, and Admin views cover all Stitch screens and states", () => {
  const portal = read("components/portal.jsx");
  for (const view of ['urlView === "new"', 'urlView === "appeals"', 'urlView === "documents"', 'urlView === "list"']) {
    assert.ok(portal.includes(view), `Expected Citizen portal to handle ${view}`);
  }
  for (const scope of ['scope === "urgent"', 'scope === "paused"', 'scope === "transferred"', 'scope === "closed"']) {
    assert.ok(portal.includes(scope), `Expected Officer desk to handle ${scope}`);
  }

  const faa = read("components/faa-portal.jsx");
  assert.match(faa, /view === "hearings"/);
  assert.match(faa, /view === "orders"/);
  assert.match(faa, /Appellate hearings/);
  assert.match(faa, /Issued orders/);

  const authorities = read("app/dashboard/admin/authorities/page.jsx");
  assert.match(authorities, /Authorities (&amp;|&) departments/);
  assert.match(authorities, /lg:grid-cols-12/);
  assert.doesNotMatch(authorities, /bg-slate-50|text-navy/);
});
