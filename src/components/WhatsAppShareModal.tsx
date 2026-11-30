"use client";

import React, { useMemo, useState } from "react";
import { MatrixSummary, SchoolClassIdentity } from "@/types/kas";
import {
  buildWhatsAppShareUrl,
  generateWhatsAppReportText,
  WhatsAppReportMode,
} from "@/lib/whatsapp/formatter";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  ListChecks,
  MessageSquareShare,
  X,
} from "lucide-react";

interface WhatsAppShareModalProps {
  isOpen: boolean;
  identity: SchoolClassIdentity;
  matrix: MatrixSummary;
  onClose: () => void;
}

export default function WhatsAppShareModal({
  isOpen,
  identity,
  matrix,
  onClose,
}: WhatsAppShareModalProps) {
  const [mode, setMode] = useState<WhatsAppReportMode>("SUMMARY_ARREARS");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [copied, setCopied] = useState(false);

  const reportText = useMemo(() => {
    return generateWhatsAppReportText(mode, identity, matrix);
  }, [mode, identity, matrix]);

  if (!isOpen) return null;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea copy
      const textarea = document.createElement("textarea");
      textarea.value = reportText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const waUrl = buildWhatsAppShareUrl(reportText, phoneNumber);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-600 text-white">
          <div className="flex items-center gap-2.5">
            <MessageSquareShare className="w-5 h-5" />
            <div>
              <h3 className="text-base font-bold">
                Bagikan Laporan Kas ke WhatsApp
              </h3>
              <p className="text-xs text-emerald-100">
                {identity.schoolName} • {identity.className} (TA{" "}
                {identity.academicYear})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-emerald-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Format Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode("SUMMARY_ARREARS")}
              className={`p-3 rounded-xl border text-left transition flex items-start gap-3 ${
                mode === "SUMMARY_ARREARS"
                  ? "border-emerald-600 bg-emerald-50/70 text-slate-900 ring-2 ring-emerald-500/30"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ListChecks className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  1. Rekap Ringkas & Tunggakan
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cocok untuk pengingat rutin di grup WhatsApp orang tua / wali
                  murid.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("FULL_STUDENT_RECAP")}
              className={`p-3 rounded-xl border text-left transition flex items-start gap-3 ${
                mode === "FULL_STUDENT_RECAP"
                  ? "border-emerald-600 bg-emerald-50/70 text-slate-900 ring-2 ring-emerald-500/30"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileText className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  2. Rekap Lengkap per Siswa
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mencantumkan rincian bulan terbayar dan status seluruh siswa
                  (1–{matrix.totalStudents}).
                </p>
              </div>
            </button>
          </div>

          {/* Optional Target Phone */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nomor Tujuan WhatsApp (Opsional — kosongkan untuk memilih grup/kontak di WA)
            </label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Contoh: 6281234567890 (kosongkan jika ingin kirim ke Grup WA)"
              className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Preview Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">
                Preview Pesan WhatsApp
              </label>
              <span className="text-[11px] text-slate-500">
                Format bold (*) & miring (_) otomatis rapi di WhatsApp
              </span>
            </div>
            <textarea
              readOnly
              rows={11}
              value={reportText}
              className="w-full text-xs font-mono p-3.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Teks Berhasil Disalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600" />
                  <span>Salin Teks Laporan</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Tutup
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
              >
                <span>Buka WhatsApp (wa.me)</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
