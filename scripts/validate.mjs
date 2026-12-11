// Shared data validation. Used by scripts/check.mjs and scripts/sync-menu.mjs.
export const ALLERGENS = [
  'celery', 'cereals_containing_gluten', 'crustaceans', 'eggs', 'fish', 'lupin',
  'milk', 'molluscs', 'mustard', 'nuts', 'peanuts', 'sesame', 'soya', 'sulphites',
];

export const TAGS = ['v', 'vg'];

export function validateMenu(menu) {
  const errs = [];
  if (!menu || !Array.isArray(menu.items)) return ['menu.items must be an array'];
  const cats = new Set((menu.categories || []).map((c) => c.id));
  if (!cats.size) errs.push('menu.categories is empty');

  const seen = new Set();
  menu.items.forEach((it, i) => {
    const at = `items[${i}] (${it.id || '?'})`;
    if (!it.id) errs.push(`${at}: missing id`);
    if (seen.has(it.id)) errs.push(`${at}: duplicate id`);
    seen.add(it.id);
    if (!it.name) errs.push(`${at}: missing name`);
    if (it.price_pence !== null && !Number.isInteger(it.price_pence)) {
      errs.push(`${at}: price_pence must be an integer (pence) or null`);
    }
    if (it.price_pence !== null && it.price_pence < 0) errs.push(`${at}: negative price`);
    if (!cats.has(it.category)) errs.push(`${at}: unknown category "${it.category}"`);
    (it.tags || []).forEach((t) => TAGS.includes(t) || errs.push(`${at}: unsupported tag "${t}"`));
    (it.allergens || []).forEach((a) => ALLERGENS.includes(a) || errs.push(`${at}: unknown allergen "${a}"`));
    if (!Number.isFinite(it.sort ?? 0)) errs.push(`${at}: sort must be a number`);
  });
  return errs;
}

export function validateHours(hours) {
  const errs = [];
  if (!hours || typeof hours !== 'object') return ['hours.json is not an object'];
  if (typeof hours.confirmed !== 'boolean') errs.push('hours.confirmed must be boolean');
  if (!hours.schedule || typeof hours.schedule !== 'object') errs.push('hours.schedule missing');
  const re = /^([01]\d|2[0-3]):[0-5]\d$/;
  for (const [day, spans] of Object.entries(hours.schedule || {})) {
    if (!['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].includes(day)) errs.push(`hours: unknown day "${day}"`);
    if (!Array.isArray(spans)) {
      errs.push(`hours.${day}: must be an array of [open, close]`);
      continue;
    }
    spans.forEach(([o, c], i) => {
      if (!re.test(o || '') || !re.test(c || '')) errs.push(`hours.${day}[${i}]: times must be HH:MM`);
    });
  }
  return errs;
}
