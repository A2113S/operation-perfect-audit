# Operation Perfect · Public bracket audit

[Check a bracket online](https://operation-perfect.vercel.app/verify) or verify a downloaded receipt offline with Node 22+ and OpenSSL 3. No npm install or account required.

**Never publish a guest receipt.** It may contain a live recovery key. Public verification links contain only a bracket ID. The examples here use fictional data.

## Run the verifier

```sh
node verify.mjs examples/sample.json examples/manifest.json
node verify.mjs /path/to/your-receipt.json
```

To check inclusion in a published lock manifest, supply its file path as the second argument. Verify the bundled trust root against [FreeTSA’s CA certificate](https://freetsa.org/files/cacert.pem) using a trusted connection. The script calls OpenSSL locally and does not transmit your receipt. A failed assertion, nonzero exit code or missing timestamp means verification is incomplete.

## Receipt format

The op1 commitment is lowercase hex SHA-256 of the UTF-8 string formed by joining the following values with a single vertical bar, in order, without surrounding spaces or trailing newline.

1. Literal op1
2. Public entry UUID
3. Immutable tournament version identifier
4. UTC database submission time with six fractional digits and trailing Z
5. Winner indices in fixed game order, decimal integers separated by commas
6. Random UUID salt

The first winner in the list refers to game 1. Team indices start at zero. Changing any committed field changes the fingerprint. The random salt stays in the receipt so raw picks cannot be read from a public fingerprint. The recovery key, display name, current owner and JSON formatting are outside this commitment. A recovery key proves possession only.

The optional stamp is a base64 RFC 3161 response from [FreeTSA](https://www.freetsa.org/index_en.php) over the SHA-256 digest of the 64 ASCII characters of the lowercase fingerprint. The authority sees only a digest. A valid signature establishes existence by its signed time within the authority’s accuracy. It cannot attest to the exact submission clock, authorship or completeness of the tournament. Compare the verified time with the independently established first tip-off, allowing for timestamp accuracy. Demo tournaments have no official cutoff.

## Tournament publication

This repository currently contains only a fictional example. For a real field, publish the versioned team order, schedule, rules, result order and deadline before entries open. At lock, export the sorted fingerprint list, generate a timestamped manifest, then publish it under manifests/ with the matching tournament ID. Check that its signed time precedes actual play before making a pre-game claim. Independent copies of the manifest help detect inconsistent releases. Do not upload a player’s receipt, recovery key, account ID, nickname or picks.

The Merkle construction in tree.mjs hashes each 32-byte fingerprint with a zero-byte prefix, combines adjacent nodes with a one-byte prefix of value 1 and promotes unpaired nodes unchanged. The signed root also binds the tournament version, declared cutoff and leaf count. This proves inclusion in that specific snapshot. It cannot rule out omitted submissions. Individual timestamps and aggregate publication are complementary.

## Reading and publishing fields

[Basketball demo](fields/demo-v1.json) and [football demo](fields/nfl-2026-demo-v1.json) list team names, seeds and the fixed game order. Negative numbers refer to team indices by subtracting one from the absolute value. Positive numbers refer to earlier game numbers starting at 1. For games with more than two numbers, sort the remaining entrants after the first two numbers by ascending seed, then match the two indicated one-based ranks. The demo fields never lock.

For a real locked event the operator runs `npm ci` followed by `node lock.mjs export.json manifests/FIELD.json`. Supply a sorted, unique array of lowercase fingerprints, field identifier and exact UTC deadline under the keys fingerprints, field and deadline. The command contacts FreeTSA with a digest and writes a new file. Review and publish only that file under the exact tournament identifier. The online verifier fetches the list when a visitor selects the locked tournament check. The independent CLI can use an archived local copy.
