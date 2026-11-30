import { NextRequest, NextResponse } from "next/server";
import { LicenseTokenPayload } from "@/types/kas";
import { getSchoolClassSlugs } from "@/lib/license/slug";
import { signEd25519TokenServer } from "@/lib/license/crypto";
import { licenseRepository } from "@/lib/license/server-repository";

// Default fallback private key untuk dev lokal jika .env.local belum dimuat.
// File ini HANYA berjalan di Server (Next.js Route Handler) dan tidak pernah di-bundle ke client.
const DEV_FALLBACK_PRIVATE_KEY_PKCS8 =
  "MC4CAQAwBQYDK2VwBCIEIEpo+0zs4KzSzJwmq0Beqw9VkBz7pWPZjfc7FRceo81Q";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { licenseKey, schoolName, className, deviceId } = body as {
      licenseKey?: string;
      schoolName?: string;
      className?: string;
      deviceId?: string;
    };

    if (!licenseKey || !schoolName || !className) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Parameter licenseKey, schoolName, dan className wajib diisi.",
        },
        { status: 400 }
      );
    }

    const { schoolSlug, classSlug } = getSchoolClassSlugs(
      schoolName,
      className
    );

    // Validasi & ikat lisensi ke schoolSlug + classSlug melalui repository server
    const record = await licenseRepository.bindLicense(
      licenseKey,
      schoolSlug,
      classSlug,
      deviceId || "web-client"
    );

    const payload: LicenseTokenPayload = {
      licenseId: record.licenseId,
      schoolSlug,
      classSlug,
      schoolName: schoolName.trim(),
      className: className.trim(),
      plan: record.plan,
      issuedAt: new Date().toISOString(),
      expiresAt: record.expiresAt,
      deviceId: deviceId || "web-client",
    };

    const privateKeyPkcs8 =
      process.env.LICENSE_PRIVATE_KEY ||
      (process.env.NODE_ENV !== "production"
        ? DEV_FALLBACK_PRIVATE_KEY_PKCS8
        : "");

    if (!privateKeyPkcs8) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Konfigurasi server belum lengkap: LICENSE_PRIVATE_KEY belum diset di Environment Variables.",
        },
        { status: 500 }
      );
    }

    const signedToken = await signEd25519TokenServer(payload, privateKeyPkcs8);

    return NextResponse.json({
      success: true,
      signedToken,
      payload,
      message: `Lisensi ${record.plan} berhasil diaktivasi untuk ${schoolName} (${className}).`,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal memproses aktivasi lisensi di server.";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 400 }
    );
  }
}
