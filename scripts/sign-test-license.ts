/**
 * CLI Helper Developer/Admin: Menandatangani & Memverifikasi Token Lisensi Uji Ed25519
 * Jalankan dengan:
 *   npm run license:sign -- "SDN 01 Bekasi" "Kelas 4A" "PRO_CLASS"
 *   atau: node scripts/sign-test-license.ts "SDN 01 Bekasi" "Kelas 4A"
 */

import crypto from "node:crypto";

function normalizeSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toBase64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function main() {
  const schoolName = process.argv[2] || "SD Islam Al-Azhar";
  const className = process.argv[3] || "Kelas 1A";
  const plan = process.argv[4] || "PRO_CLASS";

  const privateKeyB64 =
    process.env.LICENSE_PRIVATE_KEY ||
    "MC4CAQAwBQYDK2VwBCIEIEpo+0zs4KzSzJwmq0Beqw9VkBz7pWPZjfc7FRceo81Q";
  const publicKeyB64 =
    process.env.NEXT_PUBLIC_LICENSE_PUBLIC_KEY ||
    "MCowBQYDK2VwAyEAVWdq0Zre/weVtttSLvq0uoh3YuNNRqbrXR+lS1GzQvE=";

  const schoolSlug = normalizeSlug(schoolName);
  const classSlug = normalizeSlug(className);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  const payload = {
    licenseId: `LIC-CLI-${Date.now().toString(36).toUpperCase()}`,
    schoolSlug,
    classSlug,
    schoolName,
    className,
    plan,
    issuedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    deviceId: "cli-generated",
  };

  const payloadB64Url = toBase64Url(Buffer.from(JSON.stringify(payload), "utf8"));

  const privateKeyObj = crypto.createPrivateKey({
    key: Buffer.from(privateKeyB64, "base64"),
    format: "der",
    type: "pkcs8",
  });

  const signature = crypto.sign(
    null,
    Buffer.from(payloadB64Url, "utf8"),
    privateKeyObj
  );
  const signatureB64Url = toBase64Url(signature);
  const signedToken = `${payloadB64Url}.${signatureB64Url}`;

  // Self-test verification dengan Public Key SPKI
  const publicKeyObj = crypto.createPublicKey({
    key: Buffer.from(publicKeyB64, "base64"),
    format: "der",
    type: "spki",
  });
  const isVerified = crypto.verify(
    null,
    Buffer.from(payloadB64Url, "utf8"),
    publicKeyObj,
    signature
  );

  console.log("==================================================================");
  console.log("  SIGNED ED25519 LICENSE TOKEN GENERATOR");
  console.log("==================================================================");
  console.log("Sekolah    :", schoolName, `(${schoolSlug})`);
  console.log("Kelas      :", className, `(${classSlug})`);
  console.log("Plan       :", plan);
  console.log("Self-Verify:", isVerified ? "VALID (Ed25519 Verified)" : "FAILED");
  console.log("------------------------------------------------------------------");
  console.log("Payload JSON:");
  console.log(JSON.stringify(payload, null, 2));
  console.log("------------------------------------------------------------------");
  console.log("Signed Token (Tempel di Modal Aktivasi Lisensi Offline / Manual):");
  console.log(signedToken);
  console.log("==================================================================");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
