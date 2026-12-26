// Talks to the pob2 MCP server. It gets its own folder (engine/) as builds folder and no saving tool is ever called,
// so the user's PoB files cannot change.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { SLOTS, dress, itemName, manaPerKill, shades } from './items.mjs';

const ENGINE = path.join(import.meta.dirname, 'engine');
// The settings the build documents use, so both show the same numbers.
const CONFIG = { conditionLowLife: false, conditionEnemyDebilitated: true, windDancerStacks: 3 };
let link;
// The connection whose engine holds exactly the build plus the kept items. Anything else needs a reset first.
let clean;

function connect() {
  const cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf8')).mcpServers?.pob2;
  if (!cfg) throw Error('ไม่เจอ pob2 ในการตั้งค่าของ Claude Code');
  const child = spawn(cfg.command, cfg.args, { env: { ...process.env, ...cfg.env, POB_DIRECTORY: ENGINE }, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
  const waiting = new Map();
  let id = 0;
  const me = { child };
  const drop = () => { if (link === me) link = undefined; for (const w of waiting.values()) w({ error: { message: 'pob2 หยุดทำงาน ลองกดอีกครั้ง' } }); };
  child.on('error', drop).on('exit', drop);
  child.stdin.on('error', () => {});
  readline.createInterface({ input: child.stdout }).on('line', (l) => { try { const m = JSON.parse(l); waiting.get(m.id)?.(m); } catch { /* not a reply */ } });
  const rpc = (method, params) => new Promise((resolve, reject) => {
    const n = ++id, timer = setTimeout(() => { child.kill(); reject(Error('pob2 ไม่ตอบใน 60 วินาที ลองกดอีกครั้ง')); }, 60000);
    waiting.set(n, (m) => { clearTimeout(timer); waiting.delete(n); m.error ? reject(Error(m.error.message)) : resolve(m.result); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n');
  });
  me.ready = rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'web', version: '1' } })
    .then(() => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n'));
  me.call = async (name, args = {}) => {
    await me.ready;
    const r = await rpc('tools/call', { name, arguments: args });
    const text = r.content.map((c) => c.text ?? '').join('\n');
    if (r.isError) throw Error(text);
    return text;
  };
  return me;
}
const call = (name, args) => (link ??= connect()).call(name, args);
export const stop = () => link?.child.kill();

const numbers = (t = '') => Object.fromEntries([...t.matchAll(/^([A-Za-z]+): (-?[\d.]+)/gm)].map((m) => [m[1], +m[2]]));

async function read(build, gear) {
  const setup = await call('get_skill_setup', { main_only: false });
  const parts = async (skill) => {
    const group = [...setup.matchAll(/\*\*Group (\d+)[^*]*\*\*[\s\S]*?Active Skills: ([^\n]*)/g)].find((m) => m[2].startsWith(skill))?.[1];
    if (!group) throw Error(`บิลด์นี้ไม่มีสกิล ${skill} เว็บนี้คำนวณได้เฉพาะบิลด์ที่ใช้ Shadow Assault กับ Blade of Night`);
    const blocks = (await call('lua_get_stats', { breakdown: true, group_index: +group })).split(/\n## /);
    return (title) => numbers(blocks.find((b) => b.startsWith(title)));
  };
  const boss = await parts('Shadow Assault'), clear = (await parts('Blade of Night'))('Blade of Night / Ambushing');
  const own = boss('Shadow Assault'), dash = boss('Shade Dash');
  const d = numbers(await call('lua_get_stats', { category: 'all' }));
  const texts = Object.values(gear), n = shades(build.nodes, texts);
  const stats = {
    boss: own.Speed * (own.AverageDamage + n * dash.AverageBurstDamage), clear: clear.TotalDPS, ehp: d.TotalEHP,
    kill: manaPerKill([...texts, ...build.jewels], d.Mana), mana: d.Mana, bossMana: own.ManaPerSecondCost, clearMana: clear.ManaPerSecondCost,
    crit: own.CritChance, es: d.EnergyShield, evade: d.EvadeChance, phys: d.PhysicalMaximumHitTaken, ele: Math.min(d.FireMaximumHitTaken, d.ColdMaximumHitTaken, d.LightningMaximumHitTaken),
    fire: d.FireResist, cold: d.ColdResist, lightning: d.LightningResist, str: d.Str, dex: d.Dex, int: d.Int, spirit: d.SpiritUnreserved, shades: n,
  };
  const bad = Object.keys(stats).filter((k) => !Number.isFinite(stats[k]));
  if (bad.length) throw Error('PoB ไม่ส่งค่า: ' + bad.join(', '));
  const lines = {};
  for (const [, slot, body] of ('\n' + await call('get_equipped_items')).matchAll(/\n\*\*(.+?)\*\*\n([\s\S]*?)(?=\n\*\*|$)/g))
    lines[slot] = body.split(/\n| \| /).map((l) => l.replace(/^\s*(Implicit: |- )?/, '').replace(/ \[\w+\]$/, '')).filter(Boolean);
  const warnings = [...(await call('validate_build')).matchAll(/⚠ (You .*)/g)].map((m) => m[1]);
  return { stats, lines, warnings };
}

async function reset(kept) {
  clean = undefined;
  await call('lua_load_build', { build_name: 'current.xml' });
  for (const [config_name, value] of Object.entries(CONFIG)) await call('set_config', { config_name, value });
  for (const [slot, k] of Object.entries(kept)) await call('add_item', { item_text: k.text, slot_name: slot });
  clean = link;
}
export const tidy = async (kept) => { if (!link || clean !== link) await reset(kept); };
const texts = (kept) => Object.fromEntries(Object.entries(kept).map(([s, k]) => [s, k.text]));

export async function look(build, kept) {
  await reset(kept);
  return read(build, { ...build.worn, ...texts(kept) });
}

// What feeds Eclipse. PoB has no number for it, so the lines themselves are compared.
const ECLIPSE = /Darkness|Glory|Eclipse|Shade/i;
const missing = (a, b) => { const rest = [...b]; return a.filter((l) => { const i = rest.indexOf(l); if (i >= 0) rest.splice(i, 1); return i < 0; }); };

export async function tryItem(build, kept, now, text, finish) {
  const gear = { ...build.worn, ...texts(kept) }, fits = [], out = [];
  await tidy(kept);
  clean = undefined;
  for (const slot of SLOTS) {
    const item = finish ? dress(text, gear[slot], slot) : { text, added: [] };
    try { await call('add_item', { item_text: item.text, slot_name: slot }); fits.push([slot, item]); } catch (e) {
      if (/failed to parse/.test(e.message)) throw Error('อ่านข้อความไอเทมไม่ได้ ก๊อปทั้งชิ้นจากเกม (ภาษาอังกฤษ) หรือปุ่ม Copy Item ในเว็บเทรด');
      if (!/cannot be equipped/.test(e.message)) throw e;
    }
  }
  if (!fits.length) throw Error('ชิ้นนี้ใส่ช่องที่เว็บรองรับไม่ได้ (รองรับอาวุธ ชุดเกราะ สร้อย แหวน และเข็มขัด)');
  for (const [slot, item] of fits) {
    if (fits.length > 1) { await reset(kept); clean = undefined; await call('add_item', { item_text: item.text, slot_name: slot }); }
    const next = await read(build, { ...gear, [slot]: item.text });
    const a = (now.lines[slot] ?? []).filter((l) => ECLIPSE.test(l)), b = (next.lines[slot] ?? []).filter((l) => ECLIPSE.test(l));
    out.push({ slot, name: itemName(text), old: gear[slot] ? itemName(gear[slot]) : '', text: item.text, added: item.added, stats: next.stats,
      lost: missing(a, b), gained: missing(b, a), warnings: missing(next.warnings, now.warnings) });
  }
  return out;
}
