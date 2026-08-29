export function barcodeDigits(barcode: string): string {
  return barcode.trim().replace(/\D/g, "");
}

export function barcodeVariants(barcode: string): string[] {
  const trimmed = barcode.trim();
  const digits = barcodeDigits(trimmed);
  const variants = new Set<string>();
  if (trimmed) variants.add(trimmed);
  if (digits) variants.add(digits);
  if (digits.length === 12) variants.add(`0${digits}`);
  if (digits.length === 13 && digits.startsWith("0")) variants.add(digits.slice(1));
  return [...variants];
}

export function barcodesMatch(a: string, b: string): boolean {
  const left = barcodeDigits(a);
  const right = barcodeDigits(b);
  if (!left || !right) return a.trim() === b.trim();
  if (left === right) return true;
  if (left.length === 12 && right === `0${left}`) return true;
  if (right.length === 12 && left === `0${right}`) return true;
  return false;
}
