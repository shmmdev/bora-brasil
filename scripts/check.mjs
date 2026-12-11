#!/usr/bin/env node
// Data + content sanity check. Fails the build on broken data, warns on live placeholders.
// Run: node scripts/check.mjs
import { readFile } from 'node:fs/promises';
import { validateMenu, validateHours } from './validate.mjs';

const read = async (p) => JSON.parse(await readFile(p, 'utf8'));

const menu = await read('data/menu.json');
const hours = await read('data/hours.json');
const cfg = await read('data/site.config.json');
const images = await read('data/images.json').catch(() => ({ items: {} }));
const html = await readFile('index.html', 'utf8');
const configText = JSON.stringify(cfg);

const errors = [...validateMenu(menu), ...validateHours(hours)];

if (!cfg.name) errors.push('site.config: name missing');
if (!cfg.address?.postcode) errors.push('site.config: address.postcode missing');

// Every mapped photo must exist and have alt text.
const { existsSync } = await import('node:fs');
for (const [id, pic] of Object.entries(images.items || {})) {
  if (!existsSync(pic.src)) errors.push(`images.${id}: missing file ${pic.src}`);
  if (!pic.alt) errors.push(`images.${id}: missing alt text`);
  if (!menu.items.some((it) => it.id === id)) errors.push(`images.${id}: no matching menu item`);
}

// Visible placeholders must be gone before launch. Warn only, so the site can ship early.
const shown = html.replace(/<script[\s\S]*?<\/script>/g, '');
const PH = /\[[^\]]*[A-Z][^\]]*\]/g;
const inline = [...shown.matchAll(PH)].map((m) => m[0]);
const inData = [...configText.matchAll(PH)].map((m) => m[0]);
const placeholders = [...new Set([...inline, ...inData])];

// Anchors that point nowhere: bare "#" with no JS wiring, or a fragment with no matching id.
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const tags = [...html.matchAll(/<a\b[^>]*>/gi)].map((m) => m[0]);
const deadLinks = tags.filter((t) => {
  const href = /href="([^"]*)"/.exec(t)?.[1] ?? '';
  if (!href.startsWith('#')) return false;
  if (href === '#') return !/data-/.test(t);
  return !ids.has(href.slice(1));
}).length;

console.log(`menu: ${menu.items.length} items / ${menu.categories.length} categories`);
console.log(`hours: ${hours.confirmed ? 'confirmed' : 'UNCONFIRMED — badge and table stay hidden'}`);
console.log(`placeholders in index.html: ${placeholders.length}${placeholders.length ? ' → ' + [...new Set(placeholders)].join(', ') : ''}`);
if (deadLinks) console.log(`anchors pointing at missing sections: ${deadLinks}`);

if (errors.length) {
  console.error('\nFAIL\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('\nOK — data is valid.');
