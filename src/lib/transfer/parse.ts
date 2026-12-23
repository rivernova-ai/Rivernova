// Browser-only file parsing. Nothing here makes a network request.
import * as XLSX from 'xlsx';
import { matchField } from './schema';
import { matchPlannerField } from './planner';

export interface ParsedFile {
  headers: string[];
  rows: string[][];
  /** 1-based line of the header row in the original file (after any banner rows). */
  headerLine: number;
}

/** RFC 4180-style CSV: quoted fields, escaped quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); out.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); out.push(row); }
  return out.filter(r => r.some(cell => cell.trim() !== ''));
}

/** First row (within the first 15) where at least 3 cells look like known SIS or Planner column names. */
function findHeaderRow(rows: string[][]): number {
  const limit = Math.min(rows.length, 15);
  for (let i = 0; i < limit; i++) {
    const hits = rows[i].filter(cell => matchField(cell) || matchPlannerField(cell)).length;
    if (hits >= 3) return i;
  }
  return 0; // fall back to the first row; the column mapper lets the counselor fix it
}

function toParsed(all: string[][]): ParsedFile {
  if (!all.length) return { headers: [], rows: [], headerLine: 1 };
  const h = findHeaderRow(all);
  const headers = all[h].map(c => c.trim());
  const rows = all.slice(h + 1).map(r => headers.map((_, i) => (r[i] ?? '').toString()));
  return { headers, rows, headerLine: h + 1 };
}

export function parseCsvText(text: string): ParsedFile {
  return toParsed(parseCsv(text));
}

export async function parseFile(file: File): Promise<ParsedFile> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return parseCsvText(await file.text());
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const all = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, raw: false, defval: '', blankrows: false });
    return toParsed(all.map(r => r.map(c => String(c ?? ''))));
  }
  throw new Error('Use a .csv or .xlsx file.');
}
