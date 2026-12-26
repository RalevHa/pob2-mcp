// Build and item text handling. No I/O, so test.mjs can check it alone.
import zlib from 'node:zlib';

export const SLOTS = ['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Ring 1', 'Ring 2', 'Belt'];
const JEWELLERY = /^(Amulet|Ring|Belt)/;
const unescape = (s) => s.replace(/&(apos|quot|lt|gt|amp);/g, (_, n) => ({ apos: "'", quot: '"', lt: '<', gt: '>', amp: '&' })[n]);

export function decode(code) {
  const text = String(code).trim();
  if (/^https?:/i.test(text)) throw Error('อันนี้เป็นลิงก์ ให้วางโค้ดจาก PoB (Import/Export Build แล้วกด Generate และ Copy)');
  let xml = '';
  try { xml = zlib.inflateSync(Buffer.from(text, 'base64url'), { maxOutputLength: 16 << 20 }).toString('utf8'); } catch { /* reported below */ }
  if (!xml.includes('<PathOfBuilding2')) throw Error('อ่านโค้ด PoB ไม่ได้ ให้ก๊อปโค้ดทั้งหมดจาก PoB 2 อีกครั้ง');
  return xml;
}

export function readBuild(xml) {
  const items = Object.fromEntries([...xml.matchAll(/<Item id="(\d+)"[^>]*>([\s\S]*?)<\/Item>/g)].map((m) => [m[1], unescape(m[2].replace(/<ModRange[^>]*>/g, '')).trim()]));
  const set = xml.match(/<Items [^>]*activeItemSet="(\d+)"/)?.[1];
  const gear = xml.match(new RegExp(`<ItemSet [^>]*\\bid="${set}"[^>]*>([\\s\\S]*?)</ItemSet>`))?.[1] ?? xml;
  const worn = {};
  for (const [tag] of gear.matchAll(/<Slot [^>]*>/g)) {
    const name = tag.match(/ name="([^"]*)"/)?.[1], text = items[tag.match(/ itemId="(\d+)"/)?.[1]];
    if (SLOTS.includes(name) && text) worn[name] = text;
  }
  const specs = [...xml.matchAll(/<Spec [\s\S]*?<\/Spec>/g)].map((m) => m[0]);
  const spec = specs[(xml.match(/<Tree activeSpec="(\d+)"/)?.[1] ?? 1) - 1] ?? '';
  return {
    worn,
    jewels: [...spec.matchAll(/<Socket [^>]*>/g)].map(([t]) => items[t.match(/itemId="(\d+)"/)?.[1]]).filter(Boolean),
    nodes: (spec.match(/ nodes="([\d,]*)"/)?.[1] ?? '').split(','),
    level: +(xml.match(/<Build [^>]*\blevel="(\d+)"/)?.[1] ?? 0),
    ascendancy: xml.match(/<Build [^>]*ascendClassName="([^"]*)"/)?.[1] ?? '',
  };
}

export const itemName = (text) => text.split(/\r?\n/).map((l) => l.trim())[text.split(/\r?\n/).findIndex((l) => /^Rarity:/i.test(l)) + 1] || 'ไอเทม';

// Shadow Assault starts with 3 Shades; Dissimulation, Deceptive Coin and item lines add to that. PoB counts none of them.
export const shades = (nodes, texts) => 3 + ['5207', '19206'].filter((n) => nodes.includes(n)).length
  + texts.flatMap((t) => [...t.matchAll(/\+(\d+) to Shade Limit/g)]).reduce((n, m) => n + +m[1], 0)
  + texts.filter((t) => /Allocates (Dissimulation|Deceptive Coin)/.test(t)).length;

export function manaPerKill(texts, mana) {
  let sum = 0;
  for (const line of texts.flatMap((t) => t.split(/\r?\n/))) {
    const m = line.match(/(?:Gain|Recover) (?:\((\d+)-(\d+)\)|(\d+))(%?) (?:of maximum )?Mana (?:per enemy killed|on Kill)/i);
    if (!m) continue;
    const value = m[3] ? +m[3] : Math.round(+m[1] + (m[2] - m[1]) * (line.match(/\{range:([\d.]+)/)?.[1] ?? 0.5));
    sum += m[4] ? Math.round((value * mana) / 100) : value;
  }
  return sum;
}

// Gives a pasted item the runes, quality, catalyst and anoint of the item it replaces, so both are compared finished.
export function dress(text, worn, slot) {
  let lines = text.trim().split(/\r?\n/).map((l) => l.trimEnd());
  const old = (worn ?? '').split(/\r?\n/), added = [];
  const corrupted = lines.some((l) => /^Corrupted$/.test(l));
  const isRune = (l) => /\(rune\)$/.test(l) || /\{rune\}/.test(l);
  const has = (re) => lines.some((l) => re.test(l));
  const insert = [];

  let runes = old.map((l) => l.match(/^Rune: (.+)/)?.[1]).filter((r) => r && r !== 'None');
  const sockets = (lines.find((l) => /^Sockets:/.test(l))?.match(/\bS\b/g) ?? []).length || (corrupted || JEWELLERY.test(slot) ? 0 : 1);
  if (runes.length && sockets) {
    // Astrid's Creativity only allows one more crafted modifier, so it is the first to go when sockets are short.
    if (runes.length > sockets) runes = runes.toSorted((a, b) => /^Astrid/.test(a) - /^Astrid/.test(b)).slice(0, sockets);
    const cut = lines.filter(isRune).length;
    lines = lines.filter((l) => !isRune(l) && !/^(Rune|Sockets):/.test(l)).map((l) => l.replace(/^Implicits: (\d+)/, (_, n) => `Implicits: ${n - cut}`));
    insert.push('Sockets: ' + Array(sockets).fill('S').join(' '), ...runes.map((r) => 'Rune: ' + r));
    added.push(...runes);
  }
  if (!JEWELLERY.test(slot) && !corrupted) {
    const q = lines.findIndex((l) => /^Quality:/.test(l));
    if (+(lines[q]?.match(/\d+/)?.[0] ?? 0) < 20) { if (q >= 0) lines.splice(q, 1); insert.push('Quality: 20'); added.push('quality 20%'); }
  }
  if (JEWELLERY.test(slot) && !corrupted) {
    const cat = old.filter((l) => /^Catalyst(Quality)?:/.test(l));
    if (cat.length && !has(/^(Quality|Catalyst)/)) { insert.push(...cat); added.push(cat[0].slice(10) + ' Catalyst'); }
    const oil = old.find((l) => /Allocates /.test(l))?.replace(/\{[^}]*\}/g, '');
    if (oil && !has(/Allocates /)) { lines.push(oil + ' (enchant)'); added.push(oil); }
  }
  const level = lines.findIndex((l) => /^Item Level:/i.test(l));
  lines.splice(level < 0 ? lines.findIndex((l) => /^Rarity:/i.test(l)) + 3 : level + 1, 0, ...insert);
  return { text: lines.join('\n'), added };
}
