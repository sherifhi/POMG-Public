import {
  ACADEMIC_MONTHS,
  ClassProfile,
  KasTransaction,
  MonthKey,
  StorageSchemaV1,
  Student,
} from "@/types/kas";
import { createSeedProfile, createSeedStorageSchema } from "./seed";

const STORAGE_KEY_V1 = "pmog_kas_kelas_storage_v1";

const VALID_MONTH_KEYS = new Set<string>(ACADEMIC_MONTHS.map((m) => m.key));

/**
 * Validasi struktur data StorageSchemaV1 untuk mencegah corrupt data dari localStorage atau file JSON
 */
export function isValidStorageSchemaV1(data: unknown): data is StorageSchemaV1 {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (obj.version !== 1) return false;
  if (typeof obj.activeProfileId !== "string") return false;
  if (!Array.isArray(obj.profiles) || obj.profiles.length === 0) return false;

  for (const profile of obj.profiles) {
    if (!isValidClassProfile(profile)) return false;
  }

  return true;
}

export function isValidClassProfile(profile: unknown): profile is ClassProfile {
  if (!profile || typeof profile !== "object") return false;
  const p = profile as Record<string, unknown>;
  if (typeof p.id !== "string" || typeof p.name !== "string") return false;

  const identity = p.identity as Record<string, unknown> | undefined;
  if (!identity || typeof identity !== "object") return false;
  if (
    typeof identity.schoolName !== "string" ||
    typeof identity.className !== "string" ||
    typeof identity.academicYear !== "string" ||
    typeof identity.monthlyFee !== "number" ||
    identity.monthlyFee <= 0 ||
    typeof identity.activeCutoffMonth !== "string" ||
    !VALID_MONTH_KEYS.has(identity.activeCutoffMonth)
  ) {
    return false;
  }

  if (!Array.isArray(p.students) || !Array.isArray(p.transactions)) {
    return false;
  }

  for (const stu of p.students) {
    if (!isValidStudent(stu)) return false;
  }

  for (const tx of p.transactions) {
    if (!isValidTransaction(tx)) return false;
  }

  return true;
}

function isValidStudent(stu: unknown): stu is Student {
  if (!stu || typeof stu !== "object") return false;
  const s = stu as Record<string, unknown>;
  return (
    typeof s.id === "string" &&
    typeof s.no === "number" &&
    typeof s.fullName === "string" &&
    typeof s.nickname === "string"
  );
}

function isValidTransaction(tx: unknown): tx is KasTransaction {
  if (!tx || typeof tx !== "object") return false;
  const t = tx as Record<string, unknown>;
  if (
    typeof t.id !== "string" ||
    typeof t.no !== "number" ||
    typeof t.date !== "string" ||
    typeof t.studentId !== "string" ||
    typeof t.displayName !== "string" ||
    typeof t.totalAmount !== "number" ||
    (t.status !== "Done" && t.status !== "Pending") ||
    !Array.isArray(t.monthsCovered)
  ) {
    return false;
  }
  return t.monthsCovered.every(
    (m) => typeof m === "string" && VALID_MONTH_KEYS.has(m as MonthKey)
  );
}

/**
 * Memuat data dari localStorage dengan fallback aman ke Seed Data jika kosong atau corrupt
 */
