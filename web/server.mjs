// Local page for trying items on the build. Start with start.cmd. Listens on this computer only.
import { exec } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { decode, readBuild } from './items.mjs';
import { Tail, runs, summary, cap } from './maps.mjs';
import * as pob from './pob.mjs';

const here = import.meta.dirname, at = (...p) => path.join(here, ...p);
const PORT = +(process.env.PORT ?? 4318), HOST = '127.0.0.1:' + PORT;
const PASTED = at('data', 'pasted.xml'), NOTES = process.env.MAP_NOTES ?? at('data', 'maps.json'), CURRENT = at('engine', 'current.xml');
for (const d of ['data', 'engine']) fs.mkdirSync(at(d), { recursive: true });

// POE_LOG if set, else the game's own log in any Steam library or the standalone install.
function gameLog() {
  const file = 'Path of Exile 2/logs/Client.txt';
  let libraries = [];
  try { libraries = [...fs.readFileSync('C:/Program Files (x86)/Steam/steamapps/libraryfolders.vdf', 'utf8').matchAll(/"path"\s+"([^"]+)"/g)].map((m) => m[1].replaceAll('\\\\', '/')); } catch { /* no Steam */ }
  const found = [process.env.POE_LOG, ...libraries.map((l) => `${l}/steamapps/common/${file}`), 'C:/Program Files (x86)/Grinding Gear Games/' + file].find((f) => f && fs.existsSync(f));
  if (!found) throw Error('ไม่เจอ log ของเกม ตั้งค่า POE_LOG เป็นที่อยู่ของ logs/Client.txt แล้วเปิดโปรแกรมใหม่');
  return found;
}
const folder = () => JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf8')).mcpServers?.pob2?.env?.POB_DIRECTORY;
function builds() {
  const dir = folder(), list = [];
  if (dir && fs.existsSync(dir)) for (const f of fs.readdirSync(dir, { recursive: true })) if (/\.xml$/i.test(f)) list.push({ id: 'file:' + f, name: f.replace(/\.xml$/i, ''), file: path.join(dir, f) });
  if (fs.existsSync(PASTED)) list.push({ id: 'pasted', name: 'โค้ดที่วางล่าสุด', file: PASTED });
  return list.map((b) => ({ ...b, at: fs.statSync(b.file).mtimeMs })).sort((a, b) => b.at - a.at);
}

let chosen, build, kept = {}, now, real;
async function open(id) {
  if (id) chosen = id;
  const list = builds(), pick = list.find((b) => b.id === chosen) ?? list[0];
  if (!pick) throw Error('ยังไม่มีบิลด์ วางโค้ด PoB ก่อน');
  if (!now || build.id !== pick.id || build.at !== pick.at) {
    const xml = fs.readFileSync(pick.file, 'utf8');
    now = undefined; kept = {};
    build = { ...readBuild(xml), id: pick.id, at: pick.at, name: pick.name };
    fs.writeFileSync(CURRENT, xml);
    now = real = await pob.look(build, kept);
  }
  return { build: { id: build.id, name: build.name, at: build.at, level: build.level }, builds: list.map(({ id, name, at }) => ({ id, name, at })),
    now: now.stats, real: real.stats, kept: Object.entries(kept).map(([slot, k]) => ({ slot, name: k.name, old: k.old })) };
}
async function keep(change) {
  await open();
  const next = change({ ...kept });
  now = undefined;
  const seen = await pob.look(build, next);
  kept = next; now = seen;
  return open();
}

const tail = new Tail();
let who = {};
function character(log) {
  if (!build?.ascendancy) return '';
  const key = build.ascendancy + build.level;
  // The log names everyone nearby, so deaths are counted for the last one who reached this level with this ascendancy.
  if (who.key !== key) who = { key, name: [...fs.readFileSync(log, 'utf8').matchAll(/: (\S+) \(([^)]+)\) is now level (\d+)/g)].findLast((m) => m[2] === build.ascendancy && +m[3] >= build.level)?.[1] ?? '' };
  return who.name;
}
const notes = () => { try { return JSON.parse(fs.readFileSync(NOTES, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return {}; throw Error('อ่านไฟล์ data/maps.json ไม่ได้ ไฟล์อาจเสีย'); } };
function maps() {
  const log = gameLog(), name = character(log), rows = runs(tail.read(log, name), notes());
  const done = rows.filter((r) => r.ms), groups = Object.groupBy(done, (r) => r.mechanic);
  return { name, rows: rows.slice(-30).reverse(), all: summary(done), count: done.length,
    groups: Object.entries(groups).filter(([k]) => k !== 'Unmarked').map(([k, r]) => ({ name: k, count: r.length, ...summary(r) })) };
}
const xp = (v) => {
  const t = String(v ?? '').replace(/[,\s]/g, '');
  if (!t) return undefined;
  if (!/^\d+$/.test(t) || +t > cap) throw Error('XP ต้องเป็นตัวเลขรวมที่เห็นตอนชี้หลอด XP ในเกม เช่น 3,123,456,789');
  return +t;
};

const api = {
  // A build that cannot be calculated still returns the list, so another one can be picked.
  state: ({ id }) => open(id).catch((e) => ({ error: e.message, chosen, builds: builds().map(({ id, name, at }) => ({ id, name, at })) })),
  code: ({ code }) => { fs.writeFileSync(PASTED, decode(code)); now = undefined; return open('pasted'); },
  try: async ({ text, finish }) => {
    if (!String(text ?? '').trim()) throw Error('วางข้อความไอเทมก่อน');
    await open();
    try { return await pob.tryItem(build, kept, now, String(text).replace(/\r/g, ''), !!finish); }
    // Put the build back after the answer is sent, so the next item does not wait for it.
    finally { setImmediate(() => { queue = queue.then(() => pob.tidy(kept)).catch(() => {}); }); }
  },
  keep: ({ slot, name, old, text }) => keep((k) => ({ ...k, [slot]: { name, old: k[slot]?.old ?? old, text } })),
  drop: ({ slot }) => keep((k) => { delete k[slot]; return k; }),
  maps: async () => { if (!build) await open(); return maps(); },
  note: ({ key, mechanic, before, after }) => {
    if (!maps().rows.some((r) => r.key === key)) throw Error('ไม่เจอแมพนี้ใน log แล้ว');
    const all = notes(), row = { before: xp(before), after: xp(after), mechanic: String(mechanic ?? '').trim().slice(0, 40) || undefined };
    all[key] = JSON.parse(JSON.stringify(row));
    fs.writeFileSync(NOTES + '.tmp', JSON.stringify(all, null, 1));
    fs.renameSync(NOTES + '.tmp', NOTES);
    return maps();
  },
};

const files = { '/': ['index.html', 'text/html'], '/fonts.css': ['fonts.css', 'text/css'] };
let queue = Promise.resolve();
const server = http.createServer(async (req, res) => {
  try {
    // Another web page must not be able to reach this server, so only its own address and JSON posts are accepted.
    if (req.headers.host !== HOST || (req.headers.origin && req.headers.origin !== 'http://' + HOST)) throw Error('ใช้ได้เฉพาะในเครื่องนี้');
    if (req.method === 'GET' && Object.hasOwn(files, req.url)) {
      res.setHeader('Content-Type', files[req.url][1] + '; charset=utf-8');
      // fonts.css is optional and not in the repository: without it the page uses the system's fonts.
      return res.end(req.url === '/' || fs.existsSync(at('fonts.css')) ? fs.readFileSync(at(files[req.url][0])) : '');
    }
    const name = req.url.slice(5);
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json' || !req.url.startsWith('/api/') || !Object.hasOwn(api, name)) { res.statusCode = 404; return res.end(); }
    let body = '';
    for await (const chunk of req.setEncoding('utf8')) if ((body += chunk).length > 4e6) throw Error('ข้อความยาวเกินไป');
    // One at a time: there is one PoB engine and it holds one build.
    const work = queue.then(() => api[name](JSON.parse(body)));
    queue = work.catch(() => {});
    const out = JSON.stringify(await work);
    res.setHeader('Content-Type', 'application/json');
    res.end(out);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  }
});
const show = () => { if (!process.argv.includes('--no-open')) exec(`start "" http://${HOST}`); };
server.on('error', (e) => { if (e.code !== 'EADDRINUSE') throw e; console.log('Already running, opening the page.'); show(); });
server.listen(PORT, '127.0.0.1', () => { console.log(`Open http://${HOST}\nClose this window to stop.`); show(); });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { pob.stop(); process.exit(); });
