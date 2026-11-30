import {
  ACADEMIC_MONTHS,
  type KasTransaction,
  type MatrixSummary,
  type MonthKey,
  type SchoolClassIdentity,
  type Student,
  type StudentMatrixRow,
  type StudentMonthlyCell,
} from "@/types/kas";

const MONTH_LABEL_MAP: Record<MonthKey, string> = ACADEMIC_MONTHS.reduce(
  (acc, m) => {
    acc[m.key] = m.label;
    return acc;
  },
  {} as Record<MonthKey, string>
);

const MONTH_ORDER_MAP: Record<MonthKey, number> = ACADEMIC_MONTHS.reduce(
  (acc, m) => {
    acc[m.key] = m.order;
    return acc;
  },
  {} as Record<MonthKey, number>
);

export function getMonthLabel(key: MonthKey): string {
  return MONTH_LABEL_MAP[key] || key;
}

export function sortMonthsChronologically(months: MonthKey[]): MonthKey[] {
  return [...months].sort(
    (a, b) => (MONTH_ORDER_MAP[a] ?? 0) - (MONTH_ORDER_MAP[b] ?? 0)
  );
}

/**
 * Format angka ribuan bergaya tabel contoh (contoh: 100,000 atau 2,900,000)
 */
export function formatThousands(amount: number, useComma = true): string {
  if (!amount || amount === 0) return "-";
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, useComma ? "," : ".");
  return formatted;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/**
 * Menghasilkan label rentang bulan untuk kolom Keterangan Log Transaksi
 * Contoh:
 *   ["agustus"] -> "Agustus"
 *   ["agustus", "september", "oktober", "november", "desember"] -> "Agustus - Desember"
 *   ["agustus", "oktober"] (tidak berurutan) -> "Agustus, Oktober"
 */
export function formatMonthsCoverageLabel(months: MonthKey[]): string {
  if (!months || months.length === 0) return "-";
  const sorted = sortMonthsChronologically(Array.from(new Set(months)));
  if (sorted.length === 1) {
    return getMonthLabel(sorted[0]);
  }

  // Cek apakah bulan-bulan tersebut berurutan tanpa jeda
  let isContiguous = true;
  for (let i = 1; i < sorted.length; i++) {
    if (MONTH_ORDER_MAP[sorted[i]] !== MONTH_ORDER_MAP[sorted[i - 1]] + 1) {
      isContiguous = false;
      break;
    }
  }

  if (isContiguous) {
    const first = getMonthLabel(sorted[0]);
    const last = getMonthLabel(sorted[sorted.length - 1]);
    return `${first} - ${last}`;
  }

  return sorted.map((m) => getMonthLabel(m)).join(", ");
}

/**
 * Menghasilkan teks kolom Keterangan seperti pada Gambar 1:
 * Contoh: "Syarif Hidayatullah (Agustus - Desember)"
 */
export function formatTransactionKeterangan(tx: KasTransaction): string {
  if (tx.customNote && tx.customNote.trim()) {
    return tx.customNote.trim();
  }
  const monthLabel = formatMonthsCoverageLabel(tx.monthsCovered);
  return `${tx.displayName} (${monthLabel})`;
}

/**
 * Pure Function: Menghitung Matriks Rekap Bulanan dari Daftar Siswa & Log Transaksi
 * Setiap transaksi berstatus "Done" otomatis teralokasi ke sel bulan siswa terkait.
 */
export function calculateMatrixSummary(
  students: Student[],
  transactions: KasTransaction[],
  identity: SchoolClassIdentity
): MatrixSummary {
  const cutoffOrder = MONTH_ORDER_MAP[identity.activeCutoffMonth] ?? 3; // Default November (index 3)
  const monthlyFee = identity.monthlyFee || 20000;

  const monthlyTotals: Record<MonthKey, number> = {
    agustus: 0,
    september: 0,
    oktober: 0,
    november: 0,
    desember: 0,
    januari: 0,
    februari: 0,
    maret: 0,
    april: 0,
    mei: 0,
    juni: 0,
  };

  let grandTotal = 0;
  let fullyPaidUntilCutoffCount = 0;
  let studentsWithArrearsCount = 0;
  let totalArrearsNominal = 0;

  // Indeks transaksi Done berdasarkan studentId
  const doneTransactionsByStudent = new Map<string, KasTransaction[]>();
  for (const tx of transactions) {
    if (tx.status !== "Done") continue;
    const list = doneTransactionsByStudent.get(tx.studentId) || [];
    list.push(tx);
    doneTransactionsByStudent.set(tx.studentId, list);
  }

  const activeStudents = students
    .filter((s) => s.active)
    .sort((a, b) => a.no - b.no);

  const rows: StudentMatrixRow[] = activeStudents.map((student) => {
    const studentTxs = doneTransactionsByStudent.get(student.id) || [];

    const cells = {} as Record<MonthKey, StudentMonthlyCell>;
    let studentTotalPaid = 0;
    const unpaidCutoffMonths: MonthKey[] = [];
    let studentArrearsAmount = 0;

    for (const monthDef of ACADEMIC_MONTHS) {
      const mKey = monthDef.key;
      let amountPaidForMonth = 0;
      const matchingTxIds: string[] = [];

      for (const tx of studentTxs) {
        if (tx.monthsCovered.includes(mKey)) {
          const perMonth =
            tx.amountPerMonth > 0
              ? tx.amountPerMonth
              : tx.monthsCovered.length > 0
              ? Math.round(tx.totalAmount / tx.monthsCovered.length)
              : 0;
          amountPaidForMonth += perMonth;
          matchingTxIds.push(tx.id);
        }
      }

      const isPaid = amountPaidForMonth >= monthlyFee;
      const isWithinCutoff = monthDef.order <= cutoffOrder;
      const isArrears = isWithinCutoff && !isPaid;

      if (isArrears) {
        unpaidCutoffMonths.push(mKey);
        studentArrearsAmount += Math.max(0, monthlyFee - amountPaidForMonth);
      }

      cells[mKey] = {
        monthKey: mKey,
        amountPaid: amountPaidForMonth,
        isPaid,
        isArrears,
        transactionIds: matchingTxIds,
      };

      studentTotalPaid += amountPaidForMonth;
      monthlyTotals[mKey] += amountPaidForMonth;
      grandTotal += amountPaidForMonth;
    }

    const hasAnyArrears = unpaidCutoffMonths.length > 0;
    if (hasAnyArrears) {
      studentsWithArrearsCount += 1;
      totalArrearsNominal += studentArrearsAmount;
    } else {
      fullyPaidUntilCutoffCount += 1;
    }

    return {
      student,
      cells,
      totalPaid: studentTotalPaid,
      unpaidCutoffMonths,
      totalArrearsAmount: studentArrearsAmount,
      hasAnyArrears,
    };
  });

  return {
    rows,
    monthlyTotals,
    grandTotal,
    totalStudents: activeStudents.length,
    fullyPaidUntilCutoffCount,
    studentsWithArrearsCount,
    totalArrearsNominal,
  };
}

