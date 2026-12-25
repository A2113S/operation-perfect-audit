import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const sha = (...data) =>
  data.reduce((h, x) => h.update(x), createHash("sha256")).digest();
export function commit(field, deadline, list) {
  assert(
    typeof field === "string" &&
      Number.isFinite(Date.parse(deadline)) &&
      list.length > 0,
  );
  assert(
    list.every(
      (x, i) =>
        typeof x === "string" &&
        /^[a-f0-9]{64}$/.test(x) &&
        (!i || x > list[i - 1]),
    ),
  );
  let level = list.map((x) => sha(Buffer.of(0), Buffer.from(x, "hex")));
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2)
      next.push(
        level[i + 1] ? sha(Buffer.of(1), level[i], level[i + 1]) : level[i],
      );
    level = next;
  }
  return sha(
    JSON.stringify([
      "op-lock-v1",
      field,
      deadline,
      list.length,
      level[0].toString("hex"),
    ]),
  ).toString("hex");
}
