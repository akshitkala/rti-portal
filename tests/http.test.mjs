import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { errorResponse } from "../lib/http.js";

async function body(response) {
  return response.json();
}

test("errorResponse preserves field-level Zod validation without internals", async () => {
  let error;
  try {
    z.object({ email: z.string().email() }).parse({ email: "bad" });
  } catch (caught) {
    error = caught;
  }

  const response = errorResponse(error);
  assert.equal(response.status, 400);
  assert.match((await body(response)).error, /^email:/);
});

test("errorResponse hides Mongo and Mongoose validation internals", async () => {
  const mongo = Object.assign(new Error("E11000 collection users index email_1 dup key: secret@example.invalid"), {
    name: "MongoServerError",
    code: 11000,
  });
  const mongoResponse = errorResponse(mongo);
  assert.equal(mongoResponse.status, 409);
  assert.equal((await body(mongoResponse)).error, "A record with that value already exists");

  const validation = Object.assign(new Error("User validation failed: passwordHash: Path `passwordHash` is required"), {
    name: "ValidationError",
    errors: { passwordHash: { message: "Path `passwordHash` is required" } },
  });
  const validationResponse = errorResponse(validation);
  assert.equal(validationResponse.status, 400);
  assert.doesNotMatch((await body(validationResponse)).error, /passwordHash|User validation/);

  const serverError = Object.assign(new Error("MongoServerError: internal host and query details"), {
    name: "MongoServerError",
    code: 13,
  });
  const serverResponse = errorResponse(serverError);
  assert.equal(serverResponse.status, 503);
  assert.equal((await body(serverResponse)).error, "Service temporarily unavailable. Please try again.");
});

test("errorResponse hides unknown non-business errors", async () => {
  const error = Object.assign(new Error("internal driver topology and connection string"), {
    name: "MongoRuntimeError",
  });
  const response = errorResponse(error);
  assert.equal(response.status, 503);
  assert.equal((await body(response)).error, "Service temporarily unavailable. Please try again.");
});

test("errorResponse retains expected business validation and hides provider/config errors", async () => {
  const businessResponse = errorResponse(new Error("The appeal has already been closed"));
  assert.equal(businessResponse.status, 400);
  assert.equal((await body(businessResponse)).error, "The appeal has already been closed");

  const providerError = Object.assign(new Error("request failed: internal upstream details"), { name: "APIError" });
  const providerResponse = errorResponse(providerError);
  assert.equal(providerResponse.status, 500);
  assert.equal((await body(providerResponse)).error, "Something went wrong. Please try again.");

  const sdkBadRequest = Object.assign(new Error("400 messages.1: Invalid input"), { name: "BadRequestError", status: 400, headers: {} });
  const sdkResponse = errorResponse(sdkBadRequest);
  assert.equal(sdkResponse.status, 500);
  assert.equal((await body(sdkResponse)).error, "Something went wrong. Please try again.");

  const configResponse = errorResponse(new Error("JWT_SECRET is not configured"));
  assert.equal(configResponse.status, 500);
  assert.doesNotMatch((await body(configResponse)).error, /JWT_SECRET/);
});