export function loadStorageData(): {
  schema: StorageSchemaV1;
  wasCorrupted: boolean;
} {
  if (typeof window === "undefined") {
    return { schema: createSeedStorageSchema(), wasCorrupted: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_V1);
    if (!raw) {
      const seed = createSeedStorageSchema();
      saveStorageData(seed);
      return { schema: seed, wasCorrupted: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidStorageSchemaV1(parsed)) {
      console.warn(
        "[Storage v1] Data localStorage tidak sesuai skema, memulihkan ke seed data."
      );
      const seed = createSeedStorageSchema();
      saveStorageData(seed);
      return { schema: seed, wasCorrupted: true };
    }

    // Pastikan activeProfileId merujuk ke profil yang ada
    const hasActive = parsed.profiles.some(
      (p) => p.id === parsed.activeProfileId
    );
    if (!hasActive) {
      parsed.activeProfileId = parsed.profiles[0].id;
    }

    return { schema: parsed, wasCorrupted: false };
  } catch (err) {
    console.error("[Storage v1] Gagal membaca localStorage:", err);
    const seed = createSeedStorageSchema();
    saveStorageData(seed);
    return { schema: seed, wasCorrupted: true };
  }
}

/**
 * Menyimpan state terbaru ke localStorage secara otomatis
 */
export function saveStorageData(schema: StorageSchemaV1): void {
  if (typeof window === "undefined") return;
  try {
    const updated: StorageSchemaV1 = {
      ...schema,
      version: 1,
      lastSavedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY_V1, JSON.stringify(updated));
  } catch (err) {
    console.error("[Storage v1] Gagal menyimpan ke localStorage:", err);
  }
}

/**
 * Reset seluruh data ke Dataset Contoh Awal (25 Siswa & 29 Transaksi dari Gambar Contoh)
 */
export function resetToSeedData(): StorageSchemaV1 {
  const seed = createSeedStorageSchema();
  saveStorageData(seed);
  return seed;
}

/**
 * Duplikasi Profil Kelas / Periode Baru
 * Opsi `includeTransactions`: false (default untuk tahun ajaran baru dengan daftar siswa yang sama) atau true (salin penuh)
 */
export function duplicateClassProfile(
  sourceProfile: ClassProfile,
  options: {
    newClassName: string;
    newAcademicYear: string;
    newSchoolName?: string;
    includeTransactions?: boolean;
  }
): ClassProfile {
  const now = new Date().toISOString();
  const schoolName = options.newSchoolName?.trim() || sourceProfile.identity.schoolName;
  const className = options.newClassName.trim() || `${sourceProfile.identity.className} (Salinan)`;
  const academicYear = options.newAcademicYear.trim() || sourceProfile.identity.academicYear;

  const newProfileId = `profile-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .substring(2, 6)}`;

  return {
    id: newProfileId,
    name: `${schoolName} - ${className} (${academicYear})`,
    identity: {
      ...sourceProfile.identity,
      schoolName,
      className,
      academicYear,
    },
    students: sourceProfile.students.map((s) => ({ ...s })),
    transactions: options.includeTransactions
      ? sourceProfile.transactions.map((tx, index) => ({
          ...tx,
          id: `tx-dup-${Date.now().toString(36)}-${index}`,
          no: index + 1,
          monthsCovered: [...tx.monthsCovered],
          createdAt: now,
        }))
      : [],
    updatedAt: now,
  };
}

/**
 * Ekspor data ke string JSON terformat untuk diunduh sebagai file .json
 */
export function exportStorageToJson(schema: StorageSchemaV1): string {
  return JSON.stringify(schema, null, 2);
}

/**
 * Impor & validasi file backup JSON
 * Mendukung format StorageSchemaV1 penuh maupun satu objek ClassProfile
 */
export function parseImportedJsonBackup(jsonText: string): {
  success: boolean;
  schema?: StorageSchemaV1;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(jsonText);

    if (isValidStorageSchemaV1(parsed)) {
      return {
        success: true,
        schema: {
          ...parsed,
          lastSavedAt: new Date().toISOString(),
        },
      };
    }

    if (isValidClassProfile(parsed)) {
      return {
        success: true,
        schema: {
          version: 1,
          activeProfileId: parsed.id,
          profiles: [parsed],
          lastSavedAt: new Date().toISOString(),
        },
      };
    }

    // Jika file backup memiliki daftar students & transactions langsung di root
    const maybeLegacy = parsed as Record<string, unknown>;
    if (
      maybeLegacy &&
      typeof maybeLegacy === "object" &&
      Array.isArray(maybeLegacy.students) &&
      Array.isArray(maybeLegacy.transactions)
    ) {
      const base = createSeedProfile();
      const restoredProfile: ClassProfile = {
        ...base,
        identity:
          maybeLegacy.identity && typeof maybeLegacy.identity === "object"
            ? { ...base.identity, ...(maybeLegacy.identity as object) }
            : base.identity,
        students: maybeLegacy.students as Student[],
        transactions: maybeLegacy.transactions as KasTransaction[],
        updatedAt: new Date().toISOString(),
      };
      if (isValidClassProfile(restoredProfile)) {
        return {
          success: true,
          schema: {
            version: 1,
            activeProfileId: restoredProfile.id,
            profiles: [restoredProfile],
            lastSavedAt: new Date().toISOString(),
          },
        };
      }
    }

    return {
      success: false,
      error:
        "Struktur file JSON tidak sesuai dengan skema PMOG Kas Kelas v1.",
    };
  } catch {
    return {
      success: false,
      error: "File bukan merupakan format JSON yang valid.",
    };
  }
}
