import { TimeStampReq, MessageImprint, CryptoEngine, setEngine } from "pkijs";
import { verifyStamp } from "./stamp.mjs";
setEngine("WebCrypto", new CryptoEngine({ crypto: globalThis.crypto }));
export async function timestamp(fingerprint) {
  const imprint = await MessageImprint.create(
    "SHA-256",
    new TextEncoder().encode(fingerprint).buffer,
  );
  const query = new TimeStampReq({
    version: 1,
    certReq: true,
    messageImprint: imprint,
  });
  const res = await fetch("https://freetsa.org/tsr", {
    method: "POST",
    body: query.toSchema().toBER(false),
    headers: { "Content-Type": "application/timestamp-query" },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("Timestamp unavailable");
  const stamp = Buffer.from(await res.arrayBuffer()).toString("base64");
  const date = await verifyStamp(fingerprint, stamp);
  return { date, stamp };
}
