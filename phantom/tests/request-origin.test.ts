import assert from "node:assert/strict";
import test from "node:test";
import { allowedWriteOrigin as allowed } from "../lib/request-origin";
const url = "http://localhost:3000/api/focus";
const env = { E2B_SANDBOX: "true", E2B_SANDBOX_ID: "test-sandbox" };
test("write origins accept same-host, explicit deployment and only the current sandbox preview", () => {
  assert.ok(allowed(null, "localhost:3000", url, {}));
  assert.ok(allowed("http://localhost:3000", "localhost:3000", url, {}));
  assert.ok(
    allowed("https://phantom.example", "localhost:3000", url, {
      APP_URL: "https://phantom.example",
    }),
  );
  assert.ok(
    allowed("https://3000-test-sandbox.e2b.app", "localhost:3000", url, env),
  );
  assert.ok(
    allowed("https://4000-test-sandbox.e2b.app", "localhost:4000", url, {
      ...env,
      PORT: "4000",
    }),
  );
});
test("write origins reject unknown hosts, other sandboxes, malformed origins and insecure preview schemes", () => {
  for (const origin of [
    "https://evil.example",
    "https://3000-other-sandbox.e2b.app",
    "https://3000-test-sandbox.e2b.app.evil.example",
    "http://3000-test-sandbox.e2b.app",
    "https://4000-test-sandbox.e2b.app",
    "null",
    "not a URL",
    "https://3000-test-sandbox.e2b.app/path",
  ])
    assert.equal(allowed(origin, "localhost:3000", url, env), false, origin);
  assert.equal(
    allowed("https://3000-test-sandbox.e2b.app", "localhost:3000", url, {}),
    false,
  );
  assert.equal(
    allowed("https://evil.example", "localhost:3000", url, {
      APP_URL: "bad URL",
    }),
    false,
  );
});
