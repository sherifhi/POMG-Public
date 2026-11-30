/**
 * Utilitas encoding Base64URL & Web Crypto Ed25519
 * Kompatibel di Browser (Web Crypto API), Edge Runtime, dan Node.js 20+
 */

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function base64UrlToBytes(base64url: string): Uint8Array {
  const base64 = base64url
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(base64url.length / 4) * 4, "=");

  if (typeof atob === "function") {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  return new Uint8Array(Buffer.from(base64, "base64"));
}

export function base64ToBytes(base64Clean: string): Uint8Array {
  const cleaned = base64Clean
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  return base64UrlToBytes(
    cleaned.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
  );
}

export function encodePayloadBase64Url(payload: object): string {
  const jsonStr = JSON.stringify(payload);
  const encoder = new TextEncoder();
  return bytesToBase64Url(encoder.encode(jsonStr));
}

export function decodePayloadBase64Url<T>(encoded: string): T {
  const bytes = base64UrlToBytes(encoded);
  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(bytes)) as T;
}

/**
 * Verifikasi Signature Ed25519 menggunakan Web Crypto API (Public Key SPKI Base64)
 */
export async function verifyEd25519TokenSignature(
  payloadB64Url: string,
  signatureB64Url: string,
  publicKeySpkiBase64: string
): Promise<boolean> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      throw new Error("Web Crypto API tidak tersedia pada environment ini.");
    }

    const pubKeyBytes = base64ToBytes(publicKeySpkiBase64);
    const cryptoKey = await subtle.importKey(
      "spki",
      pubKeyBytes.buffer.slice(
        pubKeyBytes.byteOffset,
        pubKeyBytes.byteOffset + pubKeyBytes.byteLength
      ) as ArrayBuffer,
      { name: "Ed25519" },
      false,
      ["verify"]
    );

    const dataBytes = new TextEncoder().encode(payloadB64Url);
    const sigBytes = base64UrlToBytes(signatureB64Url);

    return await subtle.verify(
      { name: "Ed25519" },
      cryptoKey,
      sigBytes.buffer.slice(
        sigBytes.byteOffset,
        sigBytes.byteOffset + sigBytes.byteLength
      ) as ArrayBuffer,
      dataBytes.buffer.slice(
        dataBytes.byteOffset,
        dataBytes.byteOffset + dataBytes.byteLength
      ) as ArrayBuffer
    );
  } catch {
    return false;
  }
}

/**
 * Penandatanganan Token Ed25519 (HANYA UNTUK SERVER / API ROUTE / CLI)
 * Menggunakan PKCS#8 Private Key Base64 dari process.env.LICENSE_PRIVATE_KEY
 */
export async function signEd25519TokenServer(
  payload: object,
  privateKeyPkcs8Base64: string
): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto API tidak tersedia di server.");
  }

  const payloadB64Url = encodePayloadBase64Url(payload);
  const privKeyBytes = base64ToBytes(privateKeyPkcs8Base64);

  const privateKey = await subtle.importKey(
    "pkcs8",
    privKeyBytes.buffer.slice(
      privKeyBytes.byteOffset,
      privKeyBytes.byteOffset + privKeyBytes.byteLength
    ) as ArrayBuffer,
    { name: "Ed25519" },
    false,
    ["sign"]
  );

  const dataBytes = new TextEncoder().encode(payloadB64Url);
  const signatureBuffer = await subtle.sign(
    { name: "Ed25519" },
    privateKey,
    dataBytes.buffer.slice(
      dataBytes.byteOffset,
      dataBytes.byteOffset + dataBytes.byteLength
    ) as ArrayBuffer
  );

  const signatureB64Url = bytesToBase64Url(new Uint8Array(signatureBuffer));
  return `${payloadB64Url}.${signatureB64Url}`;
}
