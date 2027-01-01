export function escapeFormula(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return text
}

export function escapeCsv(value: string | number): string {
  const text = escapeFormula(value)
  return `"${text.replace(/"/g, '""')}"`
}
