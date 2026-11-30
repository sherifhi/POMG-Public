"use client";

import React, { useMemo, useState } from "react";
import {
  ACADEMIC_MONTHS,
  MatrixSummary,
  MonthKey,
  SchoolClassIdentity,
  Student,
  StudentMonthlyCell,
} from "@/types/kas";
import {
  formatRupiah,
  formatThousands,
  getMonthLabel,
} from "@/lib/finance/calculator";
import {
  AlertCircle,
  CalendarPlus,
  Check,
  Filter,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

interface MonthlyMatrixTableProps {
  matrix: MatrixSummary;
  identity: SchoolClassIdentity;
  onQuickToggleCell: (student: Student, monthKey: MonthKey) => void;
  onOpenMultiMonthModal: (student: Student, initialMonth: MonthKey) => void;
  onOpenStudentModal: () => void;
}

interface SelectedCellQuickAction {
  student: Student;
  monthKey: MonthKey;
  cell: StudentMonthlyCell;
}

export default function MonthlyMatrixTable({
  matrix,
  identity,
  onQuickToggleCell,
  onOpenMultiMonthModal,
  onOpenStudentModal,
}: MonthlyMatrixTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"ALL" | "ARREARS" | "PAID">(
    "ALL"
  );
  const [activeCell, setActiveCell] =
    useState<SelectedCellQuickAction | null>(null);

  const filteredRows = useMemo(() => {
    return matrix.rows.filter((row) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesName =
        !q ||
        row.student.fullName.toLowerCase().includes(q) ||
        row.student.nickname.toLowerCase().includes(q) ||
        String(row.student.no) === q;

      if (!matchesName) return false;
      if (filterMode === "ARREARS") return row.hasAnyArrears;
      if (filterMode === "PAID") return !row.hasAnyArrears;
      return true;
    });
  }, [matrix.rows, searchQuery, filterMode]);

  const cutoffOrder =
    ACADEMIC_MONTHS.find((m) => m.key === identity.activeCutoffMonth)?.order ??
    3;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-slate-800 print:shadow-none">
      {/* Toolbar & Legend (Hidden on Print) */}
      <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-slate-50/60 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa..."
              className="pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-48 sm:w-60"
            />
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setFilterMode("ALL")}
              className={`px-2.5 py-1 rounded-md transition ${
                filterMode === "ALL"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua ({matrix.totalStudents})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("ARREARS")}
              className={`px-2.5 py-1 rounded-md transition ${
                filterMode === "ARREARS"
                  ? "bg-amber-500 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tunggakan ({matrix.studentsWithArrearsCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("PAID")}
              className={`px-2.5 py-1 rounded-md transition ${
                filterMode === "PAID"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Lunas ({matrix.fullyPaidUntilCutoffCount})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="w-3.5 h-3.5 rounded bg-yellow-300 border border-amber-400 inline-block" />
            <span>
              Kuning = Belum bayar s.d.{" "}
              <strong>{getMonthLabel(identity.activeCutoffMonth)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Klik sel bulan untuk mencatat / ubah pembayaran</span>
          </div>
          <button
            type="button"
            onClick={onOpenStudentModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold bg-slate-900 hover:bg-slate-800 text-white transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Kelola Siswa</span>
          </button>
        </div>
      </div>

      {/* Quick Action Bar when a cell is clicked */}
      {activeCell && (
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
              Quick Action Sel
            </span>
            <span>
              Siswa: <strong>{activeCell.student.fullName}</strong> • Bulan:{" "}
              <strong className="text-amber-300">
                {getMonthLabel(activeCell.monthKey)}
              </strong>{" "}
              • Status saat ini:{" "}
              {activeCell.cell.isPaid ? (
                <span className="text-emerald-400 font-semibold">
                  LUNAS ({formatRupiah(activeCell.cell.amountPaid)})
                </span>
              ) : (
                <span className="text-amber-300 font-semibold">
                  BELUM BAYAR
                </span>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onQuickToggleCell(activeCell.student, activeCell.monthKey);
                setActiveCell(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeCell.cell.isPaid
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-emerald-500 hover:bg-emerald-600 text-slate-950"
              }`}
            >
              {activeCell.cell.isPaid ? (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  Batalkan Lunas Bulan {getMonthLabel(activeCell.monthKey)}
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Tandai Lunas {getMonthLabel(activeCell.monthKey)} (
                  {formatThousands(identity.monthlyFee)})
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenMultiMonthModal(activeCell.student, activeCell.monthKey);
                setActiveCell(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white transition"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Input Rentang Beberapa Bulan...
            </button>

            <button
              type="button"
              onClick={() => setActiveCell(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Responsive Matrix Table matching Image 2 */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-[13px]">
          <thead>
            <tr className="bg-slate-100 text-slate-900 border-b border-slate-300">
              <th
                rowSpan={2}
                className="border-r border-slate-300 px-2.5 py-2 text-center font-bold w-10 sticky left-0 bg-slate-100 z-10"
              >
                No
              </th>
              <th
                rowSpan={2}
                className="border-r border-slate-300 px-3 py-2 text-left font-bold min-w-[215px] sticky left-10 bg-slate-100 z-10"
              >
                Nama Siswa
              </th>
              <th
                colSpan={ACADEMIC_MONTHS.length}
                className="border-b border-r border-slate-300 px-3 py-1.5 text-center font-bold tracking-wide bg-slate-200/70"
              >
                Bulan
              </th>
              <th
                rowSpan={2}
                className="px-3 py-2 text-right font-bold min-w-[100px] bg-slate-100"
              >
                Total
              </th>
            </tr>
            <tr className="bg-slate-100 text-slate-800 border-b-2 border-slate-400">
              {ACADEMIC_MONTHS.map((m) => {
                const isWithinCutoff = m.order <= cutoffOrder;
                return (
                  <th
                    key={m.key}
                    className={`border-r border-slate-300 px-2.5 py-1.5 text-center font-bold min-w-[82px] ${
                      isWithinCutoff ? "bg-slate-100" : "bg-slate-50 text-slate-600"
                    }`}
                  >
                    {m.label}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {filteredRows.map((row) => {
              // Seperti baris No. 24 (Zeyn Malik Alfarisqy Faiq) pada Gambar 2:
              // Jika siswa sama sekali belum membayar (totalPaid === 0) dan punya tunggakan, beri highlight kuning tegas pada sel nama siswa.
              const isZeroPaidArrears =
                row.totalPaid === 0 && row.hasAnyArrears;

              return (
                <tr
                  key={row.student.id}
                  className="hover:bg-slate-50/90 transition-colors"
                >
                  <td className="border-r border-slate-300 px-2.5 py-1.5 text-center font-bold text-slate-800 sticky left-0 bg-white z-10">
                    {row.student.no}
                  </td>

                  <td
                    className={`border-r border-slate-300 px-3 py-1.5 font-bold sticky left-10 z-10 ${
                      isZeroPaidArrears
                        ? "bg-yellow-300 text-slate-950"
                        : "bg-white text-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate">{row.student.fullName}</span>
                      {row.hasAnyArrears && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 shrink-0 print:hidden"
                          title={`Tunggakan: ${row.unpaidCutoffMonths
                            .map((m) => getMonthLabel(m))
                            .join(", ")}`}
                        >
                          <AlertCircle className="w-2.5 h-2.5 text-amber-700" />
                          -{row.unpaidCutoffMonths.length} bln
                        </span>
                      )}
                    </div>
                  </td>

                  {ACADEMIC_MONTHS.map((m) => {
                    const cell = row.cells[m.key];
                    const isSelected =
                      activeCell?.student.id === row.student.id &&
                      activeCell?.monthKey === m.key;

                    return (
                      <td
                        key={m.key}
                        onClick={() =>
                          setActiveCell({
                            student: row.student,
                            monthKey: m.key,
                            cell,
                          })
                        }
                        title={`Klik untuk ubah pembayaran ${row.student.fullName} - Bulan ${m.label}`}
                        className={`border-r border-slate-300 px-2.5 py-1.5 text-right font-mono cursor-pointer select-none transition ${
                          isSelected
                            ? "ring-2 ring-inset ring-slate-900 bg-emerald-100 font-bold"
                            : cell.isArrears
                            ? "bg-[#ffff00] hover:bg-yellow-300 text-amber-950 font-semibold"
                            : cell.isPaid
                            ? "bg-white hover:bg-emerald-50/70 text-slate-800"
                            : "bg-white hover:bg-slate-100 text-slate-400"
                        }`}
                      >
                        {cell.amountPaid > 0 ? (
                          formatThousands(cell.amountPaid)
                        ) : cell.isArrears ? (
                          <span className="inline-block w-full text-center text-[10px] font-sans font-semibold text-amber-900/70 print:hidden">
                            •
                          </span>
                        ) : (
                          ""
                        )}
                      </td>
                    );
                  })}

                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-slate-900 bg-slate-50/60">
                    {row.totalPaid > 0 ? formatThousands(row.totalPaid) : "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Bottom Summary Row matching Image 2 */}
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-800 font-bold text-slate-900">
              <td
                colSpan={2}
                className="border-r border-slate-300 px-3 py-2 text-center font-bold sticky left-0 bg-slate-100 z-10"
              >
                Total
              </td>
              {ACADEMIC_MONTHS.map((m) => (
                <td
                  key={m.key}
                  className="border-r border-slate-300 px-2.5 py-2 text-right font-mono font-bold text-slate-900"
                >
                  {formatThousands(matrix.monthlyTotals[m.key])}
                </td>
              ))}
              <td className="px-3 py-2 text-right font-mono font-extrabold text-emerald-900 bg-emerald-50/80 print:bg-transparent">
                {formatThousands(matrix.grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
