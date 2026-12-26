// Real environments, each walked the same way: stand somewhere, see what leads on, step to it.
// All data is a dated, curated export. Nothing here talks to the private system.
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import { contourDensity } from 'd3-contour';
import SB from '../data/worlds/sandbox.json';
import AT from '../data/worlds/atlas.json';
import OP from '../data/worlds/opportunity.json';
import EC from '../data/worlds/economy.json';

type P2 = [number, number];
type Place = { id: string; x: number; y: number; t: number; k: number; m: number; time?: number[]; minds?: number[]; arch?: number[]; part?: number; who?: string; title?: string; text?: string; quote?: string };
type Bars = [string, number][];
type Step = { at: number; title?: string; text?: string; lens?: number }; // at -1 is the whole map
type Trail = { name: string; q: string; steps: Step[] };
type Way = { to: number; label: string; sub?: string; quiet?: boolean };
type Label = { at: P2; alt?: P2; text: string; cls?: string; r?: number; centre?: boolean; sub?: string[] };
type Card = { when?: string; who?: string; title: string; text: string; quote?: string; list?: string[]; listName?: string; bars?: Bars };
type World = {
  key: string; door: [string, string]; dated: string; unit: string; trailWord: string; foot: string;
  lenses: { name: string; note: string }[]; trails: Trail[]; hello: { title: string; text: string; hint: string };
  draw(g: SVGGElement, api: Api): void; lens(i: number): void; aside?(): Card | undefined; pos(i: number): P2; size(i: number): number;
  card(i: number): Card; ways(i: number): Way[]; labels(cur: number, k: number, real: number): Label[]; mark(cur: number, trail: Trail | null): void;
  told?(i: number): boolean; within?(i: number): number; index?(): number[]; zoomTo?(i: number): number; all: number[]; frame: [number, number, number, number]; ring?: boolean; regions?: Region[]; past?: { n: number; set(k: number): void; say(k: number): string; beats?: { at: number; say: string }[] };
  moves?: boolean; go: string; picks?(): number[]; first(lens: number): Trail; hidden?(i: number): boolean; lensFor?(i: number): number | undefined;
};
type Region = { name: string; ids: number[]; text?: string; lens?: number };
type Rise = { contours(ids: number[]): ((height: number) => { coordinates: P2[][][] }) & { max: number } }; // in the library, missing from its published types
type Api = { go(i: number): void; hover(s: string): void; note(html: string): void; refresh(): void };