/**
 * Pure Function: Sinkronisasi klik cepat (Quick-Action) pada sel Matriks Bulanan ke Log Transaksi
 * - Jika bulan tersebut belum lunas -> membuat transaksi baru atau menambahkan bulan ke transaksi yang dipilih
 * - Jika bulan tersebut sudah lunas dan user memilih batalkan/hapus bulan itu -> mengeluarkan bulan tersebut dari transaksi terkait
 */
export function applyQuickCellToggle(
  transactions: KasTransaction[],
  student: Student,
  monthKey: MonthKey,
  monthlyFee: number,
  dateString?: string
): {
  updatedTransactions: KasTransaction[];
  actionTaken: "ADDED_PAYMENT" | "REMOVED_PAYMENT";
} {
  // Cek apakah sudah ada transaksi Done yang mencakup monthKey untuk siswa ini
  const existingTxIndex = transactions.findIndex(
    (tx) =>
      tx.studentId === student.id &&
      tx.status === "Done" &&
      tx.monthsCovered.includes(monthKey)
  );

  const todayFormatted =
    dateString ||
    (() => {
      const d = new Date();
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    })();

  if (existingTxIndex !== -1) {
    // Hapus bulan ini dari transaksi tersebut
    const targetTx = transactions[existingTxIndex];
    const remainingMonths = targetTx.monthsCovered.filter(
      (m) => m !== monthKey
    );

    let nextList: KasTransaction[];
    if (remainingMonths.length === 0) {
      // Jika transaksi hanya memiliki 1 bulan tersebut, hapus transaksinya
      nextList = transactions.filter((_, idx) => idx !== existingTxIndex);
    } else {
      const perMonth = targetTx.amountPerMonth || monthlyFee;
      const updatedTx: KasTransaction = {
        ...targetTx,
        monthsCovered: sortMonthsChronologically(remainingMonths),
        totalAmount: remainingMonths.length * perMonth,
      };
      nextList = transactions.map((tx, idx) =>
        idx === existingTxIndex ? updatedTx : tx
      );
    }

    return {
      updatedTransactions: reindexTransactions(nextList),
      actionTaken: "REMOVED_PAYMENT",
    };
  }

  // Tambahkan transaksi baru untuk bulan tersebut
  const newTx: KasTransaction = {
    id: `tx-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .substring(2, 6)}`,
    no: transactions.length + 1,
    date: todayFormatted,
    studentId: student.id,
    displayName: student.nickname || student.fullName,
    monthsCovered: [monthKey],
    amountPerMonth: monthlyFee,
    totalAmount: monthlyFee,
    status: "Done",
    createdAt: new Date().toISOString(),
  };

  return {
    updatedTransactions: reindexTransactions([...transactions, newTx]),
    actionTaken: "ADDED_PAYMENT",
  };
}

/**
 * Pure Function: Duplikasi Transaksi untuk mempercepat input berulang
 */
export function duplicateTransactionEntry(
  sourceTx: KasTransaction,
  existingTransactions: KasTransaction[]
): KasTransaction {
  const d = new Date();
  const todayStr = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

  return {
    ...sourceTx,
    id: `tx-dup-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .substring(2, 6)}`,
    no: existingTransactions.length + 1,
    date: todayStr,
    monthsCovered: [...sourceTx.monthsCovered],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Merapikan nomor urut transaksi (1..N)
 */
export function reindexTransactions(
  transactions: KasTransaction[]
): KasTransaction[] {
  return transactions.map((tx, index) => ({
    ...tx,
    no: index + 1,
  }));
}
