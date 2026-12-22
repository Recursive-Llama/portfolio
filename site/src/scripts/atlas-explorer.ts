// Atlas explorer: one real StockAtlas investigation (16 Dec 2026) replayed step by step, the knowledge
// network growing as agents write research, any record opened with its quoted passages marked, and a
// final step where a later agent navigates the result with StockAtlas's own `network` command.
// Data: /data/atlas-investigation.json and /data/atlas-next-agent.json: real records reduced to extracts, reference numbers replaced.
// atlas-display.ts adds only short labels, hand-placed positions and our clearly labelled summaries.
import { PLACES, COMPANIES, VIEW, SHORT_AGENT, EARLIER_DAYS, SUMMARY } from '../data/atlas-display';

type Evidence = { record_id: string; quote: string; stance: string };
type Item = {
  id: string; type: string; from_node: string; to_node: string; effect?: string | null;
  from_change?: string | null; circumstances?: string | null; evidence: Evidence[]; first_seen: string;
};
type GNode = { id: string; label: string; kind: string; first_seen: string };
type Source = { title: string; url: string; published?: string | null };
type Rec = {
  id: string; book: string; kind: string; created_at: string; topic?: string | null; subject?: string | null;
  text: string; sources: Source[]; links: { entity: string; role: string }[]; in_graph: boolean;
};
type Note = { book: string; kind: string; created_at: string; text: string };
type Trace = {
  investigation: { id: string; question: string; opened_by: string; opened_at: string; summary: string };
  notes: Note[]; records: Rec[]; graph: { nodes: GNode[]; items: Item[] };
};
type NavStep = { n: number; id: string; type: string; status: string; from: string; from_change: string; to: string; effect: string; when: string | null; evidence: { record: string; stance: string }[] };
type Activity = { id: string; name: string; label: string; family: string; domain: string; companies: string[]; roles: Record<string, string>; x: number; y: number; universe_count: number; others: { ticker: string; name: string }[] };
type Perf = { '1w': number; '1m': number; '3m': number };
type Economy = {
  universe: { companies: number; activities: number }; activities: Activity[];
  market: { as_of: string; benchmark: Perf; method: string; groups: { activity: string; members: { ticker: string; name: string; role: string; ret: Perf; rel: Perf }[] }[]; by_sym: Record<string, { ret: Perf; rel: Perf }> };
};
type Nav = { steps: NavStep[]; records: Record<string, { agent: string; created_at: string; topic: string }> };
type Step = {
  kind: 'prior' | 'opened' | 'note' | 'ended' | 'route'; key: string; time: number; book: string; label: string; text: string;
  records: Rec[]; newItems: Item[]; companies: Set<string>;
};

