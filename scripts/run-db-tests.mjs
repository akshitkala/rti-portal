import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

async function main() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri("rti_portal_test");

  try {
    const testFiles = fs
      .readdirSync(path.join(process.cwd(), "tests"))
      .filter((f) => f.endsWith(".test.mjs"))
      .map((f) => path.join("tests", f));

    const env = {
      ...process.env,
      MONGODB_URI: uri,
      JWT_SECRET: process.env.JWT_SECRET || "test-jwt-secret-0123456789abcdef0123456789abcdef",
      AUTH_SECRET: process.env.AUTH_SECRET || "test-jwt-secret-0123456789abcdef0123456789abcdef",
      RTI_AI_MOCK: "1",
      WRITE_TEST_ACCOUNTS: "0",
    };

    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, ["--test", "--test-concurrency=1", ...testFiles], {
        stdio: "inherit",
        env,
      });
      child.on("exit", (c) => resolve(c ?? 1));
    });

    process.exitCode = code;
  } finally {
    await mongod.stop();
  }
}

main().catch((err) => {
  console.error("DB test runner failed:", err);
  process.exit(1);
});
