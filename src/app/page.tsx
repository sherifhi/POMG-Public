"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClassProfile,
  KasTransaction,
  LicenseVerificationResult,
  MonthKey,
  SchoolClassIdentity,
  StorageSchemaV1,
  Student,
  TransactionStatus,
} from "@/types/kas";
import { createSeedStorageSchema } from "@/lib/storage/seed";
import {
  duplicateClassProfile,
  loadStorageData,
  parseImportedJsonBackup,
  resetToSeedData,
  saveStorageData,
} from "@/lib/storage/storage";
import {
  applyQuickCellToggle,
  calculateMatrixSummary,
  duplicateTransactionEntry,
  reindexTransactions,
} from "@/lib/finance/calculator";
import {
  getStoredLicenseToken,
  verifyLicenseOffline,
} from "@/lib/license/verifier";
import { getSchoolClassSlugs } from "@/lib/license/slug";
import HeaderIdentity from "@/components/HeaderIdentity";
import SummaryCards from "@/components/SummaryCards";
import MonthlyMatrixTable from "@/components/MonthlyMatrixTable";
import TransactionLogTable from "@/components/TransactionLogTable";
import TransactionModal from "@/components/TransactionModal";
import WhatsAppShareModal from "@/components/WhatsAppShareModal";
import LicenseActivationModal from "@/components/LicenseActivationModal";
import DataManagementModal from "@/components/DataManagementModal";
import {
  Columns2,
  Grid,
  ListOrdered,
  Plus,
  RotateCcw,
} from "lucide-react";

type ViewTab = "MATRIX" | "TRANSACTIONS" | "BOTH";

