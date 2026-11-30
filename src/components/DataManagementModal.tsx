"use client";

import React, { useRef, useState } from "react";
import { ClassProfile, StorageSchemaV1, Student } from "@/types/kas";
import {
  CheckCircle2,
  CopyPlus,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface DataManagementModalProps {
  isOpen: boolean;
  initialTab?: "DATA_BACKUP" | "DUPLICATE_CLASS" | "STUDENTS";
  activeProfile: ClassProfile;
  schema: StorageSchemaV1;
  onResetToSeed: () => void;
  onDuplicateProfile: (options: {
    newSchoolName: string;
    newClassName: string;
    newAcademicYear: string;
    includeTransactions: boolean;
  }) => void;
  onImportJson: (jsonText: string) => { success: boolean; error?: string };
  onAddStudent: (fullName: string, nickname: string) => void;
  onRemoveStudent: (studentId: string) => void;
  onClose: () => void;
}

export default function DataManagementModal({
  isOpen,
  initialTab = "DATA_BACKUP",
  activeProfile,
  schema,
  onResetToSeed,
  onDuplicateProfile,
  onImportJson,
  onAddStudent,
  onRemoveStudent,
  onClose,
}: DataManagementModalProps) {
  const [tab, setTab] = useState<
    "DATA_BACKUP" | "DUPLICATE_CLASS" | "STUDENTS"
  >(initialTab);

  // State Duplikasi Kelas
  const [newSchoolName, setNewSchoolName] = useState(
    activeProfile.identity.schoolName
  );
  const [newClassName, setNewClassName] = useState(
    `${activeProfile.identity.className} (Periode Baru)`
  );
  const [newAcademicYear, setNewAcademicYear] = useState("2027/2028");
  const [includeTransactions, setIncludeTransactions] = useState(false);

  // State Tambah Siswa
  const [studentFullName, setStudentFullName] = useState("");
  const [studentNickname, setStudentNickname] = useState("");

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleExportJson = () => {
    const jsonString = JSON.stringify(schema, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeClass = activeProfile.identity.className
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `backup-kas-${safeClass}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setMessage({
      type: "success",
      text: "File backup JSON berhasil diunduh ke perangkat Anda.",
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportJson(text);
    if (res.success) {
      setMessage({
        type: "success",
        text: "Data backup JSON berhasil divalidasi dan dipulihkan!",
      });
    } else {
      setMessage({
        type: "error",
        text: res.error || "Gagal mengimpor file JSON.",
      });
    }
    e.target.value = "";
  };

  const handleDuplicateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onDuplicateProfile({
      newSchoolName,
      newClassName,
      newAcademicYear,
      includeTransactions,
    });
    setMessage({
      type: "success",
      text: `Profil kelas baru "${newClassName} (${newAcademicYear})" berhasil dibuat & diaktifkan!`,
    });
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentFullName.trim()) return;
    const nick =
      studentNickname.trim() || studentFullName.trim().split(" ")[0];
    onAddStudent(studentFullName.trim(), nick);
    setStudentFullName("");
    setStudentNickname("");
    setMessage({
      type: "success",
      text: `Siswa "${studentFullName.trim()}" berhasil ditambahkan ke matriks.`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Manajemen Data, Profil Kelas & Siswa
            </h3>
            <p className="text-xs text-slate-500">
              Penyimpanan Lokal Berversi (Schema v1) • Auto-Save & Validasi
              Anti-Corrupt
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

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/50 px-5 text-xs sm:text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab("DATA_BACKUP");
              setMessage(null);
            }}
            className={`px-4 py-2.5 border-b-2 transition ${
              tab === "DATA_BACKUP"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Backup, Restore & Reset Contoh
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("DUPLICATE_CLASS");
              setMessage(null);
            }}
            className={`px-4 py-2.5 border-b-2 transition ${
              tab === "DUPLICATE_CLASS"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Duplikasi Kelas / Periode
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("STUDENTS");
              setMessage(null);
            }}
            className={`px-4 py-2.5 border-b-2 transition ${
              tab === "STUDENTS"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Daftar Siswa ({activeProfile.students.filter((s) => s.active).length}
            )
          </button>
        </div>

        <div className="p-5 space-y-4">
          {message && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                message.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message.text}</span>
            </div>
          )}

          {tab === "DATA_BACKUP" && (
            <div className="space-y-4">
              {/* Backup & Restore JSON */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  1. Backup & Restore File JSON
                </h4>
                <p className="text-xs text-slate-600">
                  Unduh seluruh data profil kelas, daftar siswa, dan log
                  transaksi ke file <code>.json</code> sebagai cadangan lokal,
                  atau pulihkan dari file cadangan kapan saja.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Ekspor Backup (.json)</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 transition"
                  >
                    <Upload className="w-4 h-4 text-slate-600" />
                    <span>Impor / Restore File (.json)</span>
                  </button>
                </div>
              </div>

              {/* Reset ke Data Contoh */}
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-3">
                <h4 className="text-sm font-bold text-amber-950">
                  2. Reset ke Data Contoh Awal (Seed Data Gambar Contoh)
                </h4>
                <p className="text-xs text-amber-900/80">
                  Mengembalikan data ke dataset contoh awal: 25 siswa (Albiansyah
                  s.d. Rania), iuran Rp 20.000/bulan, periode Agustus–Juni, dan
                  29 transaksi kas masuk dengan total Rp 2.900.000.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetToSeed();
                    setMessage({
                      type: "success",
                      text: "Data berhasil dikembalikan ke dataset contoh awal (25 siswa & 29 transaksi)!",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset ke Data Contoh</span>
                </button>
              </div>
            </div>
          )}

          {tab === "DUPLICATE_CLASS" && (
            <form onSubmit={handleDuplicateSubmit} className="space-y-4">
              <p className="text-xs text-slate-600">
                Gunakan fitur ini untuk menduplikasi daftar siswa ke kelas atau
                tahun ajaran baru tanpa harus mengetik ulang daftar nama siswa.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={newSchoolName}
                    onChange={(e) => setNewSchoolName(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Kelas Baru
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="Contoh: Kelas 5A"
                    className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tahun Ajaran Baru
                  </label>
                  <input
                    type="text"
                    required
                    value={newAcademicYear}
                    onChange={(e) => setNewAcademicYear(e.target.value)}
                    placeholder="2027/2028"
                    className="w-full text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTransactions}
                  onChange={(e) => setIncludeTransactions(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  Ikut salin seluruh riwayat transaksi dari kelas saat ini
                  (kosongkan jika ingin mulai buku kas baru dari 0)
                </span>
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
              >
                <CopyPlus className="w-4 h-4" />
                <span>Buat Duplikat Profil Kelas</span>
              </button>
            </form>
          )}

          {tab === "STUDENTS" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddStudentSubmit}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  required
                  value={studentFullName}
                  onChange={(e) => setStudentFullName(e.target.value)}
                  placeholder="Nama Lengkap Siswa Baru..."
                  className="flex-1 text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <input
                  type="text"
                  value={studentNickname}
                  onChange={(e) => setStudentNickname(e.target.value)}
                  placeholder="Nama Panggilan (Opsional)"
                  className="sm:w-48 text-sm px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </form>

              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200">
                {activeProfile.students
                  .filter((s) => s.active)
                  .map((stu: Student) => (
                    <div
                      key={stu.id}
                      className="px-3.5 py-2 flex items-center justify-between text-xs sm:text-sm hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                          {stu.no}
                        </span>
                        <div>
                          <span className="font-semibold text-slate-900">
                            {stu.fullName}
                          </span>
                          <span className="ml-2 text-xs text-slate-500">
                            ({stu.nickname})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveStudent(stu.id)}
                        title="Hapus siswa"
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
