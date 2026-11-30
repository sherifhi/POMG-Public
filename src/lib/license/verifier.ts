import type {
  LicenseTokenPayload,
  LicenseVerificationResult,
} from "@/types/kas";
import {
  decodePayloadBase64Url,
  verifyEd25519TokenSignature,
} from "./crypto";
import { getSchoolClassSlugs } from "./slug";

const LICENSE_STORAGE_KEY = "pmog_kas_active_license_token_v1";
const LICENSE_VAULT_KEY = "pmog_kas_license_vault_v1";
const DEVICE_ID_KEY = "pmog_kas_device_id_v1";

// Public key saja (SPKI Base64) untuk memverifikasi signature Ed25519 di sisi client.
// TIDAK ADA private key atau algoritma pembuat token di client.
const DEFAULT_PUBLIC_KEY_SPKI =
  "MCowBQYDK2VwAyEAVWdq0Zre/weVtttSLvq0uoh3YuNNRqbrXR+lS1GzQvE=";

export function getClientPublicKey(): string {
  return (
    process.env.NEXT_PUBLIC_LICENSE_PUBLIC_KEY || DEFAULT_PUBLIC_KEY_SPKI
  );
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server-render";
  let deviceId = window.localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId =
      "dev-" +
      Math.random().toString(36).substring(2, 10) +
      "-" +
      Date.now().toString(36);
    window.localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

export function saveSignedLicenseToken(
  token: string,
  schoolName?: string,
  className?: string
): void {
  if (typeof window === "undefined") return;
  const trimmed = token.trim();
  window.localStorage.setItem(LICENSE_STORAGE_KEY, trimmed);

  if (schoolName && className) {
    const { bindingKey } = getSchoolClassSlugs(schoolName, className);
    const vault = loadLicenseVault();
    vault[bindingKey] = trimmed;
    window.localStorage.setItem(LICENSE_VAULT_KEY, JSON.stringify(vault));
  }
}

export function loadLicenseVault(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LICENSE_VAULT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function getStoredLicenseToken(
  schoolName?: string,
  className?: string
): string | null {
  if (typeof window === "undefined") return null;
  if (schoolName && className) {
    const { bindingKey } = getSchoolClassSlugs(schoolName, className);
    const vault = loadLicenseVault();
    if (vault[bindingKey]) {
      return vault[bindingKey];
    }
  }
  return window.localStorage.getItem(LICENSE_STORAGE_KEY);
}

export function clearStoredLicenseToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LICENSE_STORAGE_KEY);
  window.localStorage.removeItem(LICENSE_VAULT_KEY);
}

/**
 * Verifikasi Offline Token Lisensi Ed25519 di Client
 * 1. Memastikan format token `base64url(payload).base64url(signature)`
 * 2. Memverifikasi signature kriptografis Ed25519 terhadap NEXT_PUBLIC_LICENSE_PUBLIC_KEY
 * 3. Memastikan `expiresAt` belum terlampaui
 * 4. Memastikan `payload.schoolSlug === currentSchoolSlug` dan `payload.classSlug === currentClassSlug`
 */
export async function verifyLicenseOffline(
  signedToken: string | null,
  currentSchoolName: string,
  currentClassName: string,
  customPublicKeySpki?: string
): Promise<LicenseVerificationResult> {
  const { schoolSlug: currentSchoolSlug, classSlug: currentClassSlug } =
    getSchoolClassSlugs(currentSchoolName, currentClassName);

  if (!signedToken || !signedToken.trim()) {
    return {
      status: "UNACTIVATED",
      isValid: false,
      payload: null,
      currentSchoolSlug,
      currentClassSlug,
      message: "Lisensi belum diaktivasi untuk sekolah dan kelas ini.",
    };
  }

  const parts = signedToken.trim().split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      status: "CORRUPT_TOKEN",
      isValid: false,
      payload: null,
      currentSchoolSlug,
      currentClassSlug,
      message: "Format token lisensi tidak valid (harus payload.signature).",
    };
  }

  const [payloadB64Url, signatureB64Url] = parts;
  const publicKey = customPublicKeySpki || getClientPublicKey();

  const isSignatureValid = await verifyEd25519TokenSignature(
    payloadB64Url,
    signatureB64Url,
    publicKey
  );

  if (!isSignatureValid) {
    return {
      status: "INVALID_SIGNATURE",
      isValid: false,
      payload: null,
      currentSchoolSlug,
      currentClassSlug,
      message:
        "Signature Ed25519 tidak sah! Token telah dimodifikasi atau menggunakan kunci yang salah.",
    };
  }

  let payload: LicenseTokenPayload;
  try {
    payload = decodePayloadBase64Url<LicenseTokenPayload>(payloadB64Url);
  } catch {
    return {
      status: "CORRUPT_TOKEN",
      isValid: false,
      payload: null,
      currentSchoolSlug,
      currentClassSlug,
      message: "Payload JSON di dalam token lisensi rusak.",
    };
  }

  if (
    payload.schoolSlug !== currentSchoolSlug ||
    payload.classSlug !== currentClassSlug
  ) {
    return {
      status: "MISMATCH_IDENTITY",
      isValid: false,
      payload,
      currentSchoolSlug,
      currentClassSlug,
      message: `Lisensi ini terikat untuk "${payload.schoolSlug} / ${payload.classSlug}", tidak cocok dengan identitas aktif "${currentSchoolSlug} / ${currentClassSlug}".`,
    };
  }

  const expiresTime = Date.parse(payload.expiresAt);
  if (Number.isNaN(expiresTime) || Date.now() > expiresTime) {
    return {
      status: "EXPIRED",
      isValid: false,
      payload,
      currentSchoolSlug,
      currentClassSlug,
      message: `Masa berlaku lisensi telah berakhir pada ${new Date(
        payload.expiresAt
      ).toLocaleDateString("id-ID")}.`,
    };
  }

  return {
    status: "VALID",
    isValid: true,
    payload,
    currentSchoolSlug,
    currentClassSlug,
    message: `Lisensi Aktif (${payload.plan}) — Terikat ke ${payload.schoolSlug} :: ${payload.classSlug}`,
  };
}