export default function KasKelasPage() {
  const [schema, setSchema] = useState<StorageSchemaV1>(() =>
    createSeedStorageSchema()
  );
  const [hydrated, setHydrated] = useState(false);
  const [viewTab, setViewTab] = useState<ViewTab>("BOTH");

  // Modal States
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<KasTransaction | null>(null);
  const [preselectedStudent, setPreselectedStudent] =
    useState<Student | null>(null);
  const [preselectedMonth, setPreselectedMonth] = useState<MonthKey | null>(
    null
  );

  const [isWaModalOpen, setIsWaModalOpen] = useState(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [dataModalInitialTab, setDataModalInitialTab] = useState<
    "DATA_BACKUP" | "DUPLICATE_CLASS" | "STUDENTS"
  >("DATA_BACKUP");

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Load from localStorage on client mount
  useEffect(() => {
    const { schema: loaded, wasCorrupted } = loadStorageData();
    setSchema(loaded);
    setHydrated(true);
    if (wasCorrupted) {
      showToast(
        "Data localStorage terdeteksi tidak valid dan telah dipulihkan ke data contoh."
      );
    }
  }, [showToast]);

  // Auto-save whenever schema changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveStorageData(schema);
  }, [schema, hydrated]);

  const activeProfile: ClassProfile = useMemo(() => {
    return (
      schema.profiles.find((p) => p.id === schema.activeProfileId) ||
      schema.profiles[0]
    );
  }, [schema]);

  // Pure financial calculation: Matrix Summary synchronized from Students & Transactions
  const matrixSummary = useMemo(() => {
    return calculateMatrixSummary(
      activeProfile.students,
      activeProfile.transactions,
      activeProfile.identity
    );
  }, [
    activeProfile.students,
    activeProfile.transactions,
    activeProfile.identity,
  ]);

  // Live Ed25519 License Status bound to current School Name + Class Name
  const [licenseStatus, setLicenseStatus] =
    useState<LicenseVerificationResult>(() => {
      const { schoolSlug, classSlug } = getSchoolClassSlugs(
        activeProfile.identity.schoolName,
        activeProfile.identity.className
      );
      return {
        status: "UNACTIVATED",
        isValid: false,
        payload: null,
        currentSchoolSlug: schoolSlug,
        currentClassSlug: classSlug,
        message: "Memeriksa status lisensi...",
      };
    });

  const refreshLicenseVerification = useCallback(async () => {
    const token = getStoredLicenseToken(
      activeProfile.identity.schoolName,
      activeProfile.identity.className
    );
    const result = await verifyLicenseOffline(
      token,
      activeProfile.identity.schoolName,
      activeProfile.identity.className
    );
    setLicenseStatus(result);
  }, [activeProfile.identity.schoolName, activeProfile.identity.className]);

  useEffect(() => {
    if (!hydrated) return;
    refreshLicenseVerification();
  }, [hydrated, refreshLicenseVerification]);

  // Helper to update the active profile immutably
  const updateActiveProfile = useCallback(
    (updater: (profile: ClassProfile) => ClassProfile) => {
      setSchema((prev) => {
        const nextProfiles = prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? updater(p) : p
        );
        return {
          ...prev,
          profiles: nextProfiles,
          lastSavedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  // Handlers
  const handleUpdateIdentity = (nextIdentity: SchoolClassIdentity) => {
    updateActiveProfile((p) => ({
      ...p,
      name: `${nextIdentity.schoolName} - ${nextIdentity.className} (${nextIdentity.academicYear})`,
      identity: nextIdentity,
      updatedAt: new Date().toISOString(),
    }));
    showToast(
      `Identitas diperbarui: ${nextIdentity.schoolName} • ${nextIdentity.className}`
    );
  };

  const handleQuickToggleCell = (student: Student, monthKey: MonthKey) => {
    updateActiveProfile((p) => {
      const { updatedTransactions, actionTaken } = applyQuickCellToggle(
        p.transactions,
        student,
        monthKey,
        p.identity.monthlyFee
      );
      showToast(
        actionTaken === "ADDED_PAYMENT"
          ? `Pembayaran ${student.fullName} (${monthKey}) berhasil dicatat.`
          : `Pembayaran ${student.fullName} (${monthKey}) dibatalkan.`
      );
      return {
        ...p,
        transactions: updatedTransactions,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleSaveTransaction = (txData: {
    id?: string;
    date: string;
    studentId: string;
    displayName: string;
    monthsCovered: MonthKey[];
    amountPerMonth: number;
    totalAmount: number;
    status: TransactionStatus;
  }) => {
    updateActiveProfile((p) => {
      let nextList: KasTransaction[];
      if (txData.id) {
        nextList = p.transactions.map((tx) =>
          tx.id === txData.id
            ? {
                ...tx,
                date: txData.date,
                studentId: txData.studentId,
                displayName: txData.displayName,
                monthsCovered: txData.monthsCovered,
                amountPerMonth: txData.amountPerMonth,
                totalAmount: txData.totalAmount,
                status: txData.status,
              }
            : tx
        );
      } else {
        const newTx: KasTransaction = {
          id: `tx-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .substring(2, 6)}`,
          no: p.transactions.length + 1,
          date: txData.date,
          studentId: txData.studentId,
          displayName: txData.displayName,
          monthsCovered: txData.monthsCovered,
          amountPerMonth: txData.amountPerMonth,
          totalAmount: txData.totalAmount,
          status: txData.status,
          createdAt: new Date().toISOString(),
        };
        nextList = [...p.transactions, newTx];
      }

      return {
        ...p,
        transactions: reindexTransactions(nextList),
        updatedAt: new Date().toISOString(),
      };
    });
    showToast(
      txData.id
        ? "Transaksi berhasil diperbarui & matriks disinkronkan."
        : "Transaksi baru berhasil ditambahkan ke matriks."
    );
  };

  const handleDuplicateTransaction = (tx: KasTransaction) => {
    updateActiveProfile((p) => {
      const dup = duplicateTransactionEntry(tx, p.transactions);
      return {
        ...p,
        transactions: reindexTransactions([...p.transactions, dup]),
        updatedAt: new Date().toISOString(),
      };
    });
    showToast(`Transaksi "${tx.displayName}" berhasil diduplikasi.`);
  };

  const handleToggleTransactionStatus = (tx: KasTransaction) => {
    const nextStatus: TransactionStatus =
      tx.status === "Done" ? "Pending" : "Done";
    updateActiveProfile((p) => ({
      ...p,
      transactions: p.transactions.map((item) =>
        item.id === tx.id ? { ...item, status: nextStatus } : item
      ),
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Status transaksi #${tx.no} diubah menjadi ${nextStatus}.`);
  };

  const handleDeleteTransaction = (tx: KasTransaction) => {
    updateActiveProfile((p) => ({
      ...p,
      transactions: reindexTransactions(
        p.transactions.filter((item) => item.id !== tx.id)
      ),
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Transaksi #${tx.no} (${tx.displayName}) dihapus.`);
  };

  const handleResetToSeed = () => {
    const freshSeed = resetToSeedData();
    setSchema(freshSeed);
    showToast("Data berhasil di-reset ke dataset contoh awal!");
  };

  const handleDuplicateProfile = (options: {
    newSchoolName: string;
    newClassName: string;
    newAcademicYear: string;
    includeTransactions: boolean;
  }) => {
    const newProfile = duplicateClassProfile(activeProfile, options);
    setSchema((prev) => ({
      ...prev,
      activeProfileId: newProfile.id,
      profiles: [...prev.profiles, newProfile],
      lastSavedAt: new Date().toISOString(),
    }));
    showToast(`Profil kelas "${newProfile.name}" berhasil dibuat.`);
  };

  const handleImportJson = (jsonText: string) => {
    const result = parseImportedJsonBackup(jsonText);
    if (result.success && result.schema) {
      setSchema(result.schema);
      saveStorageData(result.schema);
      showToast("Data backup JSON berhasil diimpor!");
    }
    return { success: result.success, error: result.error };
  };

  const handleAddStudent = (fullName: string, nickname: string) => {
    updateActiveProfile((p) => {
      const nextNo =
        p.students.reduce((max, s) => Math.max(max, s.no), 0) + 1;
      const newStudent: Student = {
        id: `stu-${Date.now().toString(36)}`,
        no: nextNo,
        fullName,
        nickname,
        active: true,
      };
      return {
        ...p,
        students: [...p.students, newStudent],
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleRemoveStudent = (studentId: string) => {
    updateActiveProfile((p) => {
      const remaining = p.students
        .filter((s) => s.id !== studentId)
        .map((s, idx) => ({ ...s, no: idx + 1 }));
      return {
        ...p,
        students: remaining,
        transactions: reindexTransactions(
          p.transactions.filter((t) => t.studentId !== studentId)
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    showToast("Siswa dihapus dari daftar kelas.");
  };

  const totalDoneCount = activeProfile.transactions.filter(
    (t) => t.status === "Done"
  ).length;
  const totalPendingCount = activeProfile.transactions.filter(
    (t) => t.status === "Pending"
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header Identity & Action Toolbar */}
      <HeaderIdentity
        identity={activeProfile.identity}
        profiles={schema.profiles}
        activeProfileId={schema.activeProfileId}
        licenseStatus={licenseStatus}
        onUpdateIdentity={handleUpdateIdentity}
        onSelectProfile={(id) =>
          setSchema((prev) => ({ ...prev, activeProfileId: id }))
        }
        onOpenWhatsAppModal={() => setIsWaModalOpen(true)}
        onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
        onOpenDataModal={() => {
          setDataModalInitialTab("DATA_BACKUP");
          setIsDataModalOpen(true);
        }}
        onPrintReport={() => window.print()}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 print:hidden">
          {toast}
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* KPI Summary Cards */}
        <SummaryCards
          matrix={matrixSummary}
          identity={activeProfile.identity}
          totalDoneTransactions={totalDoneCount}
          totalPendingTransactions={totalPendingCount}
        />

        {/* View Mode Switcher & Quick Actions Bar (Hidden on Print) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs print:hidden">
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 text-xs sm:text-sm font-semibold">
            <button
              type="button"
              onClick={() => setViewTab("BOTH")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition ${
                viewTab === "BOTH"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Columns2 className="w-4 h-4 text-emerald-600" />
              <span>Tampilkan Matriks & Log Transaksi</span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab("MATRIX")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition ${
                viewTab === "MATRIX"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Grid className="w-4 h-4 text-emerald-600" />
              <span>1. Matriks Rekap Bulanan</span>
            </button>

            <button
              type="button"
              onClick={() => setViewTab("TRANSACTIONS")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition ${
                viewTab === "TRANSACTIONS"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ListOrdered className="w-4 h-4 text-emerald-600" />
              <span>
                2. Log Transaksi ({activeProfile.transactions.length})
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetToSeed}
              title="Kembalikan ke data contoh (25 siswa & 29 transaksi)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ke Data Contoh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setPreselectedStudent(null);
                setPreselectedMonth(null);
                setIsTxModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>Input Pembayaran Kas</span>
            </button>
          </div>
        </div>

        {/* Tampilan 1: Matriks Rekap Bulanan Siswa */}
        {(viewTab === "MATRIX" || viewTab === "BOTH") && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Tabel 1 — Matriks Rekap Bulanan Siswa (Agustus s.d. Juni)
              </h2>
              <span className="text-xs text-slate-500 print:hidden">
                Total Terkumpul:{" "}
                <strong className="text-slate-900">
                  Rp {matrixSummary.grandTotal.toLocaleString("id-ID")}
                </strong>
              </span>
            </div>

            <MonthlyMatrixTable
              matrix={matrixSummary}
              identity={activeProfile.identity}
              onQuickToggleCell={handleQuickToggleCell}
              onOpenMultiMonthModal={(student, initialMonth) => {
                setEditingTx(null);
                setPreselectedStudent(student);
                setPreselectedMonth(initialMonth);
                setIsTxModalOpen(true);
              }}
              onOpenStudentModal={() => {
                setDataModalInitialTab("STUDENTS");
                setIsDataModalOpen(true);
              }}
            />
          </section>
        )}

        {/* Tampilan 2: Riwayat / Log Transaksi Kas Masuk */}
        {(viewTab === "TRANSACTIONS" || viewTab === "BOTH") && (
          <section className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Tabel 2 — Riwayat / Log Transaksi Kas Masuk
              </h2>
              <span className="text-xs text-slate-500 print:hidden">
                Sinkron otomatis dengan Matriks Rekap Bulanan Siswa
              </span>
            </div>

            <TransactionLogTable
              transactions={activeProfile.transactions}
              onAddTransaction={() => {
                setEditingTx(null);
                setPreselectedStudent(null);
                setPreselectedMonth(null);
                setIsTxModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setPreselectedStudent(null);
                setPreselectedMonth(null);
                setIsTxModalOpen(true);
              }}
              onDuplicateTransaction={handleDuplicateTransaction}
              onToggleStatus={handleToggleTransactionStatus}
              onDeleteTransaction={handleDeleteTransaction}
            />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 mt-8 print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <strong>{activeProfile.identity.schoolName}</strong> •{" "}
            {activeProfile.identity.className} (TA{" "}
            {activeProfile.identity.academicYear})
          </div>
          <div>
            Auto-Save LocalStorage Schema v1 • Verifikasi Lisensi Ed25519 (
            <code>
              {licenseStatus.currentSchoolSlug}/{licenseStatus.currentClassSlug}
            </code>
            )
          </div>
        </div>
      </footer>

      {/* Modals */}
      <TransactionModal
        isOpen={isTxModalOpen}
        editingTransaction={editingTx}
        preselectedStudent={preselectedStudent}
        preselectedMonth={preselectedMonth}
        students={activeProfile.students}
        monthlyFee={activeProfile.identity.monthlyFee}
        matrix={matrixSummary}
        onClose={() => setIsTxModalOpen(false)}
        onSave={handleSaveTransaction}
      />

      <WhatsAppShareModal
        isOpen={isWaModalOpen}
        identity={activeProfile.identity}
        matrix={matrixSummary}
        onClose={() => setIsWaModalOpen(false)}
      />

      <LicenseActivationModal
        isOpen={isLicenseModalOpen}
        identity={activeProfile.identity}
        licenseStatus={licenseStatus}
        onLicenseUpdated={refreshLicenseVerification}
        onClose={() => setIsLicenseModalOpen(false)}
      />

      <DataManagementModal
        isOpen={isDataModalOpen}
        initialTab={dataModalInitialTab}
        activeProfile={activeProfile}
        schema={schema}
        onResetToSeed={handleResetToSeed}
        onDuplicateProfile={handleDuplicateProfile}
        onImportJson={handleImportJson}
        onAddStudent={handleAddStudent}
        onRemoveStudent={handleRemoveStudent}
        onClose={() => setIsDataModalOpen(false)}
      />
    </div>
  );
}
