import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMOG Kas Kelas — Aplikasi Pencatatan Iuran & Rekap Bulanan Siswa",
  description:
    "Aplikasi web modern pencatatan kas & iuran kelas siswa dengan Matriks Rekap Bulanan, Log Transaksi otomatis, Share WhatsApp, dan Lisensi Ed25519.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
