import {
  ACADEMIC_MONTHS,
  MatrixSummary,
  SchoolClassIdentity,
} from "@/types/kas";
import {
  formatMonthsCoverageLabel,
  formatRupiah,
  getMonthLabel,
} from "@/lib/finance/calculator";

export type WhatsAppReportMode = "SUMMARY_ARREARS" | "FULL_STUDENT_RECAP";

/**
 * Menghasilkan teks laporan WhatsApp terformat rapi (bold, bullet, emoji)
 * Otomatis mencantumkan Nama Sekolah, Nama Kelas, Tahun Ajaran, Tanggal Update, dan Total Kas Terkumpul.
 */
export function generateWhatsAppReportText(
  mode: WhatsAppReportMode,
  identity: SchoolClassIdentity,
  matrix: MatrixSummary,
  reportDateStr?: string
): string {
  const dateDisplay =
    reportDateStr ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const cutoffLabel = getMonthLabel(identity.activeCutoffMonth);

  const headerLines = [
    `*LAPORAN REKAP KAS & IURAN KELAS*`,
    `*${identity.schoolName.toUpperCase()}*`,
    `Kelas: *${identity.className}* (TA ${identity.academicYear})`,
    `Iuran Bulanan: *${formatRupiah(identity.monthlyFee)} / bulan*`,
    `Periode Berjalan: *s.d. ${cutoffLabel}*`,
    `Tanggal Update: ${dateDisplay}`,
    `────────────────────────`,
    `*RINGKASAN KAS MASUK*`,
    `• Total Kas Terkumpul: *${formatRupiah(matrix.grandTotal)}*`,
    `• Siswa Lunas (s.d. ${cutoffLabel}): *${matrix.fullyPaidUntilCutoffCount} dari ${matrix.totalStudents} siswa*`,
    `• Siswa Belum Lunas (s.d. ${cutoffLabel}): *${matrix.studentsWithArrearsCount} siswa*`,
  ];

  if (mode === "SUMMARY_ARREARS") {
    const monthlyBreakdownLines = ACADEMIC_MONTHS.filter(
      (m) => matrix.monthlyTotals[m.key] > 0
    ).map(
      (m) => `  - ${m.label}: ${formatRupiah(matrix.monthlyTotals[m.key])}`
    );

    const arrearsRows = matrix.rows.filter((r) => r.hasAnyArrears);
    const arrearsLines =
      arrearsRows.length === 0
        ? [`✅ *Alhamdulillah, seluruh siswa sudah lunas s.d. bulan ${cutoffLabel}!*`]
        : arrearsRows.map((row, idx) => {
            const unpaidLabel = formatMonthsCoverageLabel(
              row.unpaidCutoffMonths
            );
            return `${idx + 1}. *${row.student.fullName}* — Belum bayar: _${unpaidLabel}_ (${formatRupiah(
              row.totalArrearsAmount
            )})`;
          });

    return [
      ...headerLines,
      "",
      `*REKAP PER BULAN:*`,
      ...monthlyBreakdownLines,
      `────────────────────────`,
      `*DAFTAR PENGINGAT TUNGGAKAN (s.d. ${cutoffLabel}):*`,
      ...arrearsLines,
      `────────────────────────`,
      `_Terima kasih atas kerja sama Bapak/Ibu Orang Tua Siswa._`,
      identity.treasurerName ? `_${identity.treasurerName}_` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  // Mode 2: Rekap Lengkap per Siswa
  const studentRecapLines = matrix.rows.map((row) => {
    const paidMonths = ACADEMIC_MONTHS.filter(
      (m) => row.cells[m.key]?.isPaid
    ).map((m) => m.key);

    const paidLabel =
      paidMonths.length > 0
        ? formatMonthsCoverageLabel(paidMonths)
        : "Belum ada pembayaran";

    const statusBadge = row.hasAnyArrears
      ? `⚠️ Kurang: ${formatMonthsCoverageLabel(row.unpaidCutoffMonths)}`
      : "✅ Lunas";

    return `${row.student.no}. *${row.student.fullName}*\n   • Terbayar: ${paidLabel} (*${formatRupiah(
      row.totalPaid
    )}*)\n   • Status (s.d. ${cutoffLabel}): ${statusBadge}`;
  });

  return [
    ...headerLines,
    `────────────────────────`,
    `*RINCIAN PEMBAYARAN PER SISWA:*`,
    ...studentRecapLines,
    `────────────────────────`,
    `*GRAND TOTAL KAS MASUK: ${formatRupiah(matrix.grandTotal)}*`,
    `_Terima kasih atas partisipasi Bapak/Ibu Orang Tua Siswa._`,
  ].join("\n");
}

/**
 * Membentuk URL wa.me resmi dengan encoding UTF-8 aman
 */
export function buildWhatsAppShareUrl(
  messageText: string,
  phoneNumber?: string
): string {
  const cleanPhone = phoneNumber ? phoneNumber.replace(/[^0-9]/g, "") : "";
  const encodedText = encodeURIComponent(messageText);
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}
