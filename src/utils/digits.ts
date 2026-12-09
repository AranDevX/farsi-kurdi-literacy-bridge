const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

function convertDigits(value: number | string, digits: readonly string[]): string {
  return String(value).replace(/[0-9]/g, (d) => digits[Number(d)] ?? d);
}

/** Persian/Farsi digits: ۰۱۲۳۴۵۶۷۸۹ */
export function toPersianDigits(value: number | string): string {
  return convertDigits(value, PERSIAN_DIGITS);
}

/** Eastern Arabic-Indic digits used in Sorani Kurdish: ٠١٢٣٤٥٦٧٨٩ */
export function toKurdishDigits(value: number | string): string {
  return convertDigits(value, ARABIC_DIGITS);
}
