import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const sha = (x) => createHash("sha256").update(x).digest("hex");
const [, , file, manifest] = process.argv;
if (!file) throw Error("Run node verify.mjs RECEIPT.json [manifest.json]");
const r = JSON.parse(readFileSync(file, "utf8"));
assert(
  r.version === "op1" &&
    Array.isArray(r.picks) &&
    r.picks.every(Number.isInteger),
  "Invalid receipt",
);
assert(
  [r.field, r.id, r.salt, r.submitted].every(
    (x) => typeof x === "string" && !x.includes("|"),
  ),
  "Invalid fields",
);
const digest = sha(
  ["op1", r.id, r.field, r.submitted, r.picks.join(), r.salt].join("|"),
);
assert.equal(digest, r.fingerprint, "Receipt fingerprint mismatch");
console.log("Fingerprint matches", digest);
function proof(digest, stamp) {
  assert(stamp, "No independent timestamp supplied");
  const temp = mkdtempSync(join(tmpdir(), "op-"));
  try {
    const token = join(temp, "proof.tsr");
    writeFileSync(token, Buffer.from(stamp, "base64"));
    const ts = (args) =>
      execFileSync("openssl", ["ts", ...args, "-in", token], {
        encoding: "utf8",
      });
    ts([
      "-verify",
      "-CAfile",
      fileURLToPath(new URL("./freetsa-ca.pem", import.meta.url)),
      "-digest",
      sha(digest),
    ]);
    console.log(
      "Valid timestamp",
      ts(["-reply", "-text"])
        .split("\n")
        .find((x) => x.includes("Time stamp:")),
    );
  } finally {
    rmSync(temp, { recursive: true });
  }
}
if (r.stamp) proof(digest, r.stamp);
if (manifest) {
  const { field, deadline, fingerprints, root, stamp } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  assert(
    field === r.field && fingerprints.includes(digest),
    "Entry missing from tournament manifest",
  );
  const { commit } = await import("./tree.mjs");
  assert.equal(
    commit(field, deadline, fingerprints),
    root,
    "Manifest mismatch",
  );
  proof(root, stamp);
  console.log(
    "Included in manifest. Compare verified times against the official first game independently.",
  );
} else if (!r.stamp) throw Error("Registry only. No timestamp or manifest.");
