import { NextRequest, NextResponse } from "next/server";
import { verifyLicenseOffline } from "@/lib/license/verifier";
import { licenseRepository } from "@/lib/license/server-repository";

/**
 * POST /api/license/verify
 * Endpoint opsional untuk re-validasi status pencabutan (revocation) saat perangkat online
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { signedToken, schoolName, className } = body as {
      signedToken?: string;
      schoolName?: string;
      className?: string;
    };

    if (!signedToken || !schoolName || !className) {
      return NextResponse.json(
        {
          success: false,
          revoked: false,
          error: "Parameter signedToken, schoolName, dan className wajib diisi.",
        },
        { status: 400 }
      );
    }

    const verification = await verifyLicenseOffline(
      signedToken,
      schoolName,
      className
    );

    if (!verification.isValid || !verification.payload) {
      return NextResponse.json({
        success: false,
        revoked: false,
        verification,
      });
    }

    // Cek di repository server apakah licenseId telah di-revoke
    const record = await licenseRepository.findById(
      verification.payload.licenseId
    );
    if (record && record.status === "REVOKED") {
      return NextResponse.json({
        success: false,
        revoked: true,
        error: "Lisensi ini telah dicabut (revoked) oleh administrator.",
      });
    }

    return NextResponse.json({
      success: true,
      revoked: false,
      verification,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memeriksa status lisensi.";
    return NextResponse.json(
      {
        success: false,
        revoked: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
