import { readFileSync, writeFileSync } from "node:fs";
import { timestamp } from "./timestamp-request.mjs";
import { commit } from "./tree.mjs";
const { field, deadline, fingerprints } = JSON.parse(
  readFileSync(process.argv[2], "utf8"),
);
if (Date.now() < Date.parse(deadline))
  throw Error("The tournament is still open");
const root = commit(field, deadline, fingerprints);
const { stamp, date } = await timestamp(root);
writeFileSync(
  process.argv[3],
  JSON.stringify({ field, deadline, fingerprints, root, stamp }, null, 2),
  { flag: "wx" },
);
console.log(
  "Manifest timestamp",
  date,
  "Compare against actual tip-off before claiming pre-game proof.",
);
