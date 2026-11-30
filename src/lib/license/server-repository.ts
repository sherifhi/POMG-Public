import type { LicensePlan } from "@/types/kas";

export interface LicenseRecord {
  licenseId: string;
  licenseKey: string;
  plan: LicensePlan;
  status: "AVAILABLE" | "ACTIVATED" | "REVOKED";
  boundSchoolSlug: string | null;
  boundClassSlug: string | null;
  boundDeviceId: string | null;
  activatedAt: string | null;
  expiresAt: string;
}

/**
 * Interface Repository Lisensi Server-Side
 * Memudahkan penggantian storage dari In-Memory / Mock ke Supabase, PostgreSQL, atau Redis KV
 */
export interface ILicenseRepository {
  findByKey(licenseKey: string): Promise<LicenseRecord | null>;
  findById(licenseId: string): Promise<LicenseRecord | null>;
  bindLicense(
    licenseKey: string,
    schoolSlug: string,
    classSlug: string,
    deviceId: string
  ): Promise<LicenseRecord>;
}

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * In-Memory Repository dengan daftar kunci lisensi siap uji
 * Pada produksi, implementasikan ILicenseRepository dengan query database (Prisma / Supabase / Drizzle)
 */
class InMemoryLicenseRepository implements ILicenseRepository {
  private records: Map<string, LicenseRecord> = new Map();

  constructor() {
    const defaultExpiry = new Date(Date.now() + ONE_YEAR_MS).toISOString();

    const initialKeys: LicenseRecord[] = [
      {
        licenseId: "LIC-2026-PRO-001",
        licenseKey: "PMOG-2026-KELAS-PRO1",
        plan: "PRO_CLASS",
        status: "AVAILABLE",
        boundSchoolSlug: null,
        boundClassSlug: null,
        boundDeviceId: null,
        activatedAt: null,
        expiresAt: defaultExpiry,
      },
      {
        licenseId: "LIC-2026-PRO-002",
        licenseKey: "PMOG-2026-KELAS-PRO2",
        plan: "PRO_CLASS",
        status: "AVAILABLE",
        boundSchoolSlug: null,
        boundClassSlug: null,
        boundDeviceId: null,
        activatedAt: null,
        expiresAt: defaultExpiry,
      },
      {
        licenseId: "LIC-2026-SCH-999",
        licenseKey: "PMOG-2026-SCHOOL-ALL",
        plan: "SCHOOL_UNLIMITED",
        status: "AVAILABLE",
        boundSchoolSlug: null,
        boundClassSlug: null,
        boundDeviceId: null,
        activatedAt: null,
        expiresAt: defaultExpiry,
      },
      {
        licenseId: "LIC-2026-REVOKED",
        licenseKey: "PMOG-2026-REVOKED-00",
        plan: "STARTER",
        status: "REVOKED",
        boundSchoolSlug: null,
        boundClassSlug: null,
        boundDeviceId: null,
        activatedAt: null,
        expiresAt: defaultExpiry,
      },
    ];

    for (const item of initialKeys) {
      this.records.set(item.licenseKey.toUpperCase(), item);
    }
  }

  async findByKey(licenseKey: string): Promise<LicenseRecord | null> {
    const normalized = licenseKey.trim().toUpperCase();
    const existing = this.records.get(normalized);
    if (existing) return existing;

    // Izinkan juga pola kunci demo fleksibel dengan format PMOG-XXXX-XXXX-XXXX untuk kemudahan pengujian
    if (/^PMOG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
      const dynamicRecord: LicenseRecord = {
        licenseId: `LIC-${normalized.slice(5, 14)}`,
        licenseKey: normalized,
        plan: "PRO_CLASS",
        status: "AVAILABLE",
        boundSchoolSlug: null,
        boundClassSlug: null,
        boundDeviceId: null,
        activatedAt: null,
        expiresAt: new Date(Date.now() + ONE_YEAR_MS).toISOString(),
      };
      this.records.set(normalized, dynamicRecord);
      return dynamicRecord;
    }

    return null;
  }

  async findById(licenseId: string): Promise<LicenseRecord | null> {
    const allRecords = Array.from(this.records.values());
    for (const record of allRecords) {
      if (record.licenseId === licenseId) {
        return record;
      }
    }
    return null;
  }

  async bindLicense(
    licenseKey: string,
    schoolSlug: string,
    classSlug: string,
    deviceId: string
  ): Promise<LicenseRecord> {
    const record = await this.findByKey(licenseKey);
    if (!record) {
      throw new Error("Kunci lisensi tidak ditemukan.");
    }
    if (record.status === "REVOKED") {
      throw new Error("Kunci lisensi ini telah dicabut (revoked).");
    }

    // Jika sudah pernah diikat, pastikan hanya bisa di-reaktivasi untuk schoolSlug + classSlug yang sama
    if (
      record.status === "ACTIVATED" &&
      (record.boundSchoolSlug !== schoolSlug ||
        record.boundClassSlug !== classSlug)
    ) {
      throw new Error(
        `Kunci lisensi ini sudah terkunci pada "${record.boundSchoolSlug} / ${record.boundClassSlug}" dan tidak dapat dipakai di kelas lain.`
      );
    }

    record.status = "ACTIVATED";
    record.boundSchoolSlug = schoolSlug;
    record.boundClassSlug = classSlug;
    record.boundDeviceId = deviceId;
    record.activatedAt = new Date().toISOString();

    this.records.set(record.licenseKey, record);
    return record;
  }
}

// Singleton instance di server memory
export const licenseRepository: ILicenseRepository =
  new InMemoryLicenseRepository();
