"use client";

import React, { useState } from "react";
import {
  ACADEMIC_MONTHS,
  ClassProfile,
  LicenseVerificationResult,
  MonthKey,
  SchoolClassIdentity,
} from "@/types/kas";
import { formatRupiah, getMonthLabel } from "@/lib/finance/calculator";
import {
  Building2,
  Calendar,
  Check,
  Database,
  Edit3,
  KeyRound,
  MessageSquareShare,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";

interface HeaderIdentityProps {
  identity: SchoolClassIdentity;
  profiles: ClassProfile[];
  activeProfileId: string;
  licenseStatus: LicenseVerificationResult;
  onUpdateIdentity: (nextIdentity: SchoolClassIdentity) => void;
  onSelectProfile: (profileId: string) => void;
  onOpenWhatsAppModal: () => void;
  onOpenLicenseModal: () => void;
  onOpenDataModal: () => void;
  onPrintReport: () => void;
}

export default function HeaderIdentity({
  identity,
  profiles,
  activeProfileId,
  licenseStatus,
  onUpdateIdentity,
  onSelectProfile,
  onOpenWhatsAppModal,
  onOpenLicenseModal,
  onOpenDataModal,
  onPrintReport,
}: HeaderIdentityProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [schoolName, setSchoolName] = useState(identity.schoolName);
  const [className, setClassName] = useState(identity.className);
  const [academicYear, setAcademicYear] = useState(identity.academicYear);
  const [monthlyFee, setMonthlyFee] = useState(String(identity.monthlyFee));
  const [activeCutoffMonth, setActiveCutoffMonth] = useState<MonthKey>(
    identity.activeCutoffMonth
  );
  const [treasurerName, setTreasurerName] = useState(
    identity.treasurerName || ""
  );

  const startEditing = () => {
    setSchoolName(identity.schoolName);
    setClassName(identity.className);
    setAcademicYear(identity.academicYear);
    setMonthlyFee(String(identity.monthlyFee));
    setActiveCutoffMonth(identity.activeCutoffMonth);
    setTreasurerName(identity.treasurerName || "");
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFee = Math.max(1000, Number(monthlyFee) || 20000);
    onUpdateIdentity({
      schoolName: schoolName.trim() || "SDN 01 Bekasi",
      className: className.trim() || "Kelas 4A",
      academicYear: academicYear.trim() || "2026/2027",
      monthlyFee: parsedFee,
      activeCutoffMonth,
      treasurerName: treasurerName.trim() || "Bendahara Kelas",
    });
    setIsEditing(false);
  };

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm print:shadow-none print:border-b-2 print:border-slate-900">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">
        {/* Top Bar: Brand, Profile Switcher, License Status & Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Left: Dynamic School & Class Identity */}
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm print:hidden">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 print:hidden">
                  Kas & Iuran Siswa
                </span>
                {/* License Status Badge */}
                <button
                  type="button"
                  onClick={onOpenLicenseModal}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border transition print:hidden ${
                    licenseStatus.isValid
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                      : licenseStatus.status === "MISMATCH_IDENTITY"
                      ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                      : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                  }`}
                  title={licenseStatus.message}
                >
                  {licenseStatus.isValid ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Lisensi Aktif ({licenseStatus.payload?.plan}) •{" "}
                        <code className="font-mono text-[11px]">
                          {licenseStatus.currentSchoolSlug}/
                          {licenseStatus.currentClassSlug}
                        </code>
                      </span>
                    </>
                  ) : licenseStatus.status === "MISMATCH_IDENTITY" ? (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                      <span>
                        Lisensi Tidak Cocok ({licenseStatus.currentSchoolSlug}/
                        {licenseStatus.currentClassSlug})
                      </span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                      <span>Belum Teraktivasi • Klik untuk Aktivasi</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {identity.schoolName}
                </h1>
                <span className="text-slate-400 font-light hidden sm:inline">
                  •
                </span>
                <span className="text-lg sm:text-xl font-semibold text-emerald-700 print:text-slate-900">
                  {identity.className}
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                  TA {identity.academicYear}
                </span>
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md transition print:hidden"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Ubah Identitas & Nominal
                </button>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 print:hidden" />
                  Iuran Default:{" "}
                  <strong className="text-slate-900">
                    {formatRupiah(identity.monthlyFee)}/bulan
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 print:hidden" />
                  Batas Bulan Berjalan (Tunggakan):{" "}
                  <strong className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 print:border-none print:p-0">
                    Agustus s.d. {getMonthLabel(identity.activeCutoffMonth)}
                  </strong>
                </span>
                {identity.treasurerName && (
                  <span className="text-slate-500">
                    Bendahara: <strong>{identity.treasurerName}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Action Toolbar (Hidden in Print Mode) */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {profiles.length > 1 && (
              <select
                aria-label="Pilih Profil Kelas"
                value={activeProfileId}
                onChange={(e) => onSelectProfile(e.target.value)}
                className="text-xs sm:text-sm border border-slate-300 rounded-lg px-2.5 py-2 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.identity.schoolName} — {p.identity.className} (
                    {p.identity.academicYear})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onOpenWhatsAppModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
            >
              <MessageSquareShare className="w-4 h-4" />
              <span>Share ke WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={onPrintReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm transition"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={onOpenDataModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm transition"
            >
              <Database className="w-4 h-4 text-slate-600" />
              <span>Manajemen Data</span>
            </button>

            <button
              type="button"
              onClick={onOpenLicenseModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Lisensi</span>
            </button>
          </div>
        </div>

        {/* Inline Editor Panel for School & Class Identity */}
        {isEditing && (
          <form
            onSubmit={handleSave}
            className="mt-4 pt-4 border-t border-slate-200 bg-slate-50/80 rounded-xl p-4 print:hidden"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800">
                Pengaturan Identitas Sekolah, Kelas & Nominal Iuran
              </h2>
              <span className="text-xs text-slate-500">
                Perubahan Nama Sekolah / Kelas akan memperbarui header, laporan
                WA & ikatan lisensi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Sekolah
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Contoh: SDN 01 Bekasi"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Kelas
                </label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Contoh: Kelas 4A"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2026/2027"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Iuran Bulanan (Rp)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  required
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bulan Berjalan (Batas Tunggakan)
                </label>
                <select
                  value={activeCutoffMonth}
                  onChange={(e) =>
                    setActiveCutoffMonth(e.target.value as MonthKey)
                  }
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {ACADEMIC_MONTHS.map((m) => (
                    <option key={m.key} value={m.key}>
                      s.d. {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Bendahara / Pengurus
                </label>
                <input
                  type="text"
                  value={treasurerName}
                  onChange={(e) => setTreasurerName(e.target.value)}
                  placeholder="Bendahara Kelas"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-3.5 h-3.5" />
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Perubahan
              </button>
            </div>
          </form>
        )}
      </div>
    </header>
  );
}
