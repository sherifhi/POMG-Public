/**
 * Normalisasi Nama Sekolah & Nama Kelas menjadi slug konsisten
 * Contoh:
 *   "SDN 01 Bekasi" -> "sdn-01-bekasi"
 *   "Kelas 4A"      -> "kelas-4a"
 */
export function normalizeSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getSchoolClassSlugs(schoolName: string, className: string): {
  schoolSlug: string;
  classSlug: string;
  bindingKey: string;
} {
  const schoolSlug = normalizeSlug(schoolName) || "sekolah-default";
  const classSlug = normalizeSlug(className) || "kelas-default";
  return {
    schoolSlug,
    classSlug,
    bindingKey: `${schoolSlug}::${classSlug}`,
  };
}
