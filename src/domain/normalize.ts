export function normalizeCapturedText(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}