const SVGNS = 'http://www.w3.org/2000/svg';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const t = (iso: string) => Date.parse(iso);
const hhmm = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const dayTime = (iso: string) => `${new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })} ${iso.slice(11, 16)}`;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const agent = (book: string) => SHORT_AGENT[book] ?? book;
const recTitle = (r: Rec) => r.topic || (r.subject ? `Synthesis · ${r.subject.replace(/^sym:/, '')}` : r.id);
const KIND: Record<string, string> = { mechanism: 'Economic development', sensitivity: 'Company exposure', link: 'Business relationship' };
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}
function truncate(text: string, n: number) {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

// ---------- model ----------

function buildModel(trace: Trace) {
  const nodeById = new Map(trace.graph.nodes.map(n => [n.id, n]));
  const opened = t(trace.investigation.opened_at);
  const priorCut = opened - 5 * 60_000;
  const records = [...trace.records].sort((a, b) => t(a.created_at) - t(b.created_at));
  const prior = records.filter(r => t(r.created_at) < priorCut);
  const raw: Omit<Step, 'records' | 'newItems' | 'companies'>[] = [
    { kind: 'prior', key: 'prior', time: priorCut, book: '', label: 'What Atlas already knew', text: '' },
    { kind: 'opened', key: 'opened', time: opened + 1, book: trace.investigation.opened_by, label: 'Investigation opened', text: trace.investigation.question },
    ...trace.notes.map(n => ({
      kind: 'note' as const, key: `${n.created_at.slice(11, 16)}|${n.book}`, time: t(n.created_at), book: n.book,
      label: n.kind === 'question' ? 'New question' : 'Finding', text: n.text,
    })),
  ];
  const last = Math.max(...records.map(r => t(r.created_at)));
  raw.push({ kind: 'ended', key: 'ended', time: last + 1, book: trace.investigation.opened_by, label: 'Where it ended', text: trace.investigation.summary });
  const steps: Step[] = raw.map((s, i) => {
    const from = i === 0 ? -Infinity : raw[i - 1].time;
    const recs = records.filter(r => t(r.created_at) > from && t(r.created_at) <= s.time);
    const items = trace.graph.items.filter(it => t(it.first_seen) > from && t(it.first_seen) <= s.time);
    return { ...s, records: recs, newItems: items, companies: new Set(recs.flatMap(r => r.links.map(l => l.entity))) };
  });
  steps.push({ kind: 'route', key: 'route', time: last + 2, book: '', label: 'What a later agent could ask', text: '', records: [], newItems: [], companies: new Set() });

  const nodeFirst = (id: string) => nodeById.get(id) ? t(nodeById.get(id)!.first_seen) : Infinity;
  const companyFirst = new Map<string, number>();
  for (const c of COMPANIES) {
    const linked = records.filter(r => r.links.some(l => l.entity === c.id)).map(r => t(r.created_at));
    companyFirst.set(c.id, Math.min(nodeFirst(c.id), ...linked));
  }
  const isPrior = (id: string) => (nodeById.has(id) ? nodeFirst(id) : companyFirst.get(id) ?? Infinity) < priorCut;
  const bridges = new Set(trace.graph.items.filter(it => t(it.first_seen) >= priorCut && isPrior(it.from_node) !== isPrior(it.to_node)).map(it => it.id));
  // Times the knowledge translator wrote relationships, and how many.
  const batches = new Map<number, number>();
  for (const it of trace.graph.items) { const m = Math.floor(t(it.first_seen) / 60_000) * 60_000; batches.set(m, (batches.get(m) ?? 0) + 1); }
  return { nodeById, records, prior, steps, companyFirst, bridges, priorCut, batches };
}

// ---------- explorer ----------

async function init() {
  const root = document.getElementById('atlas-explorer');
  if (!root) return;
  let trace: Trace, nav: Nav, eco: Economy;
  try {
    [trace, nav, eco] = await Promise.all([
      fetch('/data/atlas-investigation.json').then(r => r.json()),
      fetch('/data/atlas-next-agent.json').then(r => r.json()),
      fetch('/data/atlas-economy.json').then(r => r.json()),
    ]);
  } catch {
    root.innerHTML = '<p class="ar-error">The investigation data could not be loaded.</p>';
    return;
  }
  const m = buildModel(trace);
  const recById = new Map(m.records.map(r => [r.id, r]));
  const companyShort = new Map(COMPANIES.map(c => [c.id, c.short]));
  // Route nodes are named by label; map them onto graph ids, or onto the earlier-days band.
  const idByLabel = new Map(trace.graph.nodes.map(n => [n.label, n.id]));
  idByLabel.set('Amkor Technology, Inc.', 'sym:AMKR');
  for (const label of Object.keys(EARLIER_DAYS)) idByLabel.set(label, `ext:${label}`);
  const extra = (id: string) => (id.startsWith('ext:') ? EARLIER_DAYS[id.slice(4)] : undefined);
  const label = (id: string) => PLACES[id]?.short ?? companyShort.get(id) ?? extra(id)?.short ?? m.nodeById.get(id)?.label ?? id;
  const fullLabel = (id: string) => m.nodeById.get(id)?.label ?? companyShort.get(id) ?? (id.startsWith('ext:') ? id.slice(4) : id);
  const pos = (id: string) => {
    const p = PLACES[id];
    if (p) return { x: p.x, y: p.y + VIEW.top };
    const e = extra(id);
    if (e) return { x: e.x, y: 40 };
    const c = COMPANIES.find(c => c.id === id);
    return c ? { x: c.x, y: VIEW.railY } : null;
  };

  root.innerHTML = `
    <div class="ax-bar">
      <div class="ax-views" role="radiogroup" aria-label="Perspective">
        <span class="ax-bar-label">View</span>
        <button type="button" data-view="all" aria-pressed="true">All knowledge</button>
        <button type="button" data-view="mechanism" aria-pressed="false">Economic developments</button>
        <button type="button" data-view="sensitivity" aria-pressed="false">Company exposures</button>
        <button type="button" data-view="activity" aria-pressed="false">Economic activities</button>
        <button type="button" data-view="market" aria-pressed="false">Market view</button>
        <button type="button" disabled title="Arriving with the new knowledge builder's first consolidation">Economic subjects <i>soon</i></button>
      </div>
      <div class="ar-controls">
        <button type="button" data-act="prev" aria-label="Previous step">←</button>
        <button type="button" data-act="play" aria-label="Play">▶</button>
        <button type="button" data-act="next" aria-label="Next step">→</button>
        <span class="ar-count"></span>
      </div>
    </div>
    <div class="ar-timeline"></div>
    <p class="ax-pan">Drag the map sideways to see the rest</p>
    <div class="ax-body">
      <figure class="ar-graph">
        <svg viewBox="0 0 ${VIEW.w} ${VIEW.h}" role="group" aria-label="The knowledge network for this investigation"></svg>
        <figcaption class="ar-hover" aria-hidden="true"></figcaption>
        <p class="ax-viewnote" aria-live="polite"></p>
      </figure>
      <div class="ax-side">
        <div class="ax-card" aria-live="polite"></div>
        <div class="ar-drawer" hidden></div>
      </div>
      <div class="ax-reader" hidden></div>
    </div>`;
  const svg = root.querySelector('svg')!;
  const hover = root.querySelector<HTMLElement>('.ar-hover')!;
  const card = root.querySelector<HTMLElement>('.ax-card')!;
  const drawer = root.querySelector<HTMLElement>('.ar-drawer')!;
  const reader = root.querySelector<HTMLElement>('.ax-reader')!;
  const count = root.querySelector<HTMLElement>('.ar-count')!;
  const playBtn = root.querySelector<HTMLButtonElement>('[data-act=play]')!;

  // ---------- map scaffolding ----------
  const defs = el('defs', {}, svg);
  for (const [id, cls] of [['ar-arrow', 'ar-arrowhead'], ['ar-arrow-new', 'ar-arrowhead new'], ['ar-arrow-route', 'ar-arrowhead route']]) {
    const mk = el('marker', { id, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0.8 L7,4 L0,7.2 z', class: cls }, mk);
  }
  const bg = el('g', { class: 'ar-bg' }, svg);
  el('line', { x1: VIEW.split, y1: VIEW.top + 22, x2: VIEW.split, y2: VIEW.railY - 34, class: 'ar-divider' }, bg);
  el('text', { x: 18, y: VIEW.top + 24, class: 'ar-region' }, bg).textContent = 'EARLIER THAT MORNING · 06:56–08:55';
  el('text', { x: VIEW.w - 18, y: VIEW.top + 24, class: 'ar-region', 'text-anchor': 'end' }, bg).textContent = 'THIS INVESTIGATION · FROM 09:51';
  el('line', { x1: 18, y1: VIEW.railY - 22, x2: VIEW.w - 18, y2: VIEW.railY - 22, class: 'ar-rail' }, bg);
  el('text', { x: 18, y: VIEW.railY + 4, class: 'ar-region' }, bg).textContent = 'COMPANIES';
  const band = el('g', { class: 'ax-band' }, svg);
  el('text', { x: 18, y: 16, class: 'ar-region' }, band).textContent = 'EARLIER DAYS · FROM 15 DEC';
  el('line', { x1: 18, y1: VIEW.top + 2, x2: VIEW.w - 18, y2: VIEW.top + 2, class: 'ar-rail' }, band);

  const gActs = el('g', { class: 'ax-acts' }, svg);
  const gEdges = el('g', {}, svg);
  const gRoute = el('g', { class: 'ax-route' }, svg);
  const gNodes = el('g', {}, svg);

  const curve = (a: { x: number; y: number }, b: { x: number; y: number }, bendMax = 40) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(bendMax, len * 0.12);
    const cx = (a.x + b.x) / 2 - (dy / len) * bend, cy = (a.y + b.y) / 2 + (dx / len) * bend;
    return `M${a.x},${a.y} Q${cx},${cy} ${b.x - (dx / len) * 14},${b.y - (dy / len) * 14}`;
  };

  type EdgeView = { item: Item; g: SVGGElement; path: SVGPathElement };
  const edges: EdgeView[] = [];
  for (const it of trace.graph.items) {
    const a = pos(it.from_node), b = pos(it.to_node);
    if (!a || !b) continue;
    const d = curve(a, b);
    const g = el('g', { class: `ar-edge t-${it.type}`, 'data-id': it.id }, gEdges) as SVGGElement;
    const path = el('path', { d, class: 'ar-edge-line', 'marker-end': 'url(#ar-arrow)' }, g) as SVGPathElement;
    el('path', { d, class: 'ar-edge-hit' }, g);
    if (m.bridges.has(it.id)) g.classList.add('bridge');
    g.addEventListener('click', () => { stopAuto(); showItem(it); });
    g.addEventListener('mouseenter', () => { hover.textContent = `${fullLabel(it.from_node)} → ${fullLabel(it.to_node)}`; });
    g.addEventListener('mouseleave', () => { hover.textContent = ''; });
    edges.push({ item: it, g, path });
  }

  type NodeView = { id: string; g: SVGGElement; first: number };
  const nodes: NodeView[] = [];
  const addNode = (id: string, first: number, company: boolean) => {
    const p = pos(id);
    if (!p) return;
    const kind = id.startsWith('ext:') ? 'earlier-day' : m.nodeById.get(id)?.kind ?? 'company';
    const g = el('g', { class: `ar-node ${company ? 'company' : kind}`, tabindex: 0, role: 'button', transform: `translate(${p.x},${p.y})` }, gNodes) as SVGGElement;
    g.setAttribute('aria-label', fullLabel(id));
    const text = label(id);
    const w = text.length * 6.6 + (company ? 20 : 14);
    el('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: company ? 11 : 3, class: 'ar-node-box' }, g);
    el('text', { 'text-anchor': 'middle', y: 4, class: 'ar-node-label' }, g).textContent = text;
    el('title', {}, g).textContent = fullLabel(id);
    const open = () => { stopAuto(); showNode(id); };
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    g.addEventListener('mouseenter', () => { hover.textContent = fullLabel(id); focusNode(id); });
    g.addEventListener('mouseleave', () => { hover.textContent = ''; focusNode(null); });
    nodes.push({ id, g, first });
  };
  for (const n of trace.graph.nodes) if (!n.id.startsWith('sym:')) addNode(n.id, t(n.first_seen), false);
  for (const c of COMPANIES) addNode(c.id, m.companyFirst.get(c.id) ?? Infinity, true);
  for (const lbl of Object.keys(EARLIER_DAYS)) addNode(`ext:${lbl}`, Infinity, false);

  function focusNode(id: string | null) {
    svg.classList.toggle('has-focus', !!id);
    for (const e of edges) e.g.classList.toggle('focus', !!id && (e.item.from_node === id || e.item.to_node === id));
  }

  // ---------- activity layer: where these companies sit in the economy ----------
  const companyX = new Map(COMPANIES.map(c => [c.id, c.x]));
  const actViews: { a: Activity; g: SVGGElement }[] = [];
  for (const a of eco.activities) {
    const g = el('g', { class: `ax-act${a.companies.length > 1 ? ' shared' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${a.name}: ${a.companies.map(c => companyShort.get(c)).join(', ')}` }, gActs) as SVGGElement;
    for (const c of a.companies) {
      const cx = companyX.get(c)!;
      const y0 = a.y + 11, y1 = VIEW.railY - 12;
      el('path', { d: `M${a.x},${y0} C${a.x},${(y0 + y1) / 2} ${cx},${(y0 + y1) / 2} ${cx},${y1}`, class: 'ax-act-line' }, g);
    }
    const w = a.label.length * 6 + 22;
    el('rect', { x: a.x - w / 2, y: a.y - 11, width: w, height: 22, rx: 11, class: 'ax-act-box' }, g);
    el('text', { x: a.x, y: a.y + 4, 'text-anchor': 'middle', class: 'ax-act-label' }, g).textContent = a.label;
    const open = () => { stopAuto(); showActivity(a); };
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') open(); });
    g.addEventListener('mouseenter', () => { gActs.classList.add('has-focus'); g.classList.add('focus'); hover.textContent = `${a.name} · ${a.family}`; });
    g.addEventListener('mouseleave', () => { gActs.classList.remove('has-focus'); g.classList.remove('focus'); hover.textContent = ''; });
    actViews.push({ a, g });
  }
  function showActivity(a: Activity) {
    actViews.forEach(v => v.g.classList.toggle('sel', v.a === a));
    drawer.hidden = false;
    drawer.innerHTML = `
      <button type="button" class="ax-close" aria-label="Close">×</button>
      <p class="ar-drawer-kind">Economic activity · ${esc(a.domain)} › ${esc(a.family)}</p>
      <p class="ar-rel">${esc(a.name)}</p>
      ${a.name.includes('scope unresolved') ? '<p class="ax-hint">* The map marks this classification as unresolved: Atlas records its own uncertainty.</p>' : ''}
      <p class="ar-sub">On this map</p>
      <ul class="ax-changes">${a.companies.map(c => `<li>${esc(companyShort.get(c) ?? c)} <span class="ax-wait">· ${esc(a.roles[c] ?? '')}</span></li>`).join('')}</ul>
      <p class="ar-sub">Across the map of ${eco.universe.companies.toLocaleString()} companies</p>
      <p class="ax-hint">${plural(a.universe_count, 'company', 'companies')} carry out this activity${a.others.length ? `, including ${a.others.map(o => `${esc(o.name)} (${esc(o.ticker)})`).join(', ')}` : ''}.</p>`;
    wire(drawer);
  }

  // ---------- market view ----------
  let period: keyof Perf = '1m';
  const heat = (v: number) => {
    const k = Math.max(-1, Math.min(1, v / 20));
    return k >= 0 ? `rgba(201,162,79,${0.15 + 0.75 * k})` : `rgba(176,86,106,${0.15 + 0.75 * -k})`;
  };
  const fmt = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
  function paintMarket(on: boolean) {
    for (const n of nodes) {
      if (!n.id.startsWith('sym:')) continue;
      const box = n.g.querySelector<SVGRectElement>('rect')!;
      const d = eco.market.by_sym[n.id];
      n.g.classList.toggle('no-market', on && !d);
      box.style.fill = on && d ? heat(d.rel[period]) : '';
      let tag = n.g.querySelector<SVGTextElement>('.ax-perf');
      if (on && d) {
        if (!tag) tag = el('text', { 'text-anchor': 'middle', y: 26, class: 'ax-perf' }, n.g) as SVGTextElement;
        tag.textContent = `${fmt(d.rel[period])}pp`;
      } else tag?.remove();
    }
  }
  function showMarket() {
    const groups = eco.market.groups.filter(g => /semiconductor/i.test(g.activity));
    drawer.hidden = false;
    drawer.innerHTML = `
      <button type="button" class="ax-close" aria-label="Close">×</button>
      <p class="ar-drawer-kind">Market view · close of ${esc(eco.market.as_of)}</p>
      <p class="ar-rel">Performance relative to the S&amp;P 500, by economic activity</p>
      <div class="ax-periods" role="radiogroup" aria-label="Period">${(['1w', '1m', '3m'] as const).map(p => `<button type="button" data-p="${p}" aria-pressed="${p === period}">${p}</button>`).join('')}</div>
      ${groups.map(g => `<p class="ar-sub">${esc(g.activity)}</p><table class="ax-heat"><tbody>${g.members.map(x => `
        <tr><th scope="row"><b>${esc(x.ticker)}</b> ${esc(truncate(x.name, 26))}</th>${(['1w', '1m', '3m'] as const).map(p => `<td class="${p === period ? 'cur' : ''}" style="background:${heat(x.rel[p])}" title="${p}: ${fmt(x.ret[p])}% absolute, ${fmt(x.rel[p])}pp vs SPY">${fmt(x.rel[p])}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}
      <p class="ax-hint">Percentage points versus SPY (SPY itself: ${fmt(eco.market.benchmark['1w'])}% 1w, ${fmt(eco.market.benchmark['1m'])}% 1m, ${fmt(eco.market.benchmark['3m'])}% 3m). Groups follow the economic map, not stock-market sectors: Intel and TSMC sit beside the packaging specialists because they package chips too. ${esc(eco.market.method.split('. ').slice(2, 4).join('. '))}.</p>`;
    drawer.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.addEventListener('click', () => { period = b.dataset.p as keyof Perf; paintMarket(true); showMarket(); }));
    wire(drawer, false);
  }

  // Route overlay for the final step: StockAtlas's answer to `network causes Amkor`.
  type RouteView = { s: NavStep; g: SVGGElement };
  const routes: RouteView[] = [];
  for (const s of nav.steps) {
    const a = pos(idByLabel.get(s.from) ?? ''), b = pos(idByLabel.get(s.to) ?? '');
    if (!a || !b) continue;
    const d = curve(a, b, 70);
    const g = el('g', { class: `ax-rstep ${s.status}`, tabindex: 0, role: 'button', 'aria-label': `${s.from} to ${s.to}, ${s.status}` }, gRoute) as SVGGElement;
    el('path', { d, class: 'ax-rline', 'marker-end': 'url(#ar-arrow-route)' }, g);
    el('path', { d, class: 'ar-edge-hit' }, g);
    g.addEventListener('click', () => showRouteStep(s));
    g.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') showRouteStep(s); });
    routes.push({ s, g });
  }
  const routeIds = new Set(nav.steps.flatMap(s => [idByLabel.get(s.from), idByLabel.get(s.to)]).filter(Boolean) as string[]);

  // ---------- timeline: a lane per agent, plus the knowledge translator ----------
  const timeline = root.querySelector<HTMLElement>('.ar-timeline')!;
  const books = ['inv1', 'econ1', 'intel1', 'mkt1', 'stocks1'];
  const t0 = t(m.records[0].created_at) - 10 * 60_000, t1 = t(m.records[m.records.length - 1].created_at) + 10 * 60_000;
  const xPct = (ms: number) => ((ms - t0) / (t1 - t0)) * 100;
  timeline.innerHTML = `<div class="ar-tl-scale"><span>16 Dec 2026 · UTC</span><span>${hhmm(t0)}</span><span>${hhmm(t1)}</span></div>` +
    books.map(b => `<div class="ar-tl-row"><span>${agent(b)}</span><div class="ar-tl-track">${
      m.records.filter(r => r.book === b).map(r => `<button type="button" class="rec" data-rec="${r.id}" style="left:${xPct(t(r.created_at))}%" title="${esc(hhmm(t(r.created_at)))} · ${esc(truncate(recTitle(r), 70))}" aria-label="Open record ${r.id}"></button>`).join('') +
      trace.notes.filter(n => n.book === b).map(n => `<i class="note" style="left:${xPct(t(n.created_at))}%"></i>`).join('')
    }</div></div>`).join('') +
    `<div class="ar-tl-row kb"><span>Knowledge translator</span><div class="ar-tl-track">${
      [...m.batches].map(([ms, n]) => `<i class="kb-mark" style="left:${xPct(ms)}%;--s:${Math.min(16, 6 + n / 2)}px" title="${hhmm(ms)} · ${plural(n, 'relationship')} written into the network"></i>`).join('')
    }</div></div><div class="ar-tl-now"></div>`;
  const now = timeline.querySelector<HTMLElement>('.ar-tl-now')!;
  timeline.querySelectorAll<HTMLButtonElement>('[data-rec]').forEach(b => b.addEventListener('click', () => { stopAuto(); openReader(recById.get(b.dataset.rec!)!); }));

  // ---------- state ----------
  let step = 0, timer = 0, view = 'all';
  const cur = () => m.steps[step];
  // Evidence is only shown if the record behind it existed at the current moment.
  const knownAt = (recId: string) => { const r = recById.get(recId); return !r || t(r.created_at) <= cur().time; };

  // On phones the map is wider than the screen: bring what this step is about into view.
  const figure = root.querySelector<HTMLElement>('.ar-graph')!;
  function panToActive(routeMode: boolean) {
    const extra = figure.scrollWidth - figure.clientWidth;
    if (extra < 8) return;
    const xs = routeMode ? [pos('sym:AMKR')!.x] : nodes.filter((n) => n.g.classList.contains('active')).map((n) => pos(n.id)!.x);
    if (!xs.length) return;
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2 / VIEW.w;
    figure.scrollTo({ left: Math.max(0, Math.min(extra, mid * figure.scrollWidth - figure.clientWidth / 2)), behavior: reduced ? 'auto' : 'smooth' });
  }

  function render() {
    const s = cur();
    const routeMode = s.kind === 'route';
    root!.classList.toggle('route-mode', routeMode);
    for (const n of nodes) {
      n.g.classList.toggle('shown', routeMode ? routeIds.has(n.id) || n.first <= s.time : n.first <= s.time);
      n.g.classList.toggle('active', routeMode ? routeIds.has(n.id) : s.companies.has(n.id) || s.newItems.some(i => i.from_node === n.id || i.to_node === n.id));
    }
    for (const e of edges) {
      const seen = t(e.item.first_seen) <= s.time;
      const isNew = s.newItems.includes(e.item);
      e.g.classList.toggle('shown', seen);
      if (isNew && !e.g.classList.contains('new') && !reduced) {
        const L = e.path.getTotalLength();
        e.path.style.strokeDasharray = `${L}`;
        e.path.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 900, easing: 'ease-out' })
          .finished.then(() => { e.path.style.strokeDasharray = ''; }, () => {});
      }
      e.g.classList.toggle('new', isNew);
      e.path.setAttribute('marker-end', isNew ? 'url(#ar-arrow-new)' : 'url(#ar-arrow)');
    }
    applyView();
    panToActive(routeMode);
    now.style.left = `calc(150px + (100% - 150px) * ${Math.min(1, Math.max(0, xPct(s.time) / 100))})`;
    count.textContent = `${step + 1} / ${m.steps.length}`;
    edges.forEach(e => e.g.classList.remove('selected'));
    if (view === 'market' && !routeMode) showMarket(); else drawer.hidden = true;
    if (routeMode) { renderRoute(); return; }

    const meta = s.kind === 'prior' ? `Before ${hhmm(m.priorCut + 5 * 60_000)} UTC` : `${agent(s.book)} · ${hhmm(s.time)} UTC`;
    const summary = SUMMARY[s.key] ?? '';
    const byType = (ty: string) => s.newItems.filter(i => i.type === ty).length;
    const bridges = s.newItems.filter(i => m.bridges.has(i.id));
    const challengedItems = trace.graph.items.filter(i => i.evidence.some(ev => s.records.some(r => r.id === ev.record_id) && ev.stance !== 'supports'));
    const recList = s.kind === 'prior' ? m.prior : s.records;
    const pending = recList.filter(r => !r.in_graph);
    const companies = [...s.companies].map(c => companyShort.get(c)).filter(Boolean) as string[];
    const changes: string[] = [];
    if (s.kind === 'prior') changes.push(`${plural(m.steps[0].newItems.length, 'relationship')} already in the network, each holding its quotes.`);
    else {
      if (byType('mechanism')) changes.push(`${plural(byType('mechanism'), 'new economic development')} linked`);
      if (byType('sensitivity')) changes.push(`${plural(byType('sensitivity'), 'new company exposure')}`);
      if (bridges.length) changes.push(`<b>${plural(bridges.length, 'connection')} to earlier research</b>, made by a different agent`);
      if (challengedItems.length) changes.push(`${plural(challengedItems.length, 'existing relationship')} challenged by new evidence`);
      if (companies.length) changes.push(`Linked to ${esc(companies.join(', '))}`);
      if (pending.length) changes.push(`<span class="ax-wait">${plural(pending.length, 'record')} not yet translated into relationships when this snapshot was taken</span>`);
    }
    card.innerHTML = `
      <p class="ar-meta">${esc(meta)} · <span>${esc(s.label)}</span></p>
      <p class="ax-headline">${esc(summary)}</p>
      <p class="ax-tag">Our summary${s.text ? ' · <button type="button" class="ax-own">an extract in the agent’s own words</button>' : ''}</p>
      ${s.text ? `<p class="ax-own-text" hidden>${esc(s.text)}</p>` : ''}
      ${changes.length ? `<p class="ar-sub">What changed in Atlas</p><ul class="ax-changes">${changes.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
      ${bridges.length ? `<p class="ar-sub">Earlier research reused</p><ul class="ar-bridges">${bridges.map(b => `<li><button type="button" data-item="${b.id}">${esc(label(b.from_node))} → ${esc(label(b.to_node))}</button></li>`).join('')}</ul>` : ''}
      ${recList.length ? `<p class="ar-sub">Research ${s.kind === 'prior' ? 'written earlier' : 'written in this step'}</p><ul class="ar-records">${recList.map(r =>
        `<li><button type="button" data-rec="${r.id}"><span>${hhmm(t(r.created_at))} · ${esc(agent(r.book))}${r.in_graph ? ' · <b>open with its passages</b>' : ''}</span>${esc(truncate(recTitle(r), 90))}</button></li>`).join('')}</ul>` : ''}`;
    card.querySelector('.ax-own')?.addEventListener('click', () => {
      stopAuto();
      const p = card.querySelector<HTMLElement>('.ax-own-text')!;
      p.hidden = !p.hidden;
    });
    wire(card);
  }

  function renderRoute() {
    const recs = Object.values(nav.records);
    const agents = new Set(recs.map(r => r.agent));
    const first = recs.map(r => r.created_at).sort()[0];
    card.innerHTML = `
      <p class="ar-meta">A route through the result · <span>${esc(cur().label)}</span></p>
      <div class="ab-term" aria-label="Command that an agent can type"><span class="ab-prompt">agent $</span> network causes Amkor</div>
      <p class="ax-headline">One command reaches <b>${recs.length} research records</b> by <b>${agents.size} agents</b>, written over ${Math.round((Date.parse('2026-12-16T09:59:00Z') - Date.parse(first)) / 3600_000)} hours. No record has to be opened to get this route.</p>
      <p class="ax-tag">StockAtlas’s own command, run on a snapshot of the network</p>
      <ul class="ab-legend ab-status"><li><i class="observed"></i>observed</li><li><i class="reported"></i>reported</li><li><i class="inferred"></i>inferred</li><li><i class="hypothesis"></i>hypothesis</li></ul>
      <div class="ax-rdetail"></div>`;
    const oldest = (s: NavStep) => Math.min(...s.evidence.map(e => Date.parse(nav.records[e.record]?.created_at ?? '2100-01-01')));
    const far = [...nav.steps].filter(s => idByLabel.has(s.from)).sort((a, b) => oldest(a) - oldest(b))[0];
    if (far) showRouteStep(far);
  }

  function showRouteStep(s: NavStep) {
    stopAuto();
    routes.forEach(r => r.g.classList.toggle('sel', r.s === s));
    const detail = card.querySelector<HTMLElement>('.ax-rdetail');
    if (!detail) return;
    detail.innerHTML = `<p class="ar-sub">${esc(s.id)} · ${esc(s.status)} · ${esc(KIND[s.type] ?? s.type)}</p>
      <p class="ab-step-line">${esc(label(idByLabel.get(s.from)!))} <b>→</b> ${esc(label(idByLabel.get(s.to)!))}</p>
      <p class="ab-step-eff">When ${esc(s.from_change)}: ${esc(s.effect)}</p>
      ${s.when ? `<p class="ab-step-when"><span>Holds when</span> ${esc(s.when)}</p>` : ''}
      <ul class="ab-step-recs">${s.evidence.filter((e, i, all) => all.findIndex(x => x.record === e.record) === i).map(e => {
        const r = nav.records[e.record];
        const inTrace = recById.has(e.record);
        return r ? `<li>${inTrace ? `<button type="button" data-rec="${e.record}">` : '<div>'}<span>${esc(e.record)} · ${esc(r.agent === 'Trader' ? 'Investor' : r.agent)} · ${dayTime(r.created_at)} · ${esc(e.stance)}</span>${esc(r.topic.replace(/^sym:/, 'Synthesis · '))}${inTrace ? '</button>' : '</div>'}</li>` : '';
      }).join('')}</ul>
      <p class="ax-hint">Select any gold line on the map to see what it rests on.</p>`;
    wire(detail);
  }

  const NOTES: Record<string, string> = {
    all: '',
    mechanism: 'Economic developments only: how one change in the economy drives another.',
    sensitivity: 'Company exposures only: how each development reaches particular companies.',
    activity: `Where these companies sit in the economy: 22 activities from the StockAtlas map of ${'{N}'} companies. Advanced packaging joins TSMC, ASE, Amkor and ChipMOS, which usually sit in different sectors.`,
    market: 'The same companies, coloured by how their shares moved against the S&P 500. Only companies in the exported activity groups have figures.',
  };
  function applyView() {
    const routeMode = cur().kind === 'route';
    const v = routeMode ? 'all' : view;
    svg.dataset.persp = v;
    root!.classList.toggle('market-mode', v === 'market');
    root!.querySelector('.ax-viewnote')!.textContent = routeMode ? '' : NOTES[v].replace('{N}', eco.universe.companies.toLocaleString());
    paintMarket(v === 'market');
    if (v === 'all' || v === 'activity' || v === 'market') { nodes.forEach(n => n.g.classList.remove('off')); return; }
    const used = new Set<string>();
    for (const e of edges) if (e.item.type === view && e.g.classList.contains('shown')) { used.add(e.item.from_node); used.add(e.item.to_node); }
    for (const n of nodes) n.g.classList.toggle('off', !used.has(n.id) && !n.id.startsWith('sym:'));
  }
  root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.view!;
    root!.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    stopAuto();
    if (cur().kind === 'route') go(m.steps.length - 2);
    applyView();
    if (view === 'market') showMarket(); else drawer.hidden = true;
  }));

  // ---------- evidence drawer ----------
  function sourcesHtml(r: Rec) {
    if (!r.sources.length) return '';
    return `<ul class="ar-sources">${r.sources.slice(0, 6).map(s =>
      `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a>${s.published ? ` <span>${esc(s.published.slice(0, 10))}</span>` : ''}</li>`).join('')}${r.sources.length > 6 ? `<li class="more">+ ${r.sources.length - 6} more sources</li>` : ''}</ul>`;
  }
  function showItem(it: Item) {
    edges.forEach(e => e.g.classList.toggle('selected', e.item === it));
    const parts = [it.from_change && `When ${it.from_change}`, it.effect].filter(Boolean).join(': ');
    const evs = it.evidence.filter(ev => knownAt(ev.record_id));
    drawer.hidden = false;
    drawer.innerHTML = `
      <button type="button" class="ax-close" aria-label="Close">×</button>
      <p class="ar-drawer-kind">${KIND[it.type] ?? it.type}${m.bridges.has(it.id) ? ' · joins earlier research' : ''}</p>
      <p class="ar-rel"><button type="button" data-node="${esc(it.from_node)}">${esc(fullLabel(it.from_node))}</button> <span>→</span> <button type="button" data-node="${esc(it.to_node)}">${esc(fullLabel(it.to_node))}</button></p>
      ${parts ? `<p class="ar-effect">${esc(parts)}</p>` : ''}
      ${it.circumstances ? `<p class="ar-cond"><span>Holds when</span> ${esc(it.circumstances)}</p>` : ''}
      ${evs.map(ev => {
        const r = recById.get(ev.record_id);
        return `<div class="ar-ev ${esc(ev.stance)}"><p class="ar-stance">${esc(ev.stance)}</p><blockquote>${esc(ev.quote)}</blockquote>
          ${r ? `<p class="ar-ev-meta"><button type="button" data-rec="${r.id}">${r.id} · ${esc(agent(r.book))} · ${hhmm(t(r.created_at))} · see the passages</button></p>${sourcesHtml(r)}` : ''}</div>`;
      }).join('')}
      ${evs.length < it.evidence.length ? `<p class="ax-hint">${plural(it.evidence.length - evs.length, 'more quote')} from research written later.</p>` : ''}`;
    wire(drawer);
  }
  function showNode(id: string) {
    const rel = trace.graph.items.filter(i => (i.from_node === id || i.to_node === id) && t(i.first_seen) <= cur().time);
    const recs = m.records.filter(r => r.links.some(l => l.entity === id) && t(r.created_at) <= cur().time);
    drawer.hidden = false;
    drawer.innerHTML = `
      <button type="button" class="ax-close" aria-label="Close">×</button>
      <p class="ar-drawer-kind">${id.startsWith('sym:') ? 'Company' : id.startsWith('ext:') ? 'From earlier days' : m.nodeById.get(id)?.kind === 'driver' ? 'Economic driver' : 'Economic development'}</p>
      <p class="ar-rel">${esc(fullLabel(id))}</p>
      ${rel.length ? `<p class="ar-sub">Relationships known at this point</p><ul class="ar-list">${rel.map(i => `<li><button type="button" data-item="${i.id}">${esc(label(i.from_node))} → ${esc(label(i.to_node))} <span>${plural(i.evidence.length, 'quote')}</span></button></li>`).join('')}</ul>` : ''}
      ${recs.length ? `<p class="ar-sub">Research records</p><ul class="ar-list">${recs.map(r => `<li><button type="button" data-rec="${r.id}">${hhmm(t(r.created_at))} · ${esc(truncate(recTitle(r), 70))}</button></li>`).join('')}</ul>` : ''}`;
    wire(drawer);
  }
  function wire(scope: HTMLElement, scroll = true) {
    scope.querySelectorAll<HTMLButtonElement>('[data-item]').forEach(b => b.addEventListener('click', () => { stopAuto(); showItem(trace.graph.items.find(i => i.id === b.dataset.item)!); }));
    scope.querySelectorAll<HTMLButtonElement>('[data-rec]').forEach(b => b.addEventListener('click', () => { stopAuto(); openReader(recById.get(b.dataset.rec!)!); }));
    scope.querySelectorAll<HTMLButtonElement>('[data-node]').forEach(b => b.addEventListener('click', () => showNode(b.dataset.node!)));
    scope.querySelector('.ax-close')?.addEventListener('click', () => { drawer.hidden = true; edges.forEach(e => e.g.classList.remove('selected')); });
    if (scope === drawer && scroll) drawer.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }

  // ---------- reader: a record with the passages the network rests on ----------
  function openReader(rec: Rec) {
    stopAuto();
    const recTime = t(rec.created_at);
    const items = trace.graph.items.filter(i => i.evidence.some(e => e.record_id === rec.id)).map(i => {
      const mine = i.evidence.filter(e => e.record_id === rec.id);
      const others = i.evidence.filter(e => e.record_id !== rec.id).map(e => recById.get(e.record_id)).filter(Boolean) as Rec[];
      const isNew = t(i.first_seen) >= recTime - 60_000 && others.every(o => t(o.created_at) >= recTime);
      return { ...i, mine, isNew, challenges: mine.some(e => e.stance !== 'supports') };
    }).sort((a, b) => Number(b.isNew) - Number(a.isNew));
    const quotes = [...new Set(items.flatMap(i => i.mine.map(e => e.quote)))];
    const text = rec.text;
    const marks: { s: number; e: number; q: number; cls: string }[] = [];
    quotes.forEach((q, qi) => {
      const s = text.indexOf(q);
      if (s < 0) return;
      const cls = items.some(i => i.mine.some(e => e.quote === q && e.stance !== 'supports')) ? 'complicates' : 'supports';
      marks.push({ s, e: s + q.length, q: qi, cls });
    });
    const cuts = [...new Set([0, text.length, ...marks.flatMap(x => [x.s, x.e])])].sort((a, b) => a - b);
    let html = '';
    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      const hit = marks.find(x => x.s <= a && x.e >= b);
      const seg = esc(text.slice(a, b)).replace(/\n/g, '<br>');
      html += hit ? `<mark class="${hit.cls}" data-q="${hit.q}">${seg}</mark>` : seg;
    }
    reader.hidden = false;
    reader.innerHTML = `
      <div class="ax-reader-bar"><button type="button" class="ax-back">← Back to the map</button><span>${rec.in_graph ? `${plural(items.length, 'relationship')} rest on passages in this record` : 'Not yet translated into relationships when this snapshot was taken'}</span></div>
      <div class="ax-reader-body marked">
        <div class="ab-doc">
          <p class="ab-doc-meta">${rec.id} · ${esc(agent(rec.book))} · 16 Dec 2026, ${hhmm(recTime)} UTC · ${rec.text ? 'the passages the network quotes' : 'title only'}</p>
          <h4>${esc(recTitle(rec))}</h4>
          <div class="ab-doc-text">${html || '<p class="ax-hint">The full text of this record is not published.</p>'}</div>
          ${rec.sources.length ? `<p class="ab-doc-sources">${plural(rec.sources.length, 'source')}: ${rec.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc((s.title || s.url).slice(0, 60))}</a>`).join(' · ')}</p>` : ''}
        </div>
        <div class="ax-reader-side">${items.length ? `
          <p class="ab-sub">What the knowledge translator recorded from it</p>
          <ul class="ab-rels">${items.map(i => `
            <li class="${i.isNew ? 'new' : 'old'} ${i.challenges ? 'challenge' : ''}" data-ri="${i.id}">
              <span class="ab-rel-kind">${KIND[i.type] ?? i.type} · ${i.isNew ? 'new' : 'more evidence'}${i.challenges ? ' · challenged' : ''}</span>
              <span class="ab-rel-line">${esc(label(i.from_node))} <b>→</b> ${esc(label(i.to_node))}</span>
              <span class="ab-rel-q">${plural(i.mine.length, 'quote')}</span>
            </li>`).join('')}</ul>
          <p class="ax-hint">Hover a relationship to light the words it rests on. Gold passages support it; dashed ones complicate it.</p>` :
          `<p class="ax-hint">Records written after 10:00 had not been processed when this snapshot was taken. The new knowledge builder replaces this step; its first full run comes next.</p>`}
        </div>
      </div>`;
    reader.querySelector('.ax-back')!.addEventListener('click', () => { reader.hidden = true; });
    const docEl = reader.querySelector<HTMLElement>('.ab-doc')!;
    reader.querySelectorAll<HTMLElement>('[data-ri]').forEach(li => {
      const it = items.find(i => i.id === li.dataset.ri)!;
      const qs = it.mine.map(e => String(quotes.indexOf(e.quote)));
      const on = (v: boolean) => reader.querySelectorAll<HTMLElement>('mark').forEach(mk => mk.classList.toggle('lit', v && qs.includes(mk.dataset.q!)));
      li.addEventListener('mouseenter', () => {
        on(true);
        const mk = reader.querySelector<HTMLElement>(`mark[data-q="${qs[0]}"]`);
        if (mk) docEl.scrollTo({ top: mk.offsetTop - docEl.offsetTop - 80, behavior: reduced ? 'auto' : 'smooth' });
      });
      li.addEventListener('mouseleave', () => on(false));
    });
    reader.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }

  // ---------- controls ----------
  const go = (i: number) => { step = Math.max(0, Math.min(m.steps.length - 1, i)); reader.hidden = true; render(); };
  function stopAuto() { if (timer) { clearInterval(timer); clearTimeout(timer); timer = 0; } playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Play'); }
  // Plays in a loop: after the last step (the next agent's walk) it returns to the first.
  const advance = () => go(step >= m.steps.length - 1 ? 0 : step + 1);
  function startAuto(firstDelay = 0) {
    playBtn.textContent = '❚❚'; playBtn.setAttribute('aria-label', 'Pause');
    const loop = () => { timer = window.setInterval(advance, 7000); };
    if (firstDelay) timer = window.setTimeout(() => { advance(); loop(); }, firstDelay);
    else { advance(); loop(); }
  }
  root.querySelector('[data-act=prev]')!.addEventListener('click', () => { stopAuto(); go(step - 1); });
  root.querySelector('[data-act=next]')!.addEventListener('click', () => { stopAuto(); go(step + 1); });
  playBtn.addEventListener('click', () => (timer ? stopAuto() : startAuto()));
  root.addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest('.ar-drawer, .ax-reader')) return;
    if (e.key === 'ArrowRight') { stopAuto(); go(step + 1); }
    if (e.key === 'ArrowLeft') { stopAuto(); go(step - 1); }
  });

  // Opens on the finished picture (the next agent's walk), then loops through the day from the start.
  go(m.steps.length - 1);
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { io.disconnect(); if (!timer && step === m.steps.length - 1) startAuto(3500); }
    }, { threshold: 0.5 });
    io.observe(root);
  }
  (window as unknown as { __atlas: unknown }).__atlas = { go, steps: m.steps.length, open: (id: string) => openReader(recById.get(id)!) };
}

init();
