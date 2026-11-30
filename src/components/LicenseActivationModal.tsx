"use client";

import React, { useState } from "react";
import {
  LicenseVerificationResult,
  SchoolClassIdentity,
} from "@/types/kas";
import {
  clearStoredLicenseToken,
  getClientPublicKey,
  getOrCreateDeviceId,
  getStoredLicenseToken,
  saveSignedLicenseToken,
} from "@/lib/license/verifier";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  X,
} from "lucide-react";

interface LicenseActivationModalProps {
  isOpen: boolean;
  identity: SchoolClassIdentity;
  licenseStatus: LicenseVerificationResult;
  onLicenseUpdated: () => Promise<void>;
  onClose: () => void;
}

const DEMO_KEYS = [
  { key: "PMOG-2026-KELAS-PRO1", label: "PRO_CLASS (Kunci Demo 1)" },
  { key: "PMOG-2026-KELAS-PRO2", label: "PRO_CLASS (Kunci Demo 2)" },
  { key: "PMOG-2026-SCHOOL-ALL", label: "SCHOOL_UNLIMITED" },
];

export default function LicenseActivationModal({
  isOpen,
  identity,
  licenseStatus,
  onLicenseUpdated,
  onClose,
}: LicenseActivationModalProps) {
  const [activeTab, setActiveTab] = useState<"ONLINE_KEY" | "OFFLINE_TOKEN">(
    "ONLINE_KEY"
  );
  const [licenseKeyInput, setLicenseKeyInput] = useState(
    "PMOG-2026-KELAS-PRO1"
  );
  const [manualTokenInput, setManualTokenInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleOnlineActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const deviceId = getOrCreateDeviceId();
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          licenseKey: licenseKeyInput.trim(),
          schoolName: identity.schoolName,
          className: identity.className,
          deviceId,
        }),
      });

      if (res.status === 404 || res.status === 405) {
        setActiveTab("OFFLINE_TOKEN");
        setFeedback({
          type: "error",
          text: "Mode Static Hosting (GitHub Pages) terdeteksi. Silakan tempel Signed Token Ed25519 pada Tab 2.",
        });
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal mengaktivasi lisensi.",
        });
      } else {
        saveSignedLicenseToken(
          data.signedToken,
          identity.schoolName,
          identity.className
        );
        await onLicenseUpdated();
        setFeedback({
          type: "success",
          text:
            data.message ||
            "Token Ed25519 berhasil ditandatangani server & diverifikasi offline!",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Tidak dapat menghubungi endpoint /api/license/activate.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOfflineTokenSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!manualTokenInput.trim()) return;

    saveSignedLicenseToken(
      manualTokenInput.trim(),
      identity.schoolName,
      identity.className
    );
    await onLicenseUpdated();
    setFeedback({
      type: "success",
      text: "Token disimpan ke localStorage dan diverifikasi menggunakan Ed25519 Public Key.",
    });
  };

  const handleOnlineRevocationCheck = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const storedToken = getStoredLicenseToken(
        identity.schoolName,
        identity.className
      );
      if (!storedToken) {
        setFeedback({
          type: "error",
          text: "Tidak ada token aktif di localStorage untuk diverifikasi.",
        });
        setLoading(false);
        return;
      }

      const res = await fetch("/api/license/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signedToken: storedToken,
          schoolName: identity.schoolName,
          className: identity.className,
        }),
      });
      if (res.status === 404 || res.status === 405) {
        setActiveTab("OFFLINE_TOKEN");
        setFeedback({
          type: "error",
          text: "Mode Static Hosting (GitHub Pages) terdeteksi. Silakan tempel Signed Token Ed25519 pada Tab 2.",
        });
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (data.revoked) {
        clearStoredLicenseToken();
        await onLicenseUpdated();
        setFeedback({
          type: "error",
          text: "Lisensi telah dicabut (REVOKED) di server. Token lokal dihapus.",
        });
      } else if (data.success) {
        setFeedback({
          type: "success",
          text: "Re-validasi Server OK: Lisensi aktif dan tidak dalam daftar pencabutan (revocation).",
        });
      } else {
        setFeedback({
          type: "error",
          text:
            data.verification?.message ||
            data.error ||
            "Token tidak valid untuk identitas aktif.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Perangkat sedang offline. Verifikasi lokal Ed25519 tetap aktif.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveToken = async () => {
    clearStoredLicenseToken();
    await onLicenseUpdated();
    setFeedback({
      type: "success",
      text: "Token lisensi lokal berhasil dihapus dari browser.",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold">
                Lisensi & Verifikasi Kriptografis Ed25519
              </h3>
              <p className="text-xs text-slate-300">
                School + Class Binding • Zero Secret in Client
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Status Card */}
          <div
            className={`p-4 rounded-xl border ${
              licenseStatus.isValid
                ? "bg-emerald-50/80 border-emerald-300 text-emerald-950"
                : licenseStatus.status === "MISMATCH_IDENTITY"
                ? "bg-amber-50 border-amber-300 text-amber-950"
                : "bg-slate-100 border-slate-300 text-slate-800"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {licenseStatus.isValid ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Status Verifikasi:{" "}
                    <span className="font-mono">{licenseStatus.status}</span>
                  </p>
                  <p className="text-xs sm:text-sm font-semibold mt-0.5">
                    {licenseStatus.message}
                  </p>
                </div>
              </div>

              {licenseStatus.payload && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOnlineRevocationCheck}
                    disabled={loading}
                    title="Re-validasi status pencabutan ke server"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                    />
                    <span>Cek Server</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveToken}
                    title="Hapus token lisensi lokal"
                    className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Slug Binding Comparison Table */}
            <div className="mt-3 pt-3 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white/80 rounded-lg p-2.5 border border-black/10">
                <p className="text-[11px] font-semibold text-slate-500">
                  Identitas Kelas Aktif Saat Ini
                </p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {identity.schoolName} — {identity.className}
                </p>
                <p className="font-mono text-[11px] text-emerald-700 mt-0.5">
                  Slug: {licenseStatus.currentSchoolSlug} +{" "}
                  {licenseStatus.currentClassSlug}
                </p>
              </div>

              <div className="bg-white/80 rounded-lg p-2.5 border border-black/10">
                <p className="text-[11px] font-semibold text-slate-500">
                  Identitas di Dalam Signed Token
                </p>
                {licenseStatus.payload ? (
                  <>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {licenseStatus.payload.schoolName} —{" "}
                      {licenseStatus.payload.className} (
                      {licenseStatus.payload.plan})
                    </p>
                    <p className="font-mono text-[11px] text-slate-700 mt-0.5">
                      Slug: {licenseStatus.payload.schoolSlug} +{" "}
                      {licenseStatus.payload.classSlug}
                    </p>
                  </>
                ) : (
                  <p className="text-slate-500 italic mt-1">
                    Belum ada signed token tersimpan
                  </p>
                )}
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex border-b border-slate-200 text-xs sm:text-sm font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("ONLINE_KEY")}
              className={`px-4 py-2 border-b-2 transition ${
                activeTab === "ONLINE_KEY"
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              1. Aktivasi Kunci Lisensi (API Server)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("OFFLINE_TOKEN")}
              className={`px-4 py-2 border-b-2 transition ${
                activeTab === "OFFLINE_TOKEN"
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              2. Tempel Signed Token Ed25519 (Offline / CLI)
            </button>
          </div>

          {activeTab === "ONLINE_KEY" ? (
            <form onSubmit={handleOnlineActivate} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Masukkan Kunci Lisensi untuk &ldquo;{identity.schoolName} -{" "}
                  {identity.className}&rdquo;
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={licenseKeyInput}
                    onChange={(e) =>
                      setLicenseKeyInput(e.target.value.toUpperCase())
                    }
                    placeholder="PMOG-2026-KELAS-PRO1"
                    className="flex-1 text-sm font-mono px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white shadow-sm transition"
                  >
                    {loading ? "Memproses..." : "Aktivasi Lisensi"}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                  Kunci Lisensi Demo Siap Uji (Klik untuk mengisi):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_KEYS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setLicenseKeyInput(item.key)}
                      className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-300 transition"
                    >
                      {item.key} ({item.label})
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleOfflineTokenSave} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Signed Activation Receipt (`base64url(payload).base64url(signature)`)
                </label>
                <textarea
                  rows={3}
                  required
                  value={manualTokenInput}
                  onChange={(e) => setManualTokenInput(e.target.value)}
                  placeholder="eyJsaWNlbnNlSWQiOi... . RrOKyX2wvqsLB7Y..."
                  className="w-full text-xs font-mono p-3 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Terminal className="w-3.5 h-3.5" />
                  Buat token via CLI:{" "}
                  <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                    node scripts/sign-test-license.ts &quot;{identity.schoolName}&quot; &quot;{identity.className}&quot;
                  </code>
                </span>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition"
                >
                  Verifikasi & Simpan Token
                </button>
              </div>
            </form>
          )}

          {/* Public Key Info */}
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="overflow-hidden">
              <p className="font-semibold text-slate-800">
                Ed25519 Public Key Verifier (Client-Side SPKI):
              </p>
              <code className="block truncate font-mono text-[10px] text-slate-500 mt-0.5">
                {getClientPublicKey()}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
