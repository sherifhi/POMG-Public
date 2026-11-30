import {
  ACADEMIC_MONTHS,
  type ClassProfile,
  type KasTransaction,
  type MonthKey,
  type SchoolClassIdentity,
  type StorageSchemaV1,
  type Student,
} from "@/types/kas";

export function getMonthRange(start: MonthKey, end: MonthKey): MonthKey[] {
  const startIdx = ACADEMIC_MONTHS.findIndex((m) => m.key === start);
  const endIdx = ACADEMIC_MONTHS.findIndex((m) => m.key === end);
  if (startIdx === -1 || endIdx === -1) return [start];
  const low = Math.min(startIdx, endIdx);
  const high = Math.max(startIdx, endIdx);
  return ACADEMIC_MONTHS.slice(low, high + 1).map((m) => m.key);
}

export const INITIAL_IDENTITY: SchoolClassIdentity = {
  schoolName: "SDN 01 Bekasi",
  className: "Kelas 4A",
  academicYear: "2026/2027",
  monthlyFee: 20000,
  activeCutoffMonth: "november",
  treasurerName: "Bendahara Paguyuban Kelas",
};

export const INITIAL_STUDENTS: Student[] = [
  { id: "stu-01", no: 1, fullName: "Albiansyah Afif Alfarezel", nickname: "Albi", active: true },
  { id: "stu-02", no: 2, fullName: "Andra Dira Ar-Rayyan", nickname: "Andra", active: true },
  { id: "stu-03", no: 3, fullName: "Albertha Naela Ramadiva", nickname: "Albertha", active: true },
  { id: "stu-04", no: 4, fullName: "Alif Ramadhan Rasyid Barus", nickname: "Alif Ramadhan", active: true },
  { id: "stu-05", no: 5, fullName: "Atharra Zayn Alkhalifi", nickname: "Athara", active: true },
  { id: "stu-06", no: 6, fullName: "Ameera Sayyidah Alaya", nickname: "Ameera", active: true },
  { id: "stu-07", no: 7, fullName: "Ben Acker Huza Wiguna", nickname: "Ben", active: true },
  { id: "stu-08", no: 8, fullName: "Dzaky Nur Hafidz", nickname: "Dzaky", active: true },
  { id: "stu-09", no: 9, fullName: "Ghaisan Tabish Syahlova", nickname: "Ghaisan", active: true },
  { id: "stu-10", no: 10, fullName: "Havva Tsamira Mahveen", nickname: "Havva", active: true },
  { id: "stu-11", no: 11, fullName: "Miralem Mazhar Rasendria", nickname: "Miralem Mazhar", active: true },
  { id: "stu-12", no: 12, fullName: "Nadira Syafira Putri", nickname: "Nadira", active: true },
  { id: "stu-13", no: 13, fullName: "Prisilia Putri Karami", nickname: "Prisilia", active: true },
  { id: "stu-14", no: 14, fullName: "Queen Yasmin Nayyara Harumi Adrian", nickname: "Queen", active: true },
  { id: "stu-15", no: 15, fullName: "Qiana Assyifa Nauranisa", nickname: "Qiana", active: true },
  { id: "stu-16", no: 16, fullName: "Raffasya Athala Syailendra", nickname: "Raffasya", active: true },
  { id: "stu-17", no: 17, fullName: "Ryu Zayn Azema Alfarizqi", nickname: "Ryu", active: true },
  { id: "stu-18", no: 18, fullName: "Rizwan Naufal Iftikhar", nickname: "Rizwan", active: true },
  { id: "stu-19", no: 19, fullName: "Syifa Khaira Ramadhanty", nickname: "Syifa", active: true },
  { id: "stu-20", no: 20, fullName: "Syarif Hidayatullah", nickname: "Syarif Hidayatullah", active: true },
  { id: "stu-21", no: 21, fullName: "Syaqilla Laila Ramadhani", nickname: "Syaqilla", active: true },
  { id: "stu-22", no: 22, fullName: "Uwais Alfarizqi", nickname: "Uwais", active: true },
  { id: "stu-23", no: 23, fullName: "Zafran Athaillah Rasyid", nickname: "Zafran", active: true },
  { id: "stu-24", no: 24, fullName: "Zeyn Malik Alfarisqy Faiq", nickname: "Zeyn", active: true },
  { id: "stu-25", no: 25, fullName: "Rania Shakila Faliha", nickname: "Rania", active: true },
];

interface RawSeedTx {
  no: number;
  date: string;
  studentId: string;
  displayName: string;
  startMonth: MonthKey;
  endMonth: MonthKey;
}

