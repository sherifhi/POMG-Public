"use client";

import React, { useEffect, useState } from "react";
import {
  ACADEMIC_MONTHS,
  KasTransaction,
  MatrixSummary,
  MonthKey,
  Student,
  TransactionStatus,
} from "@/types/kas";
import {
  formatMonthsCoverageLabel,
  formatRupiah,
  sortMonthsChronologically,
} from "@/lib/finance/calculator";
import { getMonthRange } from "@/lib/storage/seed";
import { Calendar, Check, X } from "lucide-react";

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: KasTransaction | null;
  preselectedStudent: Student | null;
  preselectedMonth: MonthKey | null;
  students: Student[];
  monthlyFee: number;
  matrix: MatrixSummary;
  onClose: () => void;
  onSave: (txData: {
    id?: string;
    date: string;
    studentId: string;
    displayName: string;
    monthsCovered: MonthKey[];
    amountPerMonth: number;
    totalAmount: number;
    status: TransactionStatus;
  }) => void;
}

export default function TransactionModal({
  isOpen,
  editingTransaction,
  preselectedStudent,
  preselectedMonth,
  students,
  monthlyFee,
  matrix,
  onClose,
  onSave,
}: TransactionModalProps) {
  const activeStudents = students.filter((s) => s.active);

  const [studentId, setStudentId] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [selectedMonths, setSelectedMonths] = useState<MonthKey[]>(["agustus"]);
  const [rangeStart, setRangeStart] = useState<MonthKey>("agustus");
  const [rangeEnd, setRangeEnd] = useState<MonthKey>("desember");
  const [amountPerMonth, setAmountPerMonth] = useState<number>(monthlyFee);
  const [status, setStatus] = useState<TransactionStatus>("Done");

  useEffect(() => {
    if (!isOpen) return;

    const d = new Date();
    const todayFormatted = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

    if (editingTransaction) {
      setStudentId(editingTransaction.studentId);
      setDisplayName(editingTransaction.displayName);
      setDate(editingTransaction.date);
      setSelectedMonths(
        sortMonthsChronologically(editingTransaction.monthsCovered)
      );
      if (editingTransaction.monthsCovered.length > 0) {
        const sorted = sortMonthsChronologically(
          editingTransaction.monthsCovered
        );
        setRangeStart(sorted[0]);
        setRangeEnd(sorted[sorted.length - 1]);
      }
      setAmountPerMonth(editingTransaction.amountPerMonth || monthlyFee);
      setStatus(editingTransaction.status);
    } else {
      const initialStudent = preselectedStudent || activeStudents[0];
      const initialMonth = preselectedMonth || "agustus";
      setStudentId(initialStudent?.id || "");
      setDisplayName(
        initialStudent?.nickname || initialStudent?.fullName || ""
      );
      setDate(todayFormatted);
      setSelectedMonths([initialMonth]);
      setRangeStart(initialMonth);
      setRangeEnd(initialMonth);
      setAmountPerMonth(monthlyFee);
      setStatus("Done");
    }
  }, [
    isOpen,
    editingTransaction,
    preselectedStudent,
    preselectedMonth,
    monthlyFee,
  ]);

  if (!isOpen) return null;

  const handleStudentChange = (newStudentId: string) => {
    setStudentId(newStudentId);
    const found = students.find((s) => s.id === newStudentId);
    if (found) {
      setDisplayName(found.nickname || found.fullName);
    }
  };

  const toggleMonthSelection = (mKey: MonthKey) => {
    setSelectedMonths((prev) => {
      if (prev.includes(mKey)) {
        if (prev.length === 1) return prev; // Minimal 1 bulan
        return sortMonthsChronologically(prev.filter((item) => item !== mKey));
      }
      return sortMonthsChronologically([...prev, mKey]);
    });
  };

  const applyRangeSelection = (start: MonthKey, end: MonthKey) => {
    setRangeStart(start);
    setRangeEnd(end);
    setSelectedMonths(getMonthRange(start, end));
  };

  const studentMatrixRow = matrix.rows.find((r) => r.student.id === studentId);
  const totalAmount = selectedMonths.length * amountPerMonth;
  const previewKeterangan = `${displayName || "Nama Siswa"} (${formatMonthsCoverageLabel(
    selectedMonths
  )})`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || selectedMonths.length === 0) return;

    onSave({
      id: editingTransaction?.id,
      date: date.trim() || "1/11/2026",
      studentId,
      displayName: displayName.trim(),
      monthsCovered: sortMonthsChronologically(selectedMonths),
      amountPerMonth,
      totalAmount,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {editingTransaction
                ? `Edit Transaksi #${editingTransaction.no}`
                : "Tambah Transaksi Kas Masuk"}
            </h3>
            <p className="text-xs text-slate-500">
              Otomatis mengalokasikan pembayaran ke Matriks Rekap Bulanan Siswa
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pilih Siswa
              </label>
              <select
                value={studentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                required
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {activeStudents.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.no}. {stu.fullName} ({stu.nickname})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Tampil di Keterangan
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Syarif Hidayatullah / Albi"
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tanggal Transaksi
              </label>
              <input
                type="text"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="Contoh: 9/11/2026"
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nominal per Bulan (Rp)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                required
                value={amountPerMonth}
                onChange={(e) =>
                  setAmountPerMonth(Math.max(0, Number(e.target.value)))
                }
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Status Pembayaran
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TransactionStatus)}
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Done">Done (Masuk Rekap Matriks)</option>
                <option value="Pending">Pending (Menunggu Konfirmasi)</option>
              </select>
            </div>
          </div>

          {/* Quick Range Selector */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                Pilih Rentang Bulan Cepat
              </span>
              <div className="flex items-center gap-1.5 text-xs">
                <select
                  aria-label="Dari Bulan"
                  value={rangeStart}
                  onChange={(e) =>
                    applyRangeSelection(e.target.value as MonthKey, rangeEnd)
                  }
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 font-medium"
                >
                  {ACADEMIC_MONTHS.map((m) => (
                    <option key={m.key} value={m.key}>
                      Dari: {m.label}
                    </option>
                  ))}
                </select>
                <span className="text-slate-400">s.d.</span>
                <select
                  aria-label="Sampai Bulan"
                  value={rangeEnd}
                  onChange={(e) =>
                    applyRangeSelection(rangeStart, e.target.value as MonthKey)
                  }
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-800 font-medium"
                >
                  {ACADEMIC_MONTHS.map((m) => (
                    <option key={m.key} value={m.key}>
                      Sampai: {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Individual Month Toggle Chips */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {ACADEMIC_MONTHS.map((m) => {
                const isChecked = selectedMonths.includes(m.key);
                const alreadyPaidInMatrix =
                  studentMatrixRow?.cells[m.key]?.isPaid;

                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleMonthSelection(m.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border text-left flex items-center justify-between transition ${
                      isChecked
                        ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                        : alreadyPaidInMatrix
                        ? "bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <span>{m.label}</span>
                    {isChecked ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : alreadyPaidInMatrix ? (
                      <span className="text-[10px] px-1 rounded bg-emerald-200/80 text-emerald-900">
                        Lunas
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Summary Box */}
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Preview Keterangan Log Transaksi
              </p>
              <p className="text-sm font-bold text-slate-900">
                {previewKeterangan}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Total ({selectedMonths.length} Bulan)
              </p>
              <p className="text-lg font-extrabold text-emerald-800">
                {formatRupiah(totalAmount)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
            >
              {editingTransaction ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
