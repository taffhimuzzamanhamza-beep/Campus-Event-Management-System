export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  // Mitigate CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsv(headers, rows) {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) => headers.map((h) => escapeCsvCell(h.get(row))).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}