const W = 1440, H = 900, NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
function el<K extends string>(tag: K, attrs: Record<string, string | number>, parent?: Element, text?: string) {
  const e = document.createElementNS(NS, tag) as SVGElement;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (tag === 'circle' && /w-dot|glow|e-act/.test(String(attrs.class))) (e as SVGElement).dataset.r = String(attrs.r);
  if (text) e.textContent = text;
  parent?.append(e);
  return e;
}
const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? '' : 's'}`;
const stamper = (start: string) => (min: number) => new Date(Date.parse(start) + min * 6e4).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).replace(',', ' ·');
const a = (s: string) => (/^(work|evidence)$/i.test(s) ? 'Some ' : /^[aeiou]/i.test(s) ? 'An ' : 'A ') + s.toLowerCase();
const smooth = (p: P2[]) => p.reduce((d, [x, y], i) => { if (!i) return `M${x},${y}`; const [u, v] = p[i - 1]; const mx = (u + x) / 2; return `${d}C${mx},${v} ${mx},${y} ${x},${y}`; }, '');

/* ---------- Records of real work: Sandbox and Atlas share one way of reading an entry ---------- */
function record(D: { start: string; kinds: string[]; minds: string[]; places: Place[]; links: number[][] }) {
  const stamp = stamper(D.start), near: number[][] = D.places.map(() => []);
  D.links.forEach(([p, q]) => { near[p].push(q); near[q].push(p); });
  const label = (i: number) => D.places[i].title ?? `${a(D.kinds[D.places[i].k])} by ${D.minds[D.places[i].m]}`;
  return {
    near, stamp, label,
    card: (i: number): Card => {
      const p = D.places[i];
      if (p.title) return { when: `${stamp(p.t)} UTC`, who: p.who, title: p.title, text: p.text!, quote: p.quote };
      return { when: `${stamp(p.t)} UTC`, who: D.minds[p.m], title: a(D.kinds[p.k]), text: `This is a real entry, but its words stay private. You can still see where it sits. ${near[i].length ? `${plural(near[i].length, 'link')} lead${near[i].length === 1 ? 's' : ''} on from here.` : 'Nothing is linked to it yet.'}` };
    },
    ways: (i: number): Way[] => [...near[i]].sort((x, y) => Number(!!D.places[y].title) - Number(!!D.places[x].title) || near[y].length - near[x].length)
      .map((n) => ({ to: n, label: label(n), sub: stamp(D.places[n].t), quiet: !D.places[n].title })),
  };
}

// Ground that rises where links gather, worked out from the points and links that exist at the moment shown
function relief(group: SVGElement, levels: number[], ids: number[], at: (i: number) => P2, weight: (i: number) => number, band: number, height: (top: number) => number) {
  const rise = (contourDensity<number>().x((i) => at(i)[0]).y((i) => at(i)[1]).weight(weight).size([W, H]).bandwidth(band).cellSize(8) as unknown as Rise).contours(ids), top = rise.max, peak = height(top);
  [...group.children].forEach((path, k) => { const v = levels[k] * peak; path.setAttribute('d', !ids.length || v >= top ? '' : rise(v).coordinates.map((poly) => poly.map((ring) => `M${ring.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join('L')}Z`).join('')).join('')); });
}
const arc = ([x1, y1]: P2, [x2, y2]: P2, bow: number) => `M${x1},${y1}Q${(x1 + x2) / 2},${(y1 + y2) / 2 - bow} ${x2},${y2}`;

/* ---------- Sandbox: a landscape ---------- */
function sandbox(): World {
  const D = SB as unknown as typeof SB & { places: Place[] }, rec = record(D);
  const LAND = ['#e9e2cd', '#e2d8bb', '#dacca7', '#d0be92', '#c4ab7b', '#b59466', '#a27d53', '#8c6643', '#755036'];
  const N = D.places.length, names = D.regions; let mode = 0, land: SVGElement, axis: SVGElement, lines: SVGElement, dots: SVGElement[] = [], api: Api, now = N;
  // The land is worked out here from entries and links, so it can be drawn as it stood at any moment. Heights are always measured against today's highest point.
  const LEVELS = [.02, .06, .12, .2, .3, .42, .56, .72, .87], born = (i: number) => i < now, clock = (k = now) => (k >= N ? Infinity : k > 0 ? D.places[k - 1].t : -1), fresh = (l: number[]) => now < N && l[2] > clock(now - 9); let peak = 0;
  const reached = (l: number[]) => born(l[0]) && born(l[1]) && l[2] <= clock();
  function terrain() {
    const deg = new Float32Array(N).fill(1); D.links.forEach((l) => { if (reached(l)) { deg[l[0]]++; deg[l[1]]++; } });
    relief(land, LEVELS, D.places.map((_, i) => i).filter(born), (i) => [D.places[i].x, D.places[i].y], (i) => deg[i], 34, (top) => { if (now >= N || !peak) peak = top; return peak; });
  }
  const nearest = (p: Place) => names.reduce((b, q, k) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(names[b].x - p.x, names[b].y - p.y) ? k : b), 0), part = D.places.map(nearest);
  const pos = (i: number): P2 => { const p = D.places[i]; return (mode === 1 ? p.time : mode === 2 ? p.minds : [p.x, p.y]) as P2; };
  const place = () => dots.forEach((c, i) => { const [x, y] = pos(i); c.style.transform = `translate(${x}px,${y}px)`; });
  return {
    key: 'sandbox', door: ['Sandbox', 'A project that builds itself'], dated: '18–25 December 2026', unit: `${N} entries`, trailWord: 'Follow a trail', go: 'Follow one idea', frame: [60, 110, 1380, 760], ring: true,
    foot: 'Every dot is a real entry, with its real date, author and links. Claude, which manages this portfolio, chose which ones to open, wrote the short summaries and redrew the views. Quoted words are original. The managing agent entered the workers’ reports. Times show when an entry was first written; some were updated later. When you go back in time, the land is redrawn from the entries and links that existed by then; places stay where they are today, and anything since removed isn’t shown. This shows how one project worked. It doesn’t prove that it works better than the alternatives.',
    hello: { title: 'Welcome to the place itself.', text: 'Sandbox is a shared world for people and AI agents. This is the one it was built in: ideas, doubts, decisions and evidence, left by different minds and linked together. High ground is where links gather.', hint: 'Or pick a dot. The bright ones open.' },
    lenses: [{ name: 'Terrain', note: 'High ground is where links between ideas gather. The place names are our reading.' }, { name: 'Time', note: 'When each idea arrived, sorted by what kind of thing it is.' }, { name: 'Minds', note: 'Who wrote what, and how it joins up. Lines are links between entries; press Watch it grow to see them form. Two Claudes with different jobs are separate minds here.' }], moves: true, first: () => D.trails.map((t) => ({ ...t, steps: t.steps.map((at) => ({ at })) }))[0],
    trails: D.trails.map((t) => ({ ...t, steps: t.steps.map((at) => ({ at })) })),
    told: (i) => !!D.places[i].title, index: () => D.places.map((_, i) => i).filter((i) => D.places[i].title), all: D.places.map((_, i) => i), pos, size: (i) => (D.places[i].title ? 5.6 : 3.6) + Math.min(5, Math.sqrt(rec.near[i].length)), card: rec.card, ways: rec.ways,
    draw(g, ap) {
      api = ap; now = N;
      land = el('g', { class: 'w-fade' }, g);
      LAND.forEach((fill) => el('path', { fill, stroke: '#8a744f', 'stroke-opacity': .22, class: 'w-thin' }, land)); terrain();
      axis = el('g', { class: 'w-fade w-axis' }, g);
      D.kinds.forEach((_, i) => el('line', { x1: 172, x2: 1410, y1: 110 + i * 98, y2: 110 + i * 98, class: 'w-thin' }, axis));
      D.bands.slice(1).forEach((b, i) => { const x = (D.bands[i].b + b.a) / 2; el('line', { x1: x, x2: x, y1: 24, y2: 860, 'stroke-dasharray': '3 6', class: 'w-thin' }, axis); });
      lines = el('g', { class: 'w-lines' }, g);
      const layer = el('g', {}, g);
      dots = D.places.map((p, i) => { const c = el('circle', { r: this.size(i), class: `w-dot m${p.m}${p.title ? ' open' : ''}` }, layer); c.addEventListener('click', () => api.go(i)); c.addEventListener('mouseenter', () => api.hover(`${rec.label(i)} · ${rec.stamp(p.t)}`)); c.addEventListener('mouseleave', () => api.hover('')); return c; });
      place();
    },
    lens(i) { mode = i; land.style.opacity = i ? '0' : '1'; axis.style.opacity = i === 1 ? '1' : '0'; place(); },
    labels(cur) {
      const out: Label[] = [];
      if (cur < 0 && now < N) { if (!mode) names.forEach((q, k) => { if (part.filter((p, i) => p === k && born(i)).length > 7) out.push({ at: [q.x, q.y], text: q.name, cls: 'land', centre: true }); }); }
      else if (mode === 0) names.forEach((q) => out.push({ at: [q.x, q.y], text: q.name, cls: 'land', centre: true }));
      if (cur >= 0) { out.unshift({ at: pos(cur), text: rec.card(cur).title, cls: 'here', r: 16 }); rec.near[cur].filter((n) => D.places[n].title).forEach((n) => out.push({ at: pos(n), text: D.places[n].title!, r: 10 })); }
      if (mode === 1) { D.kinds.forEach((text, k) => out.push({ at: [125, 110 + k * 98], text, cls: 'axis', centre: true })); D.bands.forEach((b) => out.push({ at: [(b.a + b.b) / 2, 40], text: b.name, cls: 'axis', centre: true })); }
      if (mode === 2) D.clusters.forEach(([x], k) => out.push({ at: [x, Math.min(...D.places.filter((p) => p.m === k).map((p) => p.minds![1])) - 22], text: D.minds[k], cls: 'land', centre: true }));
      if (cur < 0 && mode === 0) D.places.forEach((p, n) => { if (p.title && born(n)) out.push({ at: pos(n), text: p.title, cls: 'faint', r: 9 }); });
      return out;
    },
    mark(cur, trail) {
      const on = new Set(trail?.steps.map((s) => s.at) ?? []); lines.replaceChildren();
      for (const l of D.links) { const [p, q] = l, lit = p === cur || q === cur; if ((mode === 1 && !lit) || !reached(l)) continue; const a = pos(p), b = pos(q); el('path', { d: arc(a, b, mode ? Math.min(60, Math.abs(b[0] - a[0]) * .12) : 0), class: lit ? 'lit' : fresh(l) ? 'new' : mode === 2 ? `soft s${D.places[Math.max(p, q)].m}` : '' }, lines); }
      if (trail) el('path', { d: smooth(trail.steps.map((s) => pos(s.at))), class: 'trail' }, lines);
      const nb = new Set(cur >= 0 ? rec.near[cur] : []);
      dots.forEach((c, i) => { c.classList.toggle('near', nb.has(i) || on.has(i) || i === cur); c.classList.toggle('dim', cur >= 0 && !nb.has(i) && !on.has(i) && i !== cur); });
    },
    regions: names.map((q, k) => ({ name: q.name, ids: part.map((p, i) => (p === k ? i : -1)).filter((i) => i >= 0) })),
    past: {
      n: N,
      set(k) { now = k; dots.forEach((c, i) => { c.classList.toggle('unborn', !born(i)); c.classList.toggle('fresh', now < N && born(i) && i >= now - 4); }); terrain(); },
      say: (k) => (k >= N ? `<b>Now</b> · ${N} entries` : k ? `<b>${rec.stamp(D.places[k - 1].t)} UTC</b> · ${k === 1 ? '1 entry' : `${k} entries`}` : '<b>Before the first entry</b>'),
    },
  };
}

/* ---------- Atlas: a night sky, seen four ways ---------- */
function atlas(): World {
  type Trial = { at: number; v: number; name: string; said: string };
  const D = AT as unknown as Omit<typeof AT, 'places' | 'trials'> & { places: Place[]; trials: Trial[] }, rec = record(D), N = D.places.length;
  const GLOW = ['#22183a', '#2b1d49', '#38245e', '#482c73', '#5b3585', '#734294', '#8f55a3'], LEVELS = [.05, .13, .24, .38, .54, .71, .88];
  const X = [200, 330, 480, 620, 760, 1010, 1180, 1290], Y = [235, 465, 695], tried = new Map(D.trials.map((t, k) => [t.at, k])); // tests, left to right in the order they ran
  let mode = 0, now = N, peak = 0, stars: SVGElement[] = [], halos: (SVGElement | null)[] = [], lines: SVGElement, trailG: SVGElement, sky: SVGElement, rows: SVGElement, order: SVGElement, api: Api; const thread = () => order.setAttribute('d', smooth(D.trials.map((t, k) => [t.at, X[k], Y[t.v]]).filter((q) => born(q[0])).map((q) => [q[1], q[2]] as P2)));
  const born = (i: number) => i < now, clock = (k = now) => (k >= N ? Infinity : k > 0 ? D.places[k - 1].t : -1), reached = (l: number[]) => born(l[0]) && born(l[1]) && l[2] <= clock(), fresh = (l: number[]) => now < N && l[2] > clock(now - 5);
  const pos = (i: number): P2 => { const p = D.places[i], k = tried.get(i); return mode === 3 && k !== undefined ? [X[k], Y[D.trials[k].v]] : (mode === 1 ? p.minds : mode === 2 ? p.arch : [p.x, p.y]) as P2; };
  const day = (d: number) => (Date.parse(`2026-12-${d}T00:00:00Z`) - Date.parse(D.start)) / 6e4, DAYS: [string, number, number][] = [['19 to 21 December', -1e4, day(22)], ['22 December', day(22), day(23)], ['23 December', day(23), day(24)], ['24 and 25 December', day(24), 1e6]];
  const trails: Trail[] = D.trails.map((t) => ({ ...t, steps: t.steps.map((at) => ({ at })) })), ids = D.places.map((_, i) => i);
  const nebula = () => { const deg = new Float32Array(N).fill(1); D.links.forEach((l) => { if (reached(l)) { deg[l[0]]++; deg[l[1]]++; } }); relief(sky, LEVELS, ids.filter(born), pos, (i) => deg[i], 38, (top) => { if (now >= N || !peak) peak = top; return peak; }); };
  const place = () => ids.forEach((i) => { const [x, y] = pos(i), at = `translate(${x}px,${y}px)`; stars[i].style.transform = at; if (halos[i]) halos[i]!.style.transform = at; });
  const wrap = (t: string, n = 27) => t.split(' ').reduce<string[]>((o, q) => { const l = o.length - 1; if (l >= 0 && (o[l] + ' ' + q).length <= n) o[l] += ' ' + q; else o.push(q); return o; }, []);
  const VERDICT = ['Promising', 'Mixed', 'Didn’t help, or found faults'], count = (m: number) => D.places.filter((p) => p.m === m).length;
  return {
    key: 'atlas', door: ['Atlas', 'Building a research organisation'], dated: '19–25 December 2026', unit: `${N} entries`, trailWord: 'Follow one story', go: 'Follow one story', frame: [50, 24, 1350, 806], ring: true, moves: true,
    foot: 'Every star is a real entry from the space where Atlas is developed, up to the morning of 25 December, and every line is a recorded link, drawn from the moment it was made. The glow is brightest where links gather. In the first view, earlier entries lie roughly to the left; height means nothing. Which part of Atlas an entry belongs to, and what each test showed, is our reading. Claude ran all but one of these tests and wrote them up; GPT did the other. They were small, and not every test is shown. Among those left out are a three-reader trial of the joined-up version, a later repeat of part of number 7, and one about investing decisions. Answers were checked against Atlas’s records, not original filings.',
    hello: { title: 'Agents come and go. The knowledge has to stay.', text: 'Atlas is meant to become an organisation of AI researchers. This is the workshop where a few agents and I develop it. Watch one week of it: ideas, tests, objections, and a decision to start again.', hint: 'Or pick a star. The bright ones open.' },
    lenses: [{ name: 'How it grew', note: 'One week, left to right. Teal is GPT, coral is the Claude that manages Atlas, pale pink is the Claude that looks after SYS.' }, { name: 'Who thought it', note: 'The same stars, gathered by who wrote them. Lines are links between their entries.' }, { name: 'What it’s made of', note: 'The same stars, gathered by the part of Atlas they are about. The sorting is ours.' }, { name: 'What was tested', note: 'Eight of the week’s tests. Higher looked better to us; the dotted line is the order they ran.' }],
    trails, first: (l) => trails[[0, 2, 3, 1][l]],
    aside: () => [undefined,
      { title: 'Two kinds of attention', text: `GPT, often carrying my words, mostly set direction and asked questions. It wrote ${count(1)} entries here. The Claude that manages Atlas wrote ${count(0)}: mostly evidence, tests and answers. Each kept picking up what the other had left.` },
      { title: 'Six parts, one place', text: 'What Atlas knows sits in the middle. Around it are the map of the economy, the minds that use it, the ways in, and the work of building it. On 24 December a sixth part appears: the next generation, started in clean rooms.' },
      { title: 'Two of eight looked promising', text: 'New agents, and once GPT, tried a working copy. Some were visits, some comparisons, and one a demonstration, so read the height as our judgement, not a score. The numbers follow the order they ran.', ...(matchMedia('(min-width:1024px)').matches ? {} : { listName: 'What each one showed', list: D.trials.map((t, k) => `${k + 1}. ${t.name}. ${t.said}.`) }) }][mode],
    told: (i) => !!D.places[i].title, index: () => ids.filter((i) => D.places[i].title), all: ids, pos, size: (i) => 2.6 + Math.min(6, Math.sqrt(rec.near[i].length) * 1.5) + (D.places[i].title ? 1.6 : 0), hidden: (i) => mode === 3 && !tried.has(i), lensFor: (i) => (mode === 3 && !tried.has(i) ? 0 : undefined), card: rec.card, ways: rec.ways,
    draw(g, ap) {
      api = ap; now = N; mode = 0; sky = el('g', { class: 'w-fade a-sky' }, g); GLOW.forEach((fill) => el('path', { fill }, sky));
      rows = el('g', { class: 'w-fade a-rows' }, g); Y.forEach((y) => el('path', { d: `M60,${y}H1400`, class: 'w-thin' }, rows)); order = el('path', { class: 'w-thin a-order' }, rows);
      lines = el('g', { class: 'w-lines' }, g); trailG = el('g', {}, g); const glow = el('g', {}, g), layer = el('g', {}, g);
      halos = D.places.map((p, i) => (p.title ? el('circle', { r: this.size(i) * 2.6, class: `glow a${p.m}` }, glow) : null));
      stars = D.places.map((p, i) => { const c = el('circle', { r: this.size(i), class: `w-dot a${p.m}${p.title ? ' open' : ''}` }, layer); c.addEventListener('click', () => api.go(i)); c.addEventListener('mouseenter', () => api.hover(`${rec.label(i)} · ${rec.stamp(p.t)}`)); c.addEventListener('mouseleave', () => api.hover('')); return c; });
      place(); nebula(); thread();
    },
    lens(i) { mode = i; peak = 0; sky.style.opacity = i === 3 ? '0' : '1'; rows.style.opacity = i === 3 ? '1' : '0'; const keep = now; now = N; nebula(); now = keep; if (now < N) nebula(); place(); },
    regions: [...DAYS.map(([name, from, to]) => ({ name, lens: 0, ids: ids.filter((i) => D.places[i].t >= from && D.places[i].t < to) })), ...D.parts.map((q, k) => ({ name: q.name, lens: 2, ids: ids.filter((i) => D.places[i].part === k) }))],
    labels(cur, _k, k) {
      const out: Label[] = [], small = k < .4;
      if (cur >= 0) { out.push({ at: pos(cur), text: rec.card(cur).title, cls: 'here', r: 18 }); if (mode !== 3) rec.near[cur].filter((q) => D.places[q].title).forEach((q) => out.push({ at: pos(q), text: D.places[q].title!, r: 12 })); }
      if (mode === 1) ['Claude, managing Atlas', 'GPT', 'Claude, managing SYS'].forEach((text, m) => { const q = D.places.filter((p, i) => p.m === m && born(i)); if (q.length) out.push({ at: [q.reduce((t, p) => t + p.minds![0], 0) / q.length, Math.min(...q.map((p) => p.minds![1])) - 28], text, cls: 'land', centre: true }); });
      if (mode === 2) D.parts.forEach((q, m) => { if (!D.places.some((p, i) => p.part === m && born(i))) return; const plain = small || cur >= 0; out.push({ at: [q.x, q.top - (plain ? 18 : 36) / k], text: q.name, cls: 'land', centre: true, sub: plain ? undefined : [q.say] }); });
      if (mode === 3) { VERDICT.forEach((text, v) => out.push({ at: [70, Y[v] - 34], text, cls: 'axis verdict' })); D.trials.forEach((t, q) => { if (!born(t.at) || t.at === cur) return; out.push(small ? { at: [X[q], Y[t.v] + 60], text: String(q + 1), cls: 'test', centre: true } : { at: [X[q], D.trials[q - 1]?.v === t.v && D.trials[q + 1]?.v === t.v ? Y[t.v] - (26 + (cur < 0 ? 16 * wrap(t.said).length : 0)) / k : Y[t.v] + 40], text: `${q + 1}. ${t.name}`, cls: 'test', centre: true, sub: cur < 0 ? wrap(t.said) : undefined }); }); }
      if (cur < 0 && mode < 2) D.places.forEach((p, q) => { if (p.title && born(q)) out.push({ at: pos(q), text: p.title, cls: 'faint', r: 11 }); });
      return out;
    },
    mark(cur, trail) {
      lines.replaceChildren(); trailG.replaceChildren();
      if (mode !== 3) for (const l of D.links) { const [p, q] = l; if (!reached(l)) continue; const lit = p === cur || q === cur, a = pos(p), b = pos(q); el('path', { d: arc(a, b, mode ? Math.min(70, Math.abs(b[0] - a[0]) * .14) : 0), class: lit ? 'lit' : fresh(l) ? 'new' : '' }, lines); }
      if (trail) el('path', { d: smooth(trail.steps.map((s) => pos(s.at))), class: 'trail' }, trailG);
      const on = new Set(trail?.steps.map((s) => s.at) ?? []), nb = new Set(cur >= 0 ? rec.near[cur] : []);
      const faint = (i: number) => (mode === 3 && !tried.has(i)) || (cur >= 0 && !nb.has(i) && !on.has(i) && i !== cur);
      stars.forEach((c, i) => { c.classList.toggle('dim', faint(i)); c.classList.toggle('gone', mode === 3 && !tried.has(i)); halos[i]?.classList.toggle('gone', mode === 3 && !tried.has(i)); });
    },
    past: {
      n: N, beats: D.beats,
      set(k) { now = k; stars.forEach((c, i) => { c.classList.toggle('unborn', !born(i)); halos[i]?.classList.toggle('unborn', !born(i)); c.classList.toggle('fresh', now < N && born(i) && i >= now - 3); }); nebula(); thread(); },
      say: (k) => (k >= N ? `<b>25 December</b> · ${N} entries` : k ? `<b>${rec.stamp(D.places[k - 1].t)} UTC</b> · ${k === 1 ? '1 entry' : `${k} entries`}` : '<b>Before the first entry</b>'),
    },
  };
}

/* ---------- Opportunity Intelligence: a building with rooms ---------- */
function opportunity(): World {
  type Room = { id: string; art: string; box: number[]; title: string; text: string; real: string[] };
  const D = OP as unknown as { places: Room[]; links: number[][]; roles: { name: string; note: string; did: string[]; act: number[]; read: number[] }[]; trails: Trail[]; outside: string };
  let role = -1, rooms: SVGElement[] = [], walk: SVGElement, tokens: SVGElement;
  const tiny = ['Shelves', 'Asked for', 'Who?', 'Changing', 'The map', 'The study', 'The desk', 'Person', 'The workshop'];
  const short = ['What’s been done', 'What’s asked for', 'Who should we know?', 'What’s changing', 'The shared map', 'The study', 'The desk', 'The person', 'The workshop'];
  const pos = (i: number): P2 => { const [x, y, w, h] = D.places[i].box; return [x + w / 2, y + h / 2]; };
  const doorOf = (p: number, q: number) => D.links.find(([u, v]) => (u === p && v === q) || (u === q && v === p));
  const between = (p: number, q: number): number[] => { const seen = new Set([p]), queue = [[p]]; while (queue.length) { const way = queue.shift()!, end = way[way.length - 1]; if (end === q) return way; for (const [u, v] of D.links) { const n = u === end ? v : v === end ? u : -1; if (n >= 0 && !seen.has(n)) { seen.add(n); queue.push([...way, n]); } } } return [p]; };
  function furniture(g: SVGElement, r: Room) {
    const [x, y, w, h] = r.box, cx = x + w / 2, cy = y + h / 2 + 14, f = el('g', { class: 'art' }, g);
    const L = (d: string, c = '') => el('path', { d, class: c }, f), C = (px: number, py: number, rr: number, c = '') => el('circle', { cx: px, cy: py, r: rr, class: c }, f), R = (px: number, py: number, pw: number, ph: number, c = '') => el('rect', { x: px, y: py, width: pw, height: ph, rx: 2, class: c }, f);
    if (r.art === 'shelf') for (let s = 0; s < 2; s++) { const by = cy + 6 + s * 52; L(`M${cx - 120},${by}H${cx + 120}`); [14, 20, 12, 24, 16, 13, 22, 15, 19, 12, 25, 14].forEach((bw, k, arr) => { const bx = cx - 116 + arr.slice(0, k).reduce((q, v) => q + v + 3, 0) * .98; if (bx + bw < cx + 118) R(bx, by - 26 - ((k * 7 + s * 5) % 14), bw * .8, 26 + ((k * 7 + s * 5) % 14), (k + s * 3) % 5 === 1 ? 'hot' : 'fill'); }); }
    if (r.art === 'board') { R(cx - 92, cy - 48, 184, 108); [[-80, -38], [-22, -30], [36, -40], [-66, 10], [-4, 14], [46, 8]].forEach(([dx, dy], k) => { R(cx + dx, cy + dy, 42, 34, k === 2 ? 'hot' : 'fill'); L(`M${cx + dx + 7},${cy + dy + 12}h28M${cx + dx + 7},${cy + dy + 20}h18`); }); }
    if (r.art === 'compass') { C(cx, cy + 4, 58); C(cx, cy + 4, 48, 'thin'); L(`M${cx - 12},${cy + 16}L${cx + 26},${cy - 30}L${cx + 12},${cy - 8}Z`, 'hot'); L(`M${cx + 12},${cy - 8}L${cx - 26},${cy + 38}L${cx - 12},${cy + 16}Z`, 'fill'); }
    if (r.art === 'sprout') { L(`M${cx - 90},${cy + 48}H${cx + 90}`); [[-58, 26], [0, 74], [54, 44]].forEach(([dx, t], k) => { L(`M${cx + dx},${cy + 48}v${-t}`); L(`M${cx + dx},${cy + 48 - t * .6}q-24,-4 -24,-24q24,0 24,24M${cx + dx},${cy + 48 - t}q22,-2 24,-22q-24,0 -24,22`, k === 1 ? 'hot' : 'fill'); }); }
    if (r.art === 'table') { el('ellipse', { cx, cy: cy + 8, rx: 140, ry: 82 }, f); const pt = [[-92, 2], [-48, -34], [-30, 36], [6, 0], [44, -40], [58, 34], [100, 6]]; L(pt.map(([dx, dy], k) => `${k ? 'L' : 'M'}${cx + dx},${cy + 8 + dy}`).join('') + `M${cx - 48},${cy - 26}L${cx + 6},${cy + 8}L${cx + 58},${cy + 42}`, 'thin'); pt.forEach(([dx, dy], k) => C(cx + dx, cy + 8 + dy, k === 3 ? 10 : 6, k === 3 ? 'hot' : 'fill')); }
    if (r.art === 'lens') { R(cx - 90, cy - 34, 90, 100, 'fill'); L(`M${cx - 76},${cy - 14}h62M${cx - 76},${cy + 2}h50M${cx - 76},${cy + 18}h62M${cx - 76},${cy + 34}h40`); C(cx + 30, cy + 6, 38, 'glass'); L(`M${cx + 57},${cy + 33}l34,34`, 'thick'); C(cx + 30, cy + 6, 9, 'hot'); }
    if (r.art === 'desk') { L(`M${cx - 124},${cy + 46}H${cx + 124}M${cx - 104},${cy + 46}v26M${cx + 104},${cy + 46}v26`); [-104, -34, 36].forEach((dx, k) => { R(cx + dx, cy - 26, 62, 58, k === 0 ? 'hot' : 'fill'); L(`M${cx + dx + 10},${cy - 10}h40M${cx + dx + 10},${cy + 2}h26`); }); }
    if (r.art === 'door') { R(cx - 32, cy - 40, 64, 104, 'fill'); L(`M${cx - 32},${cy - 40}l44,16v104l-44,-16Z`, 'hot'); C(cx + 2, cy + 22, 3.5); }
    if (r.art === 'bench') { L(`M${cx - 250},${cy + 42}H${cx + 250}M${cx - 220},${cy + 42}v18M${cx + 220},${cy + 42}v18`); R(cx - 210, cy - 22, 110, 58, 'fill'); L(`M${cx - 200},${cy + 24}l28,-26l22,16l36,-30`); L(`M${cx - 40},${cy + 36}l52,-52m-10,-10l24,24`, 'thick'); C(cx + 98, cy + 8, 26, 'fill'); C(cx + 98, cy + 8, 9, 'hot'); R(cx + 160, cy - 14, 58, 48); L(`M${cx + 160},${cy + 2}h58M${cx + 180},${cy - 14}v48`, 'thin'); }
  }
  const role0 = (i: number) => (role < 0 ? '' : D.roles[role].act.includes(i) ? 'can change' : D.roles[role].read.includes(i) ? 'can read' : 'stays out');
  return {
    key: 'opportunity', door: ['Opportunity Intelligence', 'Different jobs, one goal'], dated: 'drawn on 25 December 2026', unit: `${D.places.length} rooms`, trailWord: 'Watch it work', go: 'Follow a real lead', frame: [14, 14, 1412, 862],
    foot: 'A drawing of how a real, private system is arranged: a person and several AI agents looking for good opportunities together. It isn’t a screenshot. The dated events are real, from 23 to 25 December 2026, and the trails follow them. Names, messages and identifying details are left out on purpose. The system is days old, so this is how it has begun, not a track record.',
    hello: { title: 'Each agent has one job, and limits.', text: 'Finding a good opportunity takes different kinds of attention: noticing, digging, deciding, and keeping the place in order. So each kind has its own room, and they meet at one shared map.', hint: 'Step into a room to see what has happened there, or see the building as someone who works in it.' },
    lenses: [{ name: 'The building', note: 'Doorways show where work passes from one room to the next.' }, ...D.roles.map((r) => ({ name: r.name, note: r.note }))],
    trails: D.trails, first: () => D.trails[0], all: D.places.map((_, i) => i), pos, size: () => 60,
    aside: () => (role < 0 ? undefined : { title: D.roles[role].name, text: D.roles[role].note, listName: 'What really happened, 25 December', list: D.roles[role].did }),
    card: (i) => ({ title: D.places[i].title, text: D.places[i].text, listName: 'What really happened here', list: D.places[i].real, who: role < 0 ? undefined : `${D.roles[role].name}: ${role0(i)}` }),
    ways: (i) => D.links.filter(([p, q]) => p === i || q === i).map(([p, q]) => { const to = p === i ? q : p; return { to, label: D.places[to].title }; }),
    draw(g, api) {
      el('rect', { x: 24, y: 24, width: 1186, height: 842, class: 'o-wall' }, g);
      el('path', { d: 'M1390,330V24M1390,640V866', class: 'o-out' }, g);
      const layer = el('g', {}, g);
      rooms = D.places.map((r, i) => { const [x, y, w, h] = r.box, q = el('g', { class: 'o-room' }, layer); el('rect', { x, y, width: w, height: h, rx: 3, class: 'floor' }, q); furniture(q, r); q.addEventListener('click', () => api.go(i)); q.addEventListener('mouseenter', () => api.hover(r.title)); q.addEventListener('mouseleave', () => api.hover('')); return q; });
      const ds = el('g', { class: 'o-doors' }, g); D.links.forEach(([p, q, x, y]) => { const [ax, ay, aw, ah] = D.places[p].box, [bx, by, bw, bh] = D.places[q].box; const side = ax + aw <= bx || bx + bw <= ax; if (side) { const l = Math.min(ax + aw, bx + bw), r = Math.max(ax, bx); el('path', { d: `M${l - 2},${y - 17}H${r + 2}V${y + 17}H${l - 2}Z` }, ds); } else { const t = Math.min(ay + ah, by + bh), b = Math.max(ay, by); el('path', { d: `M${x - 17},${t - 2}V${b + 2}H${x + 17}V${t - 2}Z` }, ds); } });
      walk = el('g', { class: 'w-lines' }, g); tokens = el('g', {}, g);
    },
    lens(i) { role = i - 1; },
    labels: (_c, _k, k) => [...D.places.map((r, i) => ({ at: [r.box[0] + r.box[2] / 2, r.box[1] + (k < .4 ? 34 : 26)] as P2, text: k < .4 ? tiny[i] : short[i], cls: 'room', centre: true })), { at: [1315, 645] as P2, text: D.outside, cls: 'out', centre: true }],
    mark(cur, trail) {
      rooms.forEach((q, i) => { const s = role0(i); q.setAttribute('class', `o-room${i === cur ? ' cur' : ''}${s ? ` r-${s.split(' ')[1]}` : ''}`); });
      walk.replaceChildren(); tokens.replaceChildren(); if (!trail) return;
      // Walk room by room, so the line always goes through doorways, never through a wall.
      const path = trail.steps.flatMap((s, i) => i ? between(trail.steps[i - 1].at, s.at).slice(1) : [s.at]);
      const via = path.flatMap((to, i) => { const [px, py] = pos(to), y1 = py + 14; if (!i) return [[px, y1] as P2]; const from = path[i - 1], [ox, oy] = pos(from), d = doorOf(from, to)!, A = D.places[from].box, B = D.places[to].box; const side = A[0] + A[2] <= B[0] || B[0] + B[2] <= A[0]; return (side ? [[ox, d[3]], [px, d[3]], [px, y1]] : [[d[2], oy + 14], [d[2], y1], [px, y1]]) as P2[]; });
      el('path', { d: via.map((p, i) => `${i ? 'L' : 'M'}${p}`).join(''), class: 'trail' }, walk);
      if (cur >= 0) { const [x, y] = pos(cur); el('circle', { cx: x, cy: y + 14, r: 15, class: 'token' }, tokens); }
    },
  };
}

/* ---------- The Economy: islands, the routes between them, and the questions asked so far ---------- */
function economy(): World {
  type Act = { id: string; x: number; y: number; a: number; title: string; inside: string[] };
  type Note = { kind: string; near: number[]; x: number; y: number; title: string; text: string; bars?: Bars };
  const D = EC as unknown as { areas: { name: string; x: number; y: number; r: number; top: number; foot: number; coast: string[] }[]; places: Act[]; subject: { x: number; y: number; ways: number[] }; from: number; routes: number[]; notes: Note[]; unplaced: number; trails: Trail[] };
  const N = D.places.length, S = N + D.areas.length, own = D.areas.map((_, k) => D.places.map((_, i) => i).filter((i) => D.places[i].a === k)), ways = new Set(D.subject.ways), routes = new Set(D.routes), joined = new Set([D.from, ...D.routes, ...D.subject.ways]);
  const isArea = (i: number) => i >= N && i < S, isNote = (i: number) => i > S; let mode = 0, isles: SVGElement[] = [], dots: SVGElement[] = [], ship: SVGElement, pins: SVGElement[] = [], lanes: SVGElement, parts: SVGElement, fog: SVGElement;
  const pos = (i: number): P2 => { const q = isNote(i) ? D.notes[i - S - 1] : i === S ? D.subject : isArea(i) ? D.areas[i - N] : D.places[i]; return [q.x, q.y]; };
  const blank: [string, number, number, string][] = [['Households', 120, 830, 'who buy, work and save'], ['Governments', 118, 60, 'who tax, spend and set rules'], ['Private companies', 850, 905, 'which most businesses are']];
  const ring = (p: Act) => p.inside.map((t, k) => { const th = -Math.PI / 2 + (k / p.inside.length) * 2 * Math.PI; return { t, x: p.x + 17 * Math.cos(th), y: p.y + 17 * Math.sin(th) }; });
  const bend = (a: P2, b: P2) => `M${a}Q${(a[0] + b[0]) / 2 + (b[1] - a[1]) * .16},${(a[1] + b[1]) / 2 - (b[0] - a[0]) * .16} ${b}`;
  const noteAt = (k: number) => S + 1 + k;
  return {
    key: 'economy', door: ['The Economy', 'A world to explore'], dated: 'the map and the research as they stood on 25 December 2026, 20:24 UTC', unit: `${D.areas.length} areas · ${N} activities`, trailWord: 'Take a journey', go: 'Take the journey', frame: [8, -22, 1424, 967], ring: true,
    foot: `The islands and what’s on them come from a working map of what US-listed companies say they do. It’s provisional: most of it was read from companies’ own descriptions, and ${D.unplaced} leftover groups that fit nowhere are left off. Where each island floats, and how big it looks, is our drawing. Lines are routes an AI researcher recorded to investigate, not causes or proven dealings between companies. Research began on 25 December. This shows part of it, as it stood that evening, before anything was settled.`,
    hello: { title: 'The economy, as a place to ask questions.', text: 'This is the world Atlas’s next researchers work in. It starts as a map of what exists. Then come the routes between the parts, and only then the questions.', hint: 'Or land on any island.' },
    lenses: [{ name: '1 · The whole economy', note: `${D.areas.length} areas. Nothing here is a finding yet, only a place to put one.` }, { name: '2 · Areas and activities', note: `${N} kinds of work, each on its own island. Pick a point to see what’s inside.` }, { name: '3 · What connects them', note: 'Bold lines are routes a researcher recorded out of computing. Dashed ones show what the question about AI touches first. Leads, not proven causes.' }, { name: '4 · Questions and research', note: 'Two open questions, one early observation, and the parts nobody has mapped.' }],
    trails: D.trails, first: () => D.trails[0], picks: () => (mode === 3 ? D.notes.map((_, k) => noteAt(k)) : []), all: Array.from({ length: S + 1 + D.notes.length }, (_, i) => i), pos, size: (i) => i >= S ? 13 : isArea(i) ? 0 : 5,
    hidden: (i) => (isNote(i) && mode !== 3) || (i === S && mode < 2) || (i < N && mode === 0), lensFor: (i) => isNote(i) ? (mode === 3 ? undefined : 3) : i === S && mode < 2 ? 2 : i < N && !mode ? 1 : undefined,
    index: () => D.areas.map((_, k) => N + k).sort((p, q) => D.areas[p - N].name.localeCompare(D.areas[q - N].name)), within: (i) => i < N ? N + D.places[i].a : i, zoomTo: (i) => i < N ? (mode > 1 ? 1.5 : 3.1) : isArea(i) ? Math.min(2.6, 270 / D.areas[i - N].r) : 1,
    card(i) {
      if (isNote(i)) { const n = D.notes[i - S - 1]; return { who: n.kind === 'question' ? 'An open question' : 'Observed, not concluded', title: n.title, text: n.text, bars: n.bars }; }
      if (i === S) return { who: 'The first subject', title: 'Artificial intelligence, as an economic activity', text: 'Who builds it, who pays, what it’s used for, what it needs and what it displaces. An AI researcher began on 25 December by following the money into computing. Nothing has been concluded yet.', quote: 'Where it begins and ends is part of the question.' };
      if (isArea(i)) { const k = i - N; return { who: 'An area of the economy', title: D.areas[k].name, text: `${plural(own[k].length, 'activity').replace('activitys', 'activities')} on the map so far.${own[k].some((x) => joined.has(x)) ? ' The first research question reaches this island.' : ''}` }; }
      const p = D.places[i]; return { who: D.areas[p.a].name, title: p.title, text: `${i === D.from ? 'Where the researcher started. ' : routes.has(i) ? 'On one of five routes out from computing. ' : ways.has(i) ? 'One of eight ways into the question about AI. ' : ''}Inside it, the map distinguishes:`, list: p.inside };
    },
    ways(i) {
      const go = (to: number, sub?: string): Way => ({ to, label: isNote(to) ? D.notes[to - S - 1].title : to === S ? 'The question about AI' : D.places[to].title, sub });
      if (isNote(i)) return D.notes[i - S - 1].near.map((to) => go(to, D.areas[D.places[to].a].name)).concat(D.notes.map((_, k) => noteAt(k)).filter((k) => k !== i).map((k) => go(k, D.notes[k - S - 1].kind === 'question' ? 'an open question' : 'an observation')));
      if (i === S) return D.subject.ways.map((to) => go(to, D.areas[D.places[to].a].name));
      if (isArea(i)) return own[i - N].map((to) => go(to, joined.has(to) ? 'on the way to the AI question' : undefined));
      const p = D.places[i]; return [...(i === D.from ? D.routes.map((to) => go(to, 'a route to investigate')) : routes.has(i) ? [go(D.from, 'where this route starts')] : []), ...D.notes.flatMap((n, k) => n.near.includes(i) ? [go(noteAt(k), n.kind === 'question' ? 'an open question' : 'an observation')] : []), ...(ways.has(i) ? [go(S)] : []), { to: N + p.a, label: `All of ${D.areas[p.a].name}` }, ...own[p.a].filter((x) => x !== i).map((to) => go(to))];
    },
    draw(g, api) {
      const grid = el('g', { class: 'e-grid' }, g); for (let x = -720; x <= 2160; x += 120) el('path', { d: `M${x},-450V1350`, class: 'w-thin' }, grid); for (let y = -450; y <= 1350; y += 120) el('path', { d: `M-720,${y}H2160`, class: 'w-thin' }, grid);
      const layer = el('g', {}, g); fog = el('g', { class: 'w-fade e-fog', style: 'opacity:0' }, g); blank.forEach(([, x, y]) => [0, 1, 2].forEach((r) => el('ellipse', { cx: x, cy: y, rx: 92 + r * 24, ry: 38 + r * 12, class: 'w-thin' }, fog)));
      const on = (q: SVGElement, i: number, t: string) => { q.addEventListener('click', () => api.go(i)); q.addEventListener('mouseenter', () => api.hover(t)); q.addEventListener('mouseleave', () => api.hover('')); return q; };
      isles = D.areas.map((r, k) => { const q = el('g', { class: 'e-isle' }, layer); el('path', { d: r.coast[0], class: 'shoal' }, q); el('path', { d: r.coast[1], class: 'coast w-thin' }, q); return on(q, N + k, r.name); });
      lanes = el('g', { class: 'w-lines' }, g); parts = el('g', {}, g); const pts = el('g', {}, g);
      dots = D.places.map((p, i) => on(el('circle', { cx: p.x, cy: p.y, r: 5, class: `w-dot e-act${joined.has(i) ? ' way' : ''}` }, pts), i, `${p.title} · ${D.areas[p.a].name}`));
      const { x, y } = D.subject; ship = on(el('g', { class: 'e-ship', 'data-at': `${x},${y}` }, pts), S, 'The first question: artificial intelligence'); el('circle', { cx: x, cy: y, r: 13 }, ship); el('path', { d: `M${x},${y - 8}l3,5l5,3l-5,3l-3,5l-3,-5l-5,-3l5,-3Z` }, ship);
      pins = D.notes.map((n, k) => { const q = on(el('g', { class: `e-pin ${n.kind === 'question' ? 'ask' : 'seen'}`, 'data-at': `${n.x},${n.y}` }, pts), noteAt(k), n.title); el('circle', { cx: n.x, cy: n.y, r: 15 }, q); if (n.kind === 'question') el('text', { x: n.x, y: n.y + 7, 'text-anchor': 'middle' }, q, '?'); else [6, 9, 15].forEach((h, j) => el('path', { d: `M${n.x - 7 + j * 7},${n.y + 7}v${-h}` }, q)); return q; });
    },
    aside: () => [undefined,
      { title: 'What people do, island by island', text: 'An area is a neighbourhood of the economy. Each point is an activity, such as making chips, running hospitals or lending money. Together they say what exists. They don’t say what is going well, or why.' },
      { title: 'Where one part reaches another', text: 'Start with the building of computing. A researcher recorded five routes out from it: power equipment, electrical supply, construction, banks and specialist lenders. Each is somewhere to look next. None is proven.' },
      { title: 'What is being asked, and what is missing', text: 'Research began on 25 December. Here are its first two questions and one of its observations. It also has working explanations, none of them settled. The pale patches are parts of the economy this map can’t show at all:', list: ['Households, who buy, work and save', 'Governments, who tax, spend and set rules', 'Private companies, which are most businesses', 'Who supplies whom'] }][mode],
    lens(i) { mode = i; fog.style.opacity = i === 3 ? '1' : '0'; },
    labels(cur, k) {
      const out: Label[] = [];
      if (cur >= 0 && cur < N) { const p = D.places[cur]; out.push({ at: pos(cur), text: p.title, cls: 'here', centre: true }); if (mode < 2) ring(p).forEach((q) => out.push({ at: [q.x, q.y], text: q.t, r: 7, cls: 'part' })); }
      if (mode === 3 && (cur < 0 || cur > S)) D.notes.forEach((n, j) => out.push({ at: [n.x, n.y], text: n.title, cls: 'here', r: 19 }));
      if (cur === S || (mode === 2 && cur < 0)) out.push({ at: pos(S), text: 'The first question: AI', cls: 'here', r: 17 });
      if (mode === 2 && (cur < 0 || joined.has(cur))) [D.from, ...D.routes].forEach((i) => { if (i !== cur) out.push({ at: pos(i), text: D.places[i].title, r: 9 }); });
      if (cur === S) D.subject.ways.forEach((i) => out.push({ at: pos(i), text: D.places[i].title, r: 9 }));
      if (mode === 3 && cur < 0) blank.forEach(([t, x, y, s]) => { out.push({ at: [x, y - 10], text: t, cls: 'blank', centre: true }); out.push({ at: [x, y + 17], text: s, cls: 'blank small', centre: true }); });
      if (isArea(cur)) own[cur - N].forEach((i) => out.push({ at: pos(i), text: D.places[i].title, r: 9 }));
      D.areas.forEach((r, i) => { if (cur >= 0 && cur < N && mode < 2 && D.places[cur].a === i) return; if (mode > 1 && cur < 0 && !own[i].some((x) => joined.has(x))) return; out.push({ at: [r.x, r.top], alt: [r.x, r.foot], text: r.name, cls: `isle${cur === N + i ? ' cur' : ''}`, centre: true }); });
      if (k > 1.9 && cur >= 0 && cur < N) own[D.places[cur].a].forEach((i) => { if (i !== cur) out.push({ at: pos(i), text: D.places[i].title, r: 9, cls: 'faint' }); });
      if (mode === 1 && cur < 0) D.places.forEach((p, i) => { if (own[p.a][0] === i) out.push({ at: pos(i), text: p.title, r: 9, cls: 'faint' }); });
      return out;
    },
    mark(cur, trail) {
      lanes.replaceChildren(); parts.replaceChildren(); const at = (i: number) => pos(i);
      if (mode === 2 || cur === S) { D.subject.ways.forEach((i) => el('path', { d: bend(at(S), at(i)), class: `lane${cur === S || cur === i ? ' lit' : ''}` }, lanes)); if (cur !== S) D.routes.forEach((i) => el('path', { d: bend(at(D.from), at(i)), class: `lane route${cur === i || cur === D.from || cur < 0 ? ' lit' : ''}` }, lanes)); }
      const walked = trail && trail.steps.every((s) => s.at >= 0) ? trail.steps.map((s) => s.at) : []; walked.slice(1, walked.indexOf(cur) + 1).forEach((i, k) => el('path', { d: bend(at(walked[k]), at(i)), class: 'lane walked' }, lanes));
      if (mode === 3) D.notes.forEach((n, k) => n.near.forEach((i) => el('path', { d: bend([n.x, n.y], at(i)), class: `lane${cur === noteAt(k) || cur < 0 ? ' lit' : ''}` }, lanes)));
      if (cur >= 0 && cur < N && mode < 2) ring(D.places[cur]).forEach((q) => { el('path', { d: `M${D.places[cur].x},${D.places[cur].y}L${q.x},${q.y}`, class: 'e-spoke w-thin' }, parts); el('circle', { cx: q.x, cy: q.y, r: 2.4, class: 'e-part' }, parts); });
      const home = cur < 0 || cur >= S ? -1 : isArea(cur) ? cur - N : D.places[cur].a, asked = new Set(D.notes.flatMap((n) => n.near));
      const lively = (i: number) => (mode === 2 ? joined.has(i) : mode === 3 ? asked.has(i) : true);
      isles.forEach((q, i) => { q.classList.toggle('cur', i === home); q.classList.toggle('dim', mode > 1 && !own[i].some(lively) && i !== home); });
      dots.forEach((c, i) => { c.classList.toggle('off', mode === 0); c.classList.toggle('dim', mode > 1 && !lively(i) && D.places[i].a !== home); c.classList.toggle('hot', mode > 1 && lively(i)); });
      ship.classList.toggle('off', mode < 2); ship.classList.toggle('dim', mode === 3 && cur !== S); pins.forEach((q) => q.classList.toggle('off', mode !== 3));
    },
  };
}


/* ---------- The walk itself ---------- */
const places: Record<string, () => void> = {}; // every world on the page, by name, for links into them
function mount(id: string, make: (() => World)[]) {
  const root = document.getElementById(id); if (!root) return;
  const shell = root.closest<HTMLElement>('.sb-shell')!;
  const meta = make.map((f) => f()), many = meta.length > 1;
  root.innerHTML = `
    ${many ? `<div class="w-doors" role="tablist" aria-label="Choose an environment">${meta.map((w, i) => `<button type="button" role="tab" id="${id}-tab-${i}" aria-controls="${id}-body" data-world="${i}"><b>${w.door[0]}</b><span>${w.door[1]}</span></button>`).join('')}</div>` : ''}
    <div id="${id}-body" class="w-body"${many ? ' role="tabpanel"' : ''}>
      <div class="w-bar"><div class="w-lenses" role="group" aria-label="Way of seeing"></div><p class="w-note"></p></div>
      <div class="w-past"><button type="button" class="w-play"></button><input type="range" min="0" step="1" aria-label="Go back in time"><p class="w-when"></p></div>
      <div class="w-main">
        <figure class="w-stage" tabindex="0" role="group" aria-roledescription="map"><svg aria-hidden="true"><g class="w-world"></g><g class="w-over"></g></svg>
          <div class="w-zoom"><button type="button" data-z="1.6" aria-label="Zoom in">+</button><button type="button" data-z="0.625" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="See everything">⤢</button></div><p class="w-hover" aria-hidden="true"></p><p class="w-beat" aria-live="polite"></p></figure>
        <div class="w-panel"><div class="w-card" aria-live="polite"></div><div class="w-next"></div></div>
      </div>
      <p class="sb-foot"></p>
    </div>`;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const stage = $<HTMLElement>('.w-stage'), svg = $<SVGSVGElement>('svg'), layer = $<SVGGElement>('.w-world'), over = $<SVGGElement>('.w-over'), card = $<HTMLElement>('.w-card'), next = $<HTMLElement>('.w-next'), hover = $<HTMLElement>('.w-hover'), note = $<HTMLElement>('.w-note'), play = $<HTMLButtonElement>('.w-play'), range = $<HTMLInputElement>('.w-past input'), when = $<HTMLElement>('.w-when'), pane = $<HTMLElement>('.w-panel'), beatBox = $<HTMLElement>('.w-beat');
  let wi = 0, w = meta[0], cur = -1, trail: Trail | null = null, step = 0, lens = 0, past: { cur: number; trail: Trail | null; step: number; area: number; lens: number }[] = [], beat: { at: number; say: string } | null = null, T: ZoomTransform = zoomIdentity, base = zoomIdentity, bw = 0, bh = 0, anim = 0, growing = 0, settle = 0, area = -1, cover = 1, dot = 1; const seen = meta.map(() => new Set<number>());
  let trim = () => {}; const early = () => !!w.past && Number(range.value) < w.past.n;
  const pen = document.createElement('canvas').getContext('2d')!; const wide = new Map<string, number>();
  const width = (t: string, px: number) => { const k = px + t; if (!wide.has(k)) { pen.font = `500 ${px}px "Instrument Sans",sans-serif`; wide.set(k, pen.measureText(t).width); } return wide.get(k)!; };
  const phone = () => bw < 600;

  function overlay() {
    over.replaceChildren(); if (layer.classList.contains('moving')) return; // names wait until the marks have arrived
    if (beat && !w.hidden?.(beat.at)) { const [x, y] = T.apply(w.pos(beat.at)); el('circle', { cx: x, cy: y, r: 16, class: 'w-ring w-pulse' }, over); }
    if (cur >= 0 && w.ring && w.size(cur)) { const [x, y] = T.apply(w.pos(cur)); const r = Math.max(13, w.size(cur) * T.k + 7); el('circle', { cx: x, cy: y, r, class: 'w-ring' }, over); }
    const box: number[][] = []; if (cur >= 0 && w.ring) { const [x, y] = T.apply(w.pos(cur)); box.push([x - 12, y - 12, x + 12, y + 12]); }
    if (trail && w.key !== 'economy') trail.steps.forEach((s, i) => { if (s.at === cur || (w.key === 'opportunity')) return; const [x, y] = T.apply(w.pos(s.at)); el('circle', { cx: x, cy: y, r: 10, class: 'w-stepdot' }, over); el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'w-stepnum' }, over, String(i + 1)); box.push([x - 11, y - 11, x + 11, y + 11]); });
    w.labels(cur, T.k / base.k, T.k).forEach((l) => { if (/here/.test(l.cls ?? '') && (l.r ?? 0) > 14) { const [x, y] = T.apply(l.at); box.push([x - 12, y - 12, x + 12, y + 12]); } });
    const hit = (b: number[]) => b[0] < 4 || b[1] < 2 || b[2] > bw - 4 || b[3] > bh - 4 || box.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    let faint = 0;
    const L = trail && w.key !== 'opportunity' && w.key !== 'economy' ? [...w.labels(cur, T.k / base.k, T.k).slice(0, 1), ...trail.steps.filter((s, i) => s.at !== cur && (!phone() || i === step + 1)).map((s) => ({ at: w.pos(s.at), text: w.card(s.at).title, r: 13 } as Label)), ...w.labels(cur, T.k / base.k, T.k).slice(1).filter((l) => !phone() || l.cls === 'land')] : w.labels(cur, T.k / base.k, T.k);
    const seen = new Set<string>();
    for (const l of L) {
      const cls = l.cls ?? '', key = l.at + l.text; if (seen.has(key)) continue; seen.add(key);
      if (cls === 'faint' && ((phone() && T.k < cover * .9) || (area >= 0 && !inArea(l.at)))) continue;
      if (cls === 'faint' && (phone() ? faint > 4 : faint > (w.key === 'sandbox' ? 6 : 12))) continue;
      const px = (/here/.test(cls) ? 16 : /land|isle|blank(?! small)/.test(cls) ? 15 : /room/.test(cls) ? 15 : /test/.test(cls) ? 14 : 13) * (phone() && !/here|part/.test(cls) ? .88 : 1); const [x, y] = T.apply(l.at); if (x < -40 || y < -20 || x > bw + 40 || y > bh + 20) continue;
      let ok: number[] | null | undefined, sub = l.sub ?? [], tw = 0;
      for (;;) { // a label brings its second line if there is room for it
      tw = Math.max(width(l.text, px), ...sub.map((q) => width(q, 12.5))) + 6; const r = (l.r ?? 0) + 3, deep = sub.length * 16; const up = /here/.test(cls) && l.centre ? 26 : 0;
      const tries: [number, number][] = l.centre ? (up ? [[-tw / 2, -up], [-tw / 2, up + 8]] : l.alt ? (([dy, off]) => [[-tw / 2, -off], [-tw / 2, dy + off], [-tw * .75, -off], [-tw * .25, -off], [-tw * .75, dy + off], [-tw * .25, dy + off], [Math.max(6 - x, Math.min(bw - 6 - tw - x, -tw / 2)), -off], [Math.max(6 - x, Math.min(bw - 6 - tw - x, -tw / 2)), dy + off]] as [number, number][])([T.apply(l.alt)[1] - y, 14 + 17 * T.k]) : [[/blank|land|axis|test/.test(cls) && x > 0 && x < bw ? Math.max(6 - x, Math.min(bw - 6 - tw - x, -tw / 2)) : -tw / 2, 0]]) : [[r, 0], [-r - tw, 0], [-tw / 2, -r - px * .5], [-tw / 2, r + px * .7], [r * .7, -r - 3], [r * .7, r + 5], [-r * .7 - tw, -r - 3], [-r * .7 - tw, r + 5]];
      ok = (cls === 'faint' ? tries.slice(0, 2) : tries).map(([dx, dy]) => [x + dx, y + dy - px * .62, x + dx + tw, y + dy + px * .5 + deep]).find((b) => !hit(b)) ?? (/room/.test(cls) ? [x - tw / 2, y - px * .62, x + tw / 2, y + px * .5] : null);
      if (ok || !sub.length) break; sub = []; }
      if (!ok) continue;
      box.push(ok); if (cls === 'faint') faint++;
      const mid: Record<string, string | number> = l.sub ? { x: ok[0] + tw / 2, 'text-anchor': 'middle' } : { x: ok[0] + 3 }, t = el('text', { ...mid, y: ok[1] + px * .97, class: `w-label ${cls}`, 'font-size': px }, over, l.text); sub.forEach((q, i) => el('text', { ...mid, y: ok![1] + px * .97 + 16 * (i + 1), class: `w-label ${cls} sub`, 'font-size': 12.5 }, over, q));
      const q = cls === 'land' && !early() ? (w.regions ?? []).findIndex((g) => g.name === l.text) : -1; if (q >= 0) { t.classList.add('go'); t.addEventListener('click', (e) => { e.stopPropagation(); visit(q); }); }
    }
  }
  const inArea = (p: P2) => w.regions![area].ids.some((i) => { const q = w.pos(i); return q[0] === p[0] && q[1] === p[1]; });
  const apply = () => { // small maps get bigger dots, so they can still be seen and touched
    layer.setAttribute('transform', T.toString()); const z = Math.round(Math.max(1, Math.min(2, .56 / T.k)) * 10) / 10;
    if (z !== dot) { dot = z; layer.querySelectorAll<SVGElement>('[data-r]').forEach((c) => c.setAttribute('r', String(Number(c.dataset.r) * z))); layer.querySelectorAll<SVGElement>('[data-at]').forEach((g) => { const [x, y] = g.dataset.at!.split(',').map(Number), q = 1 + (z - 1) * 1.4; g.setAttribute('transform', `translate(${x * (1 - q)},${y * (1 - q)}) scale(${q})`); }); }
    overlay();
  };
  const zb = zoom<SVGSVGElement, unknown>().filter((e) => e.type === 'wheel' ? e.ctrlKey || e.metaKey : e.touches ? e.touches.length > 1 : !e.button).on('start', (e) => { if (e.sourceEvent) { cancelAnimationFrame(anim); flying = false; } }).on('zoom', (e) => { T = e.transform; apply(); });
  const sel = select(svg); sel.call(zb).on('dblclick.zoom', null);
  let slide: number | null = null, sliding = false, flying = false;
  svg.addEventListener('pointerdown', (e) => { slide = e.pointerType === 'touch' && e.isPrimary ? e.clientX : null; sliding = false; });
  // the first 8px don't move the map: a tap always wobbles a little
  svg.addEventListener('pointermove', (e) => { if (slide === null || !e.isPrimary || e.pointerType !== 'touch') return; const dx = e.clientX - slide; if (!sliding && Math.abs(dx) < 8) return; sliding = true; slide = e.clientX; cancelAnimationFrame(anim); flying = false; sel.call(zb.translateBy, dx / T.k, 0); });
  ['pointerup', 'pointercancel'].forEach((t) => svg.addEventListener(t, () => { slide = null; }));
  // a fingertip is bigger than a dot: a tap takes the nearest place, open ones first
  svg.addEventListener('click', (e) => { if (!matchMedia('(pointer:coarse)').matches || w.key === 'opportunity' || !e.isTrusted) return; const name = !!(e.target as Element).closest('.go'), b = svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; const near = w.all.filter((i) => w.size(i) > 0 && !w.hidden?.(i) && !(early() && i >= Number(range.value))).map((i) => { const [x, y] = T.apply(w.pos(i)); return { i, d: Math.hypot(x - px, y - py) - (w.told?.(i) ? 7 : 0) }; }).filter((o) => o.d < (name ? 3 : w.key === 'economy' ? 14 : 20)).sort((p, q) => p.d - q.d)[0]; if (near) { e.stopPropagation(); if (near.i !== cur) walk(near.i); } }, true);
  function fly(to: ZoomTransform, ms = 650, own = false) { // own: the visitor asked for this move, so time leaves it alone
    cancelAnimationFrame(anim); const from = T; if (reduce || ms === 0) { sel.call(zb.transform, to); return; }
    const c = (t: ZoomTransform) => t.invert([bw / 2, bh / 2]), [ax, ay] = c(from), [bx, by] = c(to), t0 = performance.now();
    const tick = (n: number) => { const p = Math.min(1, (n - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; const k = from.k * (to.k / from.k) ** e; const f = Math.abs(to.k - from.k) < 1e-6 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k); const x = ax + (bx - ax) * f, y = ay + (by - ay) * f; sel.call(zb.transform, zoomIdentity.translate(bw / 2 - x * k, bh / 2 - y * k).scale(k)); if (p < 1) anim = requestAnimationFrame(tick); else flying = false; };
    flying = !own; anim = requestAnimationFrame(tick);
  }
  const centred = ([x, y]: P2, k: number) => { // keep the sheet over the stage where it is big enough
    const fit = (view: number, size: number, c: number) => size * k <= view ? (view - size * k) / 2 : Math.max(view - size * k, Math.min(0, view / 2 - c * k));
    return zoomIdentity.translate(fit(bw, W, x), fit(bh, H, y)).scale(k);
  };
  function measure() {
    const r = stage.getBoundingClientRect(); bw = r.width; bh = r.height; svg.setAttribute('width', String(bw)); svg.setAttribute('height', String(bh));
    const [fx, fy, fw, fh] = w.frame, k = Math.min(bw / fw, bh / fh); cover = phone() ? Math.max(bw / W, bh / H) * 1.15 : k; base = zoomIdentity.translate(bw / 2 - (fx + fw / 2) * k, bh / 2 - (fy + fh / 2) * k).scale(k); zb.scaleExtent([Math.min(bw / W, bh / H) * .95, cover * 7]).translateExtent([[-200, -160], [W + 200, H + 160]]);
  }
  function look(ms?: number) { // where the eye goes when you take a step
    if (cur < 0 && area >= 0) { const q = w.regions![area].ids.map(w.pos), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1])); fly(centred([(x0 + x1) / 2, (y0 + y1) / 2], Math.max(base.k, Math.min(cover * 3, .86 * Math.min(bw / (x1 - x0 + 40), bh / (y1 - y0 + 40))))), ms); return; }
    if (cur < 0) { fly(base, ms); return; }
    const p = w.pos(cur), [x, y] = T.apply(p), k = w.zoomTo ? cover * w.zoomTo(cur) : phone() ? Math.max(cover, T.k) : T.k; const inside = x > 60 && y > 50 && x < bw - (phone() ? 60 : 160) && y < bh - 50;
    if (w.zoomTo || !inside || phone()) fly(centred(p, k), ms); else overlay();
  }
  function panel() {
    next.replaceChildren(); pane.classList.toggle('compact', cur >= 0); pane.classList.remove('full');
    const zone = cur < 0 && area >= 0 ? w.regions![area] : null, pool = w.index?.() ?? w.all;
    const c: Card = zone ? { title: zone.name, text: `${zone.ids.length} entries. ${zone.ids.filter((i) => w.told!(i)).length || 'None'} of them open, and the rest show only when they came, who wrote them and what they link to.` } : cur < 0 && !trail ? w.aside?.() ?? { title: w.hello.title, text: w.hello.text } : { ...(cur < 0 ? { title: '', text: '' } : w.card(cur)), ...(trail ? Object.fromEntries(Object.entries(trail.steps[step]).filter(([k, v]) => k !== 'at' && k !== 'lens' && v)) : {}), ...(trail?.steps[step].text ? { list: undefined } : {}) };
    const head = [c.when, c.who].filter(Boolean).map((s, i) => (i || !c.when ? `<span>${esc(s!)}</span>` : esc(s!))).join('');
    card.innerHTML = `${head ? `<p class="sb-when">${head}</p>` : ''}<h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.quote ? `<blockquote>${esc(c.quote)}</blockquote>` : ''}${c.bars ? `<dl class="w-bars">${c.bars.map(([t, v]) => `<div><dt>${esc(t)}</dt><dd><i style="width:${v * .8}%"></i>${v}%</dd></div>`).join('')}</dl>` : ''}${c.list && c.listName ? `<p class="w-k">${esc(c.listName)}</p>` : ''}${c.list ? `<ul class="w-list">${c.list.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}`;
    const add = (cls: string, html: string, run: () => void, to: Element = next) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.addEventListener('click', run); to.append(b); return b; };
    if (cur >= 0) { const more = add('w-read', 'Read it all', () => { const on = pane.classList.toggle('full'); more.textContent = on ? 'Show less' : 'Read it all'; more.setAttribute('aria-expanded', String(on)); }); more.setAttribute('aria-expanded', 'false'); card.append(more); trim = () => { if (!pane.classList.contains('full')) more.hidden = ![...card.querySelectorAll<HTMLElement>('p, blockquote, ul')].some((q) => !q.offsetParent || q.scrollHeight > q.clientHeight + 2); }; } else trim = () => {};
    const roam = (to: Element) => { const fresh = pool.filter((i) => !seen[wi].has(i) && i !== cur); if (fresh.length) add('', cur < 0 && !seen[wi].size ? 'Surprise me' : 'Somewhere new', () => walk(fresh[Math.floor(Math.random() * fresh.length)]), to); };
    const tick = (i: number) => (seen[wi].has(i) ? ' seen' : '');
    if (zone) {
      const box = document.createElement('div'); box.className = 'w-ways w-zone'; next.append(box); zone.ids.filter((i) => w.told!(i)).forEach((i) => add(`w-way${tick(i)}`, `<b>${esc(w.card(i).title)}</b>`, () => walk(i), box));
      const f = document.createElement('div'); f.className = 'w-back'; next.append(f); if (past.length) add('', '← Back', back, f); add('', 'See it all', home, f); return;
    }
    if (cur < 0 && !trail) { // one obvious thing to do; the rest folds away
      const lead = w.first(lens), rest = w.trails.filter((t) => t.name !== lead.name), d = document.createElement('details'); d.className = 'w-index';
      add('w-go w-lead', `${esc(lead.name)} →`, () => follow(lead)); next.insertAdjacentHTML('beforeend', `<p class="w-hint">${esc(lead.q)}</p>`);
      (w.picks?.() ?? []).forEach((i) => add(`w-way${tick(i)}`, `<b>${esc(w.card(i).title)}</b><span>${esc(w.card(i).who!)}</span>`, () => walk(i)));
      d.innerHTML = '<summary>Explore on your own</summary>'; next.append(d); const sub = (t: string) => d.insertAdjacentHTML('beforeend', `<p class="w-k">${t}</p>`);
      if (rest.length) { sub(w.trailWord); rest.forEach((t) => add('w-trail', `<b>${esc(t.name)}</b><span>${esc(t.q)}</span>`, () => follow(t), d)); }
      if (w.regions) { sub('Go to one part of it'); const box = document.createElement('div'); box.className = 'w-parts'; d.append(box); w.regions.forEach((g, i) => add('', esc(g.name), () => visit(i), box)); }
      if (w.index) { const list = w.index(); sub(`All ${list.length} ${w.key === 'economy' ? 'islands' : 'open places'}`); list.forEach((i) => add(`w-way${tick(i)}`, `<b>${esc(w.card(i).title)}</b>`, () => walk(i), d)); }
      const been = pool.filter((i) => seen[wi].has(i)).length; next.insertAdjacentHTML('beforeend', `<p class="w-hint">${been ? `You’ve been to ${been} of ${pool.length} ${w.key === 'economy' ? 'islands' : w.key === 'opportunity' ? 'rooms' : 'open places'}.` : w.hello.hint}</p>`);
      const f = document.createElement('div'); f.className = 'w-back'; next.append(f); if (past.length) add('', '← Back', back, f); roam(f);
      return;
    }
    if (trail) {
      const t = trail, d = document.createElement('div'); d.className = 'w-steps'; next.append(d);
      d.innerHTML = `<p class="w-k">${esc(t.name)} <span>${step + 1} of ${t.steps.length}</span></p>`;
      if (step < t.steps.length - 1) add('w-go', `<span>Next</span> ${esc(t.steps[step + 1].title ?? w.card(t.steps[step + 1].at).title)} →`, () => walk(t.steps[step + 1].at, step + 1), d);
      else add('w-go end', 'End of the trail. Look around →', home, d);
    }
    const ways = cur < 0 ? [] : w.ways(cur); const shut = trail && w.key !== 'opportunity' ? 4 : 6;
    if (ways.length && !(trail && w.key === 'opportunity')) {
      next.insertAdjacentHTML('beforeend', `<p class="w-k">From here</p>`); const box = document.createElement('div'); box.className = 'w-ways'; next.append(box);
      const put = (list: Way[]) => list.map((y) => add(`w-way${y.quiet ? ' quiet' : ''}${tick(y.to)}`, `<b>${esc(y.label)}</b>${y.sub ? `<span>${esc(y.sub)}</span>` : ''}`, () => walk(y.to), box));
      put(ways.slice(0, shut)); if (ways.length > shut) { const more = add('w-more', `${ways.length - shut} more`, () => { more.remove(); put(ways.slice(shut))[0]?.focus(); }, box); }
    }
    const f = document.createElement('div'); f.className = 'w-back'; next.append(f); if (past.length) add('', '← Back', back, f); if (!trail) roam(f); add('', w.key === 'economy' ? 'The whole chart' : 'See it all', home, f);
  }
  function show(ms?: number) {
    const want = trail?.steps[step].lens ?? (cur >= 0 ? w.lensFor?.(cur) : area >= 0 ? w.regions![area].lens : undefined); if (want !== undefined && want !== lens) setLens(want);
    if (early() || growing) today(); if (cur >= 0) { seen[wi].add(cur); if (w.within) seen[wi].add(w.within(cur)); } w.mark(cur, trail); panel(); look(ms);
    trim(); name();
  }
  function name() {
    stage.setAttribute('aria-label', `${w.door[0]}. ${cur < 0 ? (trail ? `${trail.steps[step].title}.` : 'The whole view.') : `You are at: ${w.card(cur).title}.`} Arrow keys walk to a neighbour, plus and minus zoom, Escape returns to the whole view.`);
  }
  function walk(i: number, s = -1) {
    past.push({ cur, trail, step, area, lens }); if (past.length > 40) past.shift(); cur = i; area = -1;
    if (s >= 0) step = s; else trail = null;
    const top = $<HTMLElement>('.w-panel'); top.scrollTop = 0; const held = document.activeElement && next.contains(document.activeElement); show();
    const st = stage.getBoundingClientRect(); if (st.bottom < 200) stage.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    if (held) (next.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
  }
  function visit(k: number) { past.push({ cur, trail, step, area, lens }); cur = -1; trail = null; area = k; pane.scrollTop = 0; show(); next.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }); }
  function follow(t: Trail) { if (growing) today(); past = []; area = -1; trail = t; step = 0; cur = t.steps[0].at; show(); next.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }); }
  function back() { const p = past.pop(); if (!p) return; ({ cur, trail, step, area } = p); if (p.lens !== lens) setLens(p.lens); show(); next.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }); }
  function home() { cur = -1; area = -1; trail = null; past = []; show(); next.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }); }
  const say = () => { note.innerHTML = esc(w.lenses[lens].note); };
  // going back in time: the slider and the play button move the same thing
  const calm = () => { beat = null; beatBox.textContent = ''; };
  function moment(k: number) { const was = beat; beat = k < w.past!.n ? w.past!.beats?.filter((b) => b.at < k && k - b.at < 9).pop() ?? null : null; if (beat !== was) beatBox.textContent = beat?.say ?? ''; w.past!.set(k); range.value = String(k); when.innerHTML = w.past!.say(k); range.setAttribute('aria-valuetext', when.textContent!); if (cur >= 0 || area >= 0) { cur = -1; area = -1; trail = null; panel(); name(); flying = true; } clearTimeout(settle); layer.classList.remove('moving'); if (flying) { cancelAnimationFrame(anim); flying = false; sel.call(zb.transform, base); } w.mark(-1, null); overlay(); }
  const plays = () => !!w.past && !reduce;
  function halt() { cancelAnimationFrame(growing); growing = 0; play.textContent = plays() ? 'Watch it grow' : w.go; }
  function today() { halt(); calm(); if (w.past) { w.past.set(w.past.n); range.value = String(w.past.n); when.innerHTML = w.past.say(w.past.n); range.setAttribute('aria-valuetext', when.textContent!); } }
  function grow() {
    const n = w.past!.n, beats = w.past!.beats ?? []; let at = early() ? Number(range.value) : 0, prev = performance.now(), last = -1, hold = 0, b = beats.findIndex((q) => q.at >= at); play.textContent = 'Stop';
    const tick = (now: number) => { // it slows to a stop at each turning point, long enough to read
      const dt = Math.min(100, now - prev); prev = now; if (hold > 0) hold -= dt; else at = Math.min(n, at + dt * n / (beats.length ? 11000 : 14000));
      if (b >= 0 && beats[b] && at >= beats[b].at + 1) { at = beats[b].at + 1; hold = 2300; b++; }
      const k = Math.round(at); if (k !== last && (k === n || hold > 0 || k - last > (n > 200 ? 1 : 0))) { last = k; moment(k); }
      if (k < n || hold > 0) growing = requestAnimationFrame(tick); else halt();
    };
    growing = requestAnimationFrame(tick);
  }
  function setLens(i: number) {
    lens = i; w.lens(i); say(); root!.querySelectorAll<HTMLElement>('[data-lens]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.lens) === i)));
    clearTimeout(settle); layer.classList.remove('moving'); if (w.moves && !reduce) { over.replaceChildren(); layer.classList.add('moving'); settle = window.setTimeout(() => { layer.classList.remove('moving'); overlay(); }, 950); }
  }
  function useLens(i: number) {
    if (growing) halt(); if (i === lens) return; setLens(i);
    if (w.key !== 'opportunity' && (area >= 0 || (trail && !w.moves) || (cur >= 0 && (!w.moves || w.hidden?.(cur))) || trail?.steps.some((s) => w.hidden?.(s.at)))) { cur = -1; area = -1; trail = null; past = []; }
    w.mark(cur, trail); panel(); trim(); name(); if (w.key === 'opportunity') overlay(); else look();
  }
  function enter(i: number, ms = 0) {
    halt(); clearTimeout(settle); cancelAnimationFrame(anim); calm(); layer.classList.remove('moving'); wi = i; w = meta[i]; cur = -1; area = -1; trail = null; past = []; dot = 1; shell.dataset.world = w.key; layer.replaceChildren();
    w.draw(layer, { go: (n) => { if (n !== cur) walk(n); }, hover: (s) => { hover.textContent = s; }, note: (h) => { note.innerHTML = h; }, refresh: overlay });
    root!.querySelectorAll<HTMLElement>('[data-world]').forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    if (many) $('.w-body').setAttribute('aria-labelledby', `${id}-tab-${i}`); shell.querySelector('.w-dated')!.textContent = `${w.unit} · ${w.dated}`; $('.sb-foot').textContent = w.foot; hover.textContent = '';
    $<HTMLElement>('.w-lenses').innerHTML = w.lenses.map((l, k) => `<button type="button" data-lens="${k}">${esc(l.name)}</button>`).join('');
    root!.querySelectorAll<HTMLButtonElement>('[data-lens]').forEach((b) => b.addEventListener('click', () => useLens(Number(b.dataset.lens))));
    range.hidden = !w.past; halt(); if (!w.past) when.textContent = `${w.first(0).steps.length} steps, one at a time`; if (w.past) { range.max = String(w.past.n); today(); } measure(); T = base; lens = 0; w.lens(0); say(); root!.querySelectorAll<HTMLElement>('[data-lens]').forEach((b, k) => b.setAttribute('aria-pressed', String(!k))); show(ms);
  }
  root.querySelectorAll<HTMLButtonElement>('[data-world]').forEach((b) => { b.addEventListener('click', () => enter(Number(b.dataset.world)));
    b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = (wi + d + meta.length) % meta.length; enter(n); document.getElementById(`${id}-tab-${n}`)!.focus(); }); });
  root.querySelectorAll<HTMLButtonElement>('[data-z]').forEach((b) => b.addEventListener('click', () => zoomBy(Number(b.dataset.z))));
  function zoomBy(f: number) { if (!f) { fly(base, 650, true); return; } const [lo, hi] = zb.scaleExtent(), k = Math.max(lo, Math.min(hi, T.k * f)), [x, y] = T.invert([bw / 2, bh / 2]); fly(zoomIdentity.translate(bw / 2 - x * k, bh / 2 - y * k).scale(k), 260, true); }
  play.addEventListener('click', () => { if (!plays()) follow(w.first(lens)); else if (growing) halt(); else { if (trail || cur >= 0 || area >= 0) home(); grow(); } });
  range.addEventListener('input', () => { if (growing) halt(); moment(Number(range.value)); });
  root.addEventListener('keydown', (e) => { // Escape works from anywhere in the exhibit, and brings back today
    if (e.key !== 'Escape' || !(cur >= 0 || area >= 0 || trail || growing || early())) return; const held = next.contains(document.activeElement); cur = -1; area = -1; trail = null; past = []; show(); if (held) next.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  });
  stage.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // leave the browser its own shortcuts
    const D: Record<string, P2> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }, d = D[e.key];
    if (e.key === '+' || e.key === '=') { zoomBy(1.6); e.preventDefault(); } if (e.key === '-') { zoomBy(.625); e.preventDefault(); }
    if (!d) return; e.preventDefault();
    const from = cur < 0 ? T.invert([bw / 2, bh / 2]) as P2 : w.pos(cur); const best = (ids: number[], cone: number) => ids.filter((i) => i !== cur).map((i) => { const [x, y] = w.pos(i), dx = x - from[0], dy = y - from[1], r = Math.hypot(dx, dy) || 1; return { i, a: (dx * d[0] + dy * d[1]) / r, r }; }).filter((o) => o.a > cone).sort((p, q) => p.r / p.a - q.r / q.a)[0]?.i;
    const n = (cur >= 0 ? best(w.ways(cur).filter((x) => !x.quiet).map((x) => x.to), .5) : undefined) ?? best(w.all.filter((i) => (w.told?.(i) ?? true) && !w.hidden?.(i) && !(early() && i >= Number(range.value))), .7); if (n !== undefined) walk(n);
  });
  new ResizeObserver(() => { trim(); const r = stage.getBoundingClientRect(); if (Math.abs(r.width - bw) < 1 && Math.abs(r.height - bh) < 1) return; const keep = bw ? { r: T.k / base.k, c: T.invert([bw / 2, bh / 2]) as P2 } : null; measure(); if (keep && Math.abs(keep.r - 1) > .02) { const k = keep.r * base.k; sel.call(zb.transform, zoomIdentity.translate(bw / 2 - keep.c[0] * k, bh / 2 - keep.c[1] * k).scale(k)); } else { T = base; sel.call(zb.transform, base); look(0); } }).observe(stage);
  meta.forEach((m, i) => { places[m.key] = () => enter(i); });
  enter(Math.max(0, meta.findIndex((m) => m.key === new URLSearchParams(location.search).get('world'))));
  document.fonts?.ready.then(() => { wide.clear(); overlay(); });
}
mount('sandbox-exhibit', [sandbox, atlas, opportunity]);
mount('economy-exhibit', [economy]);
document.querySelectorAll<HTMLElement>('[data-enter]').forEach((l) => l.addEventListener('click', () => places[l.dataset.enter!]?.()));
export {};
