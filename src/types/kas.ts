export type MonthKey =
  | "agustus"
  | "september"
  | "oktober"
  | "november"
  | "desember"
  | "januari"
  | "februari"
  | "maret"
  | "april"
  | "mei"
  | "juni";

export interface MonthDefinition {
  key: MonthKey;
  label: string;
  shortLabel: string;
  order: number;
}

export const ACADEMIC_MONTHS: MonthDefinition[] = [
  { key: "agustus", label: "Agustus", shortLabel: "Agu", order: 0 },
  { key: "september", label: "September", shortLabel: "Sep", order: 1 },
  { key: "oktober", label: "Oktober", shortLabel: "Okt", order: 2 },
  { key: "november", label: "November", shortLabel: "Nov", order: 3 },
  { key: "desember", label: "Desember", shortLabel: "Des", order: 4 },
  { key: "januari", label: "Januari", shortLabel: "Jan", order: 5 },
  { key: "februari", label: "Februari", shortLabel: "Feb", order: 6 },
  { key: "maret", label: "Maret", shortLabel: "Mar", order: 7 },
  { key: "april", label: "April", shortLabel: "Apr", order: 8 },
  { key: "mei", label: "Mei", shortLabel: "Mei", order: 9 },
  { key: "juni", label: "Juni", shortLabel: "Jun", order: 10 },
];

export interface SchoolClassIdentity {
  schoolName: string;
  className: string;
  academicYear: string;
  monthlyFee: number;
  activeCutoffMonth: MonthKey; // Bulan berjalan untuk batas deteksi tunggakan (default: "november")
  treasurerName?: string;
}

export interface Student {
  id: string;
  no: number;
  fullName: string;
  nickname: string;
  active: boolean;
}

export type TransactionStatus = "Done" | "Pending";

export interface KasTransaction {
  id: string;
  no: number;
  date: string; // Format tampilan D/M/YYYY atau YYYY-MM-DD
  studentId: string;
  displayName: string; // Nama yang tampil di keterangan (misal: "Syarif Hidayatullah" atau "Albi")
  monthsCovered: MonthKey[]; // Rentang/daftar bulan yang dibayar pada transaksi ini
  amountPerMonth: number;
  totalAmount: number;
  status: TransactionStatus;
  customNote?: string;
  createdAt: string;
}

export interface ClassProfile {
  id: string;
  name: string; // Label profil (misal: "SDN 01 Bekasi - Kelas 4A (2026/2027)")
  identity: SchoolClassIdentity;
  students: Student[];
  transactions: KasTransaction[];
  updatedAt: string;
}

export interface StorageSchemaV1 {
  version: 1;
  activeProfileId: string;
  profiles: ClassProfile[];
  lastSavedAt: string;
}

/**
 * Hasil kalkulasi matriks bulanan per siswa
 */
export interface StudentMonthlyCell {
  monthKey: MonthKey;
  amountPaid: number;
  isPaid: boolean;
  isArrears: boolean; // True jika bulan <= activeCutoffMonth dan belum lunas
  transactionIds: string[];
}

export interface StudentMatrixRow {
  student: Student;
  cells: Record<MonthKey, StudentMonthlyCell>;
  totalPaid: number;
  unpaidCutoffMonths: MonthKey[];
  totalArrearsAmount: number;
  hasAnyArrears: boolean;
}

export interface MatrixSummary {
  rows: StudentMatrixRow[];
  monthlyTotals: Record<MonthKey, number>;
  grandTotal: number;
  totalStudents: number;
  fullyPaidUntilCutoffCount: number;
  studentsWithArrearsCount: number;
  totalArrearsNominal: number;
}

/**
 * Skema Token Lisensi Ed25519
 */
export type LicensePlan = "STARTER" | "PRO_CLASS" | "SCHOOL_UNLIMITED";

export interface LicenseTokenPayload {
  licenseId: string;
  schoolSlug: string;
  classSlug: string;
  schoolName: string;
  className: string;
  plan: LicensePlan;
  issuedAt: string; // ISO string
  expiresAt: string; // ISO string
  deviceId?: string;
}

export type LicenseVerificationStatus =
  | "VALID"
  | "UNACTIVATED"
  | "MISMATCH_IDENTITY"
  | "EXPIRED"
  | "INVALID_SIGNATURE"
  | "CORRUPT_TOKEN";

export interface LicenseVerificationResult {
  status: LicenseVerificationStatus;
  isValid: boolean;
  payload: LicenseTokenPayload | null;
  currentSchoolSlug: string;
  currentClassSlug: string;
  message: string;
}
