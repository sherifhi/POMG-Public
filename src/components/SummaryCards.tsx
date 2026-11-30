"use client";

import React from "react";
import { MatrixSummary, SchoolClassIdentity } from "@/types/kas";
import { formatRupiah, getMonthLabel } from "@/lib/finance/calculator";
import {
  AlertTriangle,
  CheckCircle2,
  ReceiptText,
  TrendingUp,
} from "lucide-react";

interface SummaryCardsProps {
  matrix: MatrixSummary;
  identity: SchoolClassIdentity;
  totalDoneTransactions: number;
  totalPendingTransactions: number;
}

export default function SummaryCards({
  matrix,
  identity,
  totalDoneTransactions,
  totalPendingTransactions,
}: SummaryCardsProps) {
  const cutoffLabel = getMonthLabel(identity.activeCutoffMonth);

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 print:grid-cols-4 print:gap-2">
      {/* Card 1: Grand Total Kas Masuk */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Grand Total Kas Masuk
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {formatRupiah(matrix.grandTotal)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            Periode Agustus s.d. Juni ({identity.academicYear})
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 print:hidden">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>

      {/* Card 2: Siswa Lunas s.d. Bulan Berjalan */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Lunas s.d. {cutoffLabel}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            {matrix.fullyPaidUntilCutoffCount}{" "}
            <span className="text-sm font-semibold text-slate-500">
              / {matrix.totalStudents} Siswa
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Iuran {formatRupiah(identity.monthlyFee)} / bulan
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 print:hidden">
          <CheckCircle2 className="w-5 h-5" />
        </div>
      </div>

      {/* Card 3: Tunggakan / Belum Bayar s.d. Bulan Berjalan */}
      <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Belum Lunas s.d. {cutoffLabel}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-700">
            {matrix.studentsWithArrearsCount}{" "}
            <span className="text-sm font-semibold text-amber-800/80">
              Siswa
            </span>
          </p>
          <p className="mt-1 text-xs text-amber-800 font-medium">
            Total Tunggakan: {formatRupiah(matrix.totalArrearsNominal)}
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 print:hidden">
          <AlertTriangle className="w-5 h-5" />
        </div>
      </div>

      {/* Card 4: Total Riwayat Transaksi */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Log Transaksi Kas
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {totalDoneTransactions}{" "}
            <span className="text-sm font-semibold text-emerald-700">Done</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalPendingTransactions > 0
              ? `${totalPendingTransactions} transaksi berstatus Pending`
              : " tersinkronisasi otomatis ke matriks"}
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 print:hidden">
          <ReceiptText className="w-5 h-5" />
        </div>
      </div>
    </section>
  );
}
