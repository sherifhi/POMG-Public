/**
 * CLI Helper Developer/Admin: Generate Pasangan Keypair Ed25519 (SPKI Public & PKCS#8 Private)
 * Jalankan dengan:
 *   npm run license:keygen
 *   atau: node scripts/generate-keys.ts
 */

import crypto from "node:crypto";

function generateEd25519KeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");

  const publicSpkiDer = publicKey.export({ type: "spki", format: "der" });
  const privatePkcs8Der = privateKey.export({ type: "pkcs8", format: "der" });

  const publicBase64 = Buffer.from(publicSpkiDer).toString("base64");
  const privateBase64 = Buffer.from(privatePkcs8Der).toString("base64");

  console.log("==================================================================");
  console.log("  ED25519 KEYPAIR GENERATOR (PMOG KAS KELAS)");
  console.log("==================================================================\n");
  console.log("# Salin ke file .env.local (JANGAN COMMIT LICENSE_PRIVATE_KEY!):");
  console.log(`NEXT_PUBLIC_LICENSE_PUBLIC_KEY="${publicBase64}"`);
  console.log(`LICENSE_PRIVATE_KEY="${privateBase64}"`);
  console.log("\n==================================================================");
}

generateEd25519KeyPair();
