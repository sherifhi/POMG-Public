"use client";

import React, { useMemo, useState } from "react";
import { KasTransaction } from "@/types/kas";
import {
  formatThousands,
  formatTransactionKeterangan,
} from "@/lib/finance/calculator";
import {
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

interface TransactionLogTableProps {
  transactions: KasTransaction[];
  onAddTransaction: () => void;
  onEditTransaction: (tx: KasTransaction) => void;
  onDuplicateTransaction: (tx: KasTransaction) => void;
  onToggleStatus: (tx: KasTransaction) => void;
  onDeleteTransaction: (tx: KasTransaction) => void;
}

export default function TransactionLogTable({
  transactions,
  onAddTransaction,
  onEditTransaction,
  onDuplicateTransaction,
  onToggleStatus,
  onDeleteTransaction,
}: TransactionLogTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Done" | "Pending">(
    "ALL"
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (statusFilter !== "ALL" && tx.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const ket = formatTransactionKeterangan(tx).toLowerCase();
      return (
        ket.includes(q) ||
        tx.date.toLowerCase().includes(q) ||
        String(tx.no) === q
      );
    });
  }, [transactions, searchQuery, statusFilter]);

  const totalFilteredAmount = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.status === "Done")
      .reduce((sum, t) => sum + t.totalAmount, 0);
  }, [filteredTransactions]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-slate-800 print:shadow-none">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/60 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari keterangan atau tanggal..."
              className="pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-56 sm:w-64"
            />
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-2.5 py-1 rounded-md transition ${
                statusFilter === "ALL"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua ({transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("Done")}
              className={`px-2.5 py-1 rounded-md transition ${
                statusFilter === "Done"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Done ({transactions.filter((t) => t.status === "Done").length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("Pending")}
              className={`px-2.5 py-1 rounded-md transition ${
                statusFilter === "Pending"
                  ? "bg-amber-500 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Pending (
              {transactions.filter((t) => t.status === "Pending").length})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddTransaction}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Transaksi Kas</span>
        </button>
      </div>

      {/* Transaction Log Table matching Image 1 */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-100 text-slate-900 border-b-2 border-slate-400">
              <th className="border-r border-slate-300 px-3 py-2.5 text-center font-bold w-14">
                No
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-center font-bold w-32">
                Tanggal
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-left font-bold">
                Keterangan
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-right font-bold w-36">
                Jumlah
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-center font-bold w-28">
                Status
              </th>
              <th className="px-3 py-2.5 text-center font-bold w-32 print:hidden">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Belum ada data transaksi yang cocok dengan pencarian.
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => {
                const keterangan = formatTransactionKeterangan(tx);
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="border-r border-slate-300 px-3 py-2 text-center font-medium text-slate-800">
                      {tx.no}
                    </td>
                    <td className="border-r border-slate-300 px-4 py-2 text-center font-medium text-slate-800">
                      {tx.date}
                    </td>
                    <td className="border-r border-slate-300 px-4 py-2 text-left text-slate-900 font-medium">
                      {keterangan}
                    </td>
                    <td className="border-r border-slate-300 px-4 py-2 text-right font-mono font-semibold text-slate-900">
                      {formatThousands(tx.totalAmount)}
                    </td>
                    <td className="border-r border-slate-300 px-4 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(tx)}
                        title="Klik untuk ubah status Done / Pending"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold transition ${
                          tx.status === "Done"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                        }`}
                      >
                        {tx.status === "Done" ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 print:hidden" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-600 print:hidden" />
                        )}
                        <span>{tx.status}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-center print:hidden">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          title="Edit Transaksi"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateTransaction(tx)}
                          title="Duplikasi Transaksi"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          title="Hapus Transaksi"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-800 font-bold text-slate-900">
              <td
                colSpan={3}
                className="border-r border-slate-300 px-4 py-2.5 text-right"
              >
                Total Kas Masuk (Status Done)
              </td>
              <td className="border-r border-slate-300 px-4 py-2.5 text-right font-mono font-extrabold text-emerald-900">
                {formatThousands(totalFilteredAmount)}
              </td>
              <td className="border-r border-slate-300 px-4 py-2.5 text-center text-xs text-slate-600">
                {
                  filteredTransactions.filter((t) => t.status === "Done")
                    .length
                }{" "}
                entri
              </td>
              <td className="print:hidden" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