const RAW_SEED_TRANSACTIONS: RawSeedTx[] = [
  { no: 1, date: "21/8/2026", studentId: "stu-20", displayName: "Syarif Hidayatullah", startMonth: "agustus", endMonth: "desember" },
  { no: 2, date: "25/8/2026", studentId: "stu-11", displayName: "Miralem Mazhar", startMonth: "agustus", endMonth: "desember" },
  { no: 3, date: "29/8/2026", studentId: "stu-04", displayName: "Alif Ramadhan", startMonth: "agustus", endMonth: "desember" },
  { no: 4, date: "29/8/2026", studentId: "stu-15", displayName: "Qiana", startMonth: "agustus", endMonth: "desember" },
  { no: 5, date: "29/8/2026", studentId: "stu-01", displayName: "Albi", startMonth: "agustus", endMonth: "desember" },
  { no: 6, date: "29/8/2026", studentId: "stu-12", displayName: "Nadira", startMonth: "agustus", endMonth: "desember" },
  { no: 7, date: "29/8/2026", studentId: "stu-08", displayName: "Dzaky", startMonth: "agustus", endMonth: "desember" },
  { no: 8, date: "29/8/2026", studentId: "stu-19", displayName: "Syifa", startMonth: "agustus", endMonth: "agustus" },
  { no: 9, date: "31/8/2026", studentId: "stu-14", displayName: "Queen", startMonth: "agustus", endMonth: "desember" },
  { no: 10, date: "31/8/2026", studentId: "stu-10", displayName: "Havva", startMonth: "agustus", endMonth: "desember" },
  { no: 11, date: "31/8/2026", studentId: "stu-18", displayName: "Rizwan", startMonth: "agustus", endMonth: "desember" },
  { no: 12, date: "1/9/2026", studentId: "stu-22", displayName: "Uwais", startMonth: "agustus", endMonth: "januari" },
  { no: 13, date: "1/9/2026", studentId: "stu-23", displayName: "Zafran", startMonth: "agustus", endMonth: "desember" },
  { no: 14, date: "1/9/2026", studentId: "stu-06", displayName: "Ameera", startMonth: "agustus", endMonth: "juni" },
  { no: 15, date: "1/9/2026", studentId: "stu-21", displayName: "Syaqilla", startMonth: "agustus", endMonth: "juni" },
  { no: 16, date: "2/9/2026", studentId: "stu-03", displayName: "Albertha", startMonth: "agustus", endMonth: "desember" },
  { no: 17, date: "16/9/2026", studentId: "stu-17", displayName: "Ryu", startMonth: "agustus", endMonth: "desember" },
  { no: 18, date: "17/9/2026", studentId: "stu-09", displayName: "Ghaisan", startMonth: "agustus", endMonth: "desember" },
  { no: 19, date: "17/9/2026", studentId: "stu-25", displayName: "Rania", startMonth: "agustus", endMonth: "mei" },
  { no: 20, date: "17/9/2026", studentId: "stu-07", displayName: "Ben", startMonth: "agustus", endMonth: "september" },
  { no: 21, date: "17/9/2026", studentId: "stu-16", displayName: "Fasya", startMonth: "agustus", endMonth: "agustus" },
  { no: 22, date: "17/9/2026", studentId: "stu-02", displayName: "Andra", startMonth: "agustus", endMonth: "september" },
  { no: 23, date: "30/9/2026", studentId: "stu-19", displayName: "Syifa", startMonth: "september", endMonth: "oktober" },
  { no: 24, date: "30/9/2026", studentId: "stu-20", displayName: "Syarif", startMonth: "januari", endMonth: "juni" },
  { no: 25, date: "1/10/2026", studentId: "stu-05", displayName: "Athara", startMonth: "agustus", endMonth: "desember" },
  { no: 26, date: "13/10/2026", studentId: "stu-07", displayName: "Ben", startMonth: "oktober", endMonth: "desember" },
  { no: 27, date: "27/10/2026", studentId: "stu-19", displayName: "Syifa", startMonth: "november", endMonth: "desember" },
  { no: 28, date: "30/10/2026", studentId: "stu-16", displayName: "Raffasya", startMonth: "september", endMonth: "oktober" },
  { no: 29, date: "9/11/2026", studentId: "stu-13", displayName: "Prisilia", startMonth: "agustus", endMonth: "juni" },
];

export const INITIAL_TRANSACTIONS: KasTransaction[] = RAW_SEED_TRANSACTIONS.map(
  (item) => {
    const monthsCovered = getMonthRange(item.startMonth, item.endMonth);
    const amountPerMonth = 20000;
    return {
      id: `tx-seed-${String(item.no).padStart(2, "0")}`,
      no: item.no,
      date: item.date,
      studentId: item.studentId,
      displayName: item.displayName,
      monthsCovered,
      amountPerMonth,
      totalAmount: monthsCovered.length * amountPerMonth,
      status: "Done",
      createdAt: "2026-11-09T08:00:00.000Z",
    };
  }
);

export function createSeedProfile(): ClassProfile {
  const now = new Date().toISOString();
  return {
    id: "profile-default-v1",
    name: `${INITIAL_IDENTITY.schoolName} - ${INITIAL_IDENTITY.className} (${INITIAL_IDENTITY.academicYear})`,
    identity: { ...INITIAL_IDENTITY },
    students: INITIAL_STUDENTS.map((s) => ({ ...s })),
    transactions: INITIAL_TRANSACTIONS.map((t) => ({
      ...t,
      monthsCovered: [...t.monthsCovered],
    })),
    updatedAt: now,
  };
}

export function createSeedStorageSchema(): StorageSchemaV1 {
  const defaultProfile = createSeedProfile();
  return {
    version: 1,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    lastSavedAt: new Date().toISOString(),
  };
}
