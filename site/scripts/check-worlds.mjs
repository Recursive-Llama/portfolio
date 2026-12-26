// Runs before every build. The exhibit may contain only what is described here, at every level, and links only between places it holds.
import fs from 'node:fs';
const DIR = new URL('../src/data/worlds/', import.meta.url);
const num = (v) => typeof v === 'number' && Number.isFinite(v), int = (v) => Number.isInteger(v), str = (v) => typeof v === 'string' && v.length > 0 && v.length < 700;
const list = (f) => (v) => Array.isArray(v) && v.every(f), tuple = (n, f = num) => (v) => Array.isArray(v) && v.length === n && v.every(f), like = (re) => (v) => typeof v === 'string' && re.test(v);
const maybe = (f) => Object.assign((v) => f(v), { maybe: true });
const shape = (s) => (v, at = '') => { // exact fields, each with its own kind of value
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  for (const k of Object.keys(v)) if (!Object.hasOwn(s, k) || !s[k](v[k], `${at}.${k}`)) { bad ??= `${at}.${k}`; return false; }
  for (const k of Object.keys(s)) if (!s[k].maybe && !Object.hasOwn(v, k)) { bad ??= `${at}.${k} is missing`; return false; }
  return true;
};
let bad;
const id8 = like(/^[0-9a-f]{8}$/), day = like(/^\d{4}-\d\d-\d\d$/), moment = like(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/), drawn = like(/^[MLHVCQZ\d\s,.-]+$/i);
const walk = list(shape({ name: str, q: str, steps: list(int) })), told = list(shape({ name: str, q: str, steps: list(shape({ at: int, lens: maybe((v) => int(v) && v >= 0 && v < 4), title: maybe(str), text: maybe(str) })) }));
const entry = { id: id8, x: num, y: num, t: int, k: int, m: int, who: maybe(str), title: maybe(str), text: maybe(str), quote: maybe(str) };
const base = (id) => ({ schema: (v) => v === 1, id: (v) => v === id, snapshot: day, revision: maybe((v) => v === null || int(v)) });
const SHAPES = {
  sandbox: shape({ ...base('sandbox'), start: moment, end: int, kinds: list(str), minds: list(str), clusters: list(tuple(2)), bands: list(shape({ name: str, a: num, b: num })), regions: list(shape({ name: str, x: num, y: num })), places: list(shape({ ...entry, time: tuple(2), minds: tuple(2) })), links: list(tuple(3, int)), trails: walk }),
  atlas: shape({ ...base('atlas'), start: moment, kinds: list(str), minds: list(str), places: list(shape({ ...entry, minds: tuple(2), arch: tuple(2), part: int })), links: list(tuple(3, int)), trails: walk,
    trials: list(shape({ at: int, v: (v) => [0, 1, 2].includes(v), name: str, said: str })), beats: list(shape({ at: int, say: str })), parts: list(shape({ name: str, say: str, x: num, y: num, top: num })) }),
  economy: shape({ ...base('economy'), areas: list(shape({ name: str, x: num, y: num, r: num, top: num, foot: num, coast: list(drawn), shoal: maybe(list(drawn)) })), subject: shape({ x: num, y: num, ways: list(int) }), from: int, routes: list(int), notes: list(shape({ kind: like(/^(question|observation)$/), near: list(int), x: num, y: num, title: str, text: str, bars: maybe(list((b) => Array.isArray(b) && b.length === 2 && str(b[0]) && num(b[1]))) })), unplaced: int, places: list(shape({ id: id8, x: num, y: num, a: int, title: str, inside: list(str) })), links: (v) => Array.isArray(v) && !v.length, trails: told }),
  opportunity: shape({ ...base('opportunity'), outside: str, places: list(shape({ id: like(/^[a-z]{3,10}$/), art: like(/^[a-z]{3,10}$/), box: tuple(4), title: str, text: str, real: list(str) })), links: list(tuple(4)), roles: list(shape({ name: str, note: str, did: list(str), act: list(int), read: list(int) })), trails: told }),
};
const PRIVATE = [/https?:|www\./i, /[\w.+-]+@[\w-]+\.\w/, /[/~](srv|Users|home|etc|opt|var|root|tmp)\//, /[0-9a-f]{8}-[0-9a-f]{4}-/i, /\b\d{1,3}(\.\d{1,3}){3}\b/, /\+\d[\d ()-]{7,}/, /-dec\d\d\b/, /\b(sk|ghp|gho|xox[bp])[-_]\w{8,}/];
const fail = (m) => { console.error('Exhibit data check failed: ' + m); process.exit(1); };
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
if (files.join() !== Object.keys(SHAPES).sort().join()) fail('unexpected files ' + files);
for (const [id, ok] of Object.entries(SHAPES)) {
  const raw = fs.readFileSync(new URL(id + '.json', DIR), 'utf8'), d = JSON.parse(raw); bad = undefined;
  if (!ok(d, id)) fail(`${bad ?? id} is not allowed or not the right kind`);
  const n = d.places.length, extra = id === 'economy' ? d.areas.length + 1 + d.notes.length : 0; // islands, the first question and the notes are places too
  if (new Set(d.places.map((p) => p.id)).size !== n) fail(id + ': duplicate id');
  if (d.places.some((p) => (p.text || p.quote || p.who) && !p.title)) fail(id + ': words without a title');
  const inside = (i) => i >= 0 && i < n;
  for (const [a, b, at] of d.links) { if (!(inside(a) && inside(b))) fail(`${id}: link leaves the exhibit`); if (d.start && at < Math.max(d.places[a].t, d.places[b].t)) fail(`${id}: link is older than its ends`); }
  for (const i of [...(d.trials ?? []), ...(d.beats ?? [])].map((q) => q.at).concat(d.subject?.ways ?? [], d.routes ?? [], (d.notes ?? []).flatMap((q) => q.near), d.from ?? [])) if (!inside(i)) fail(`${id}: something points outside the exhibit`);
  const order = (l, f) => l.every((q, i) => !i || f(l[i - 1]) <= f(q)), kind = (l, i) => i >= 0 && i < l.length;
  if (d.trails.length < (id === 'atlas' ? 4 : 1) || d.trails.some((t) => t.steps.length < 2)) fail(`${id}: a trail is missing or too short`);
  if (d.kinds && d.places.some((p) => !kind(d.kinds, p.k) || !kind(d.minds, p.m))) fail(`${id}: unknown kind or author`);
  if (d.areas && d.places.some((p) => !kind(d.areas, p.a))) fail(`${id}: activity without an area`);
  if (d.start && !order(d.places, (p) => p.t)) fail(`${id}: entries out of time order`);
  if (d.beats && !(order(d.beats, (q) => q.at) && order(d.trials, (q) => q.at))) fail(`${id}: beats or tests out of order`);
  if (d.parts && d.places.some((p) => !d.parts[p.part])) fail(`${id}: entry without a part`);
  for (const t of d.trails) for (const s of t.steps) { const at = typeof s === 'number' ? s : s.at; if (!d.places[at]?.title && !(at >= n && at < n + extra) && !(at === -1 && id === 'economy' && s.title && s.text)) fail(`${id}: trail reaches a closed place`); }
  for (const re of PRIVATE) if (re.test(raw)) fail(`${id}: looks private: ${re}`);
  console.log(`${id}: ${n} places, ${d.links.length} links, snapshot ${d.snapshot}`);
}
