import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const PORT = process.env.PORT || "3105";
const BASE_URL = `http://localhost:${PORT}`;
const BUILD_DIR = process.env.NEXT_DIST_DIR || ".next";

async function main() {
  if (!fs.existsSync(path.join(process.cwd(), BUILD_DIR, "BUILD_ID"))) {
    console.error("Missing " + BUILD_DIR + " production build. Run `npm run build` first.");
    process.exit(1);
  }

  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri("rti_portal_e2e");

  const env = {
    ...process.env,
    NODE_ENV: "production",
    PORT,
    MONGODB_URI: uri,
    JWT_SECRET: process.env.JWT_SECRET || "e2e-test-jwt-secret-0123456789abcdef0123456789abcdef",
    AUTH_SECRET: process.env.AUTH_SECRET || "e2e-test-jwt-secret-0123456789abcdef0123456789abcdef",
    CRON_SECRET: process.env.CRON_SECRET || "e2e-test-cron-secret-0123456789abcdef",
    NEXT_PUBLIC_APP_URL: BASE_URL,
    APP_URL: BASE_URL,
    RTI_AI_MOCK: process.env.RTI_AI_MOCK || "1",
    SEED_CITIZEN_PASSWORD: process.env.SEED_CITIZEN_PASSWORD || "DemoCitizen!2026",
    SEED_OFFICER_PASSWORD: process.env.SEED_OFFICER_PASSWORD || "DemoOfficer!2026",
    SEED_FAA_PASSWORD: process.env.SEED_FAA_PASSWORD || "DemoFaaUser!2026",
    SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || "DemoAdmin!2026",
  };

  // Seed in-process against the local MongoMemoryServer before starting production Next server
  process.env.MONGODB_URI = uri;
  process.env.NODE_ENV = "test";
  process.env.SEED_CITIZEN_PASSWORD = env.SEED_CITIZEN_PASSWORD;
  process.env.SEED_OFFICER_PASSWORD = env.SEED_OFFICER_PASSWORD;
  process.env.SEED_FAA_PASSWORD = env.SEED_FAA_PASSWORD;
  process.env.SEED_ADMIN_PASSWORD = env.SEED_ADMIN_PASSWORD;
  const { runSeed } = await import("./seed.mjs");
  const mongoose = (await import("mongoose")).default;
  await runSeed();
  await mongoose.disconnect().catch(() => {});

  console.log(`Starting Next.js production server on ${BASE_URL} with in-memory MongoDB...`);
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", PORT], {
    stdio: "inherit",
    env,
  });

  const shutdown = async () => {
    server.kill("SIGTERM");
    await mongod.stop().catch(() => {});
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  server.on("exit", async (code) => {
    await mongod.stop().catch(() => {});
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("Failed to start E2E test server:", err);
  process.exit(1);
});
