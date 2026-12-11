#!/usr/bin/env node
// Sheet CSV -> data/menu.json. Run by CI (hourly) or locally:  node scripts/sync-menu.mjs
// Source: $SHEET_CSV_URL (published Google Sheet) or data/menu.csv (local seed).
import { readFile, writeFile } from 'node:fs/promises';
import { validateMenu } from './validate.mjs';

const SRC = process.env.SHEET_CSV_URL;
const OUT = 'data/menu.json';
const CSV = 'data/menu.csv';

function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const t = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const toPence = (raw) => {
  const cleaned = String(raw).replace(/[£,\s]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};

const split = (raw, sep) =>
  String(raw || '').split(sep).map((s) => s.trim()).filter(Boolean);

const csvText = SRC ? await (await fetch(SRC)).text() : await readFile(CSV, 'utf8');
const [header, ...rows] = parseCSV(csvText);
const col = Object.fromEntries(header.map((h, i) => [h.trim().toLowerCase(), i]));
const need = ['id', 'name', 'price', 'category'];
for (const k of need) if (col[k] === undefined) throw new Error(`CSV is missing "${k}" column`);

const previous = JSON.parse(await readFile(OUT, 'utf8')).categories || [];

const items = rows.map((r) => {
  const get = (k) => (col[k] === undefined ? '' : String(r[col[k]] ?? '').trim());
  const pence = toPence(get('price'));
  if (Number.isNaN(pence)) throw new Error(`Unreadable price "${get('price')}" for ${get('id')}`);
  return {
    id: get('id'),
    name: get('name'),
    description: get('description'),
    price_pence: pence,
    category: get('category'),
    tags: split(get('tags'), '|'),
    allergens: split(get('allergens'), '|'),
    sold_out: /^(true|1|yes|y)$/i.test(get('sold_out')),
    sort: Number(get('sort')) || 0,
  };
});

const categories = [...new Set(items.map((i) => i.category))].map(
  (id) => previous.find((c) => c.id === id) || { id, name: id.charAt(0).toUpperCase() + id.slice(1) }
);

const menu = { updated: new Date().toISOString().slice(0, 10), categories, items };
const errs = validateMenu(menu);
if (errs.length) {
  console.error('Menu source is invalid — nothing written:\n  ' + errs.join('\n  '));
  process.exit(1);
}

await writeFile(OUT, JSON.stringify(menu, null, 2) + '\n');
console.log(`wrote ${OUT}: ${items.length} items, ${categories.length} categories`);
