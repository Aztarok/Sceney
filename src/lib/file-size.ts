export function formatMegabytes(bytes: number, fractionDigits = 1) {
  const megabytes = bytes / 1_000_000;
  if (fractionDigits === 1 && megabytes > 0 && megabytes < 0.1) return "<0.1 MB";
  return `${Number(megabytes.toFixed(fractionDigits))} MB`;
}
