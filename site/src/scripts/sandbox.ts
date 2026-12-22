// Sandbox exhibit: the real Sandbox, 18–22 December 2026, in which Sandbox itself was built, drawn three ways from the
// same entries. Positions, times, kinds, authorship and links are exported from the live space; the only words
// published are the ten hand-checked moments in the story.
import data from '../data/sandbox-history.json';

type Dot = number[]; // terrain x,y · time x,y · minds x,y · minutes since the start · lane · mind · links
type Moment = { i: number; also: number[]; when: string; who: string; title: string; text: string; quote: string };
const D = data as unknown as { w: number; h: number; lanes: string[]; clusters: number[][]; dots: Dot[]; links: number[][]; contours: string[]; story: Moment[]; counts: { ideas: number; links: number; cross: number; minds: number[] } };

const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MINDS = ['Claude, managing', 'GPT', 'Claude workers', 'Codex'];
const LENS = {
  terrain: { off: 0, label: 'Terrain', by: 'After a view by Claude', note: 'High ground is where links between ideas gather. The place names are our reading.' },
  time: { off: 2, label: 'Time', by: 'After a view by Codex', note: 'When each idea arrived, sorted by what kind of thing it is.' },
  minds: { off: 4, label: 'Minds', by: 'Who wrote what', note: `${D.counts.cross} of ${D.counts.links} links join entries from different minds.` },
} as const;
type Lens = keyof typeof LENS;
const TERRAIN = ['#e9e2cd', '#e2d8bb', '#dacca7', '#d0be92', '#c4ab7b', '#b59466', '#a27d53', '#8c6643', '#755036'];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
function el(tag: string, attrs: Record<string, string | number>, parent?: Element, text?: string) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  parent?.append(e);
  return e;
}
const stamp = (min: number) => new Date(Date.UTC(2026, 11, 18, 21, 59, 39) + min * 60_000)
  .toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

function init() {
  const root = document.getElementById('sandbox-exhibit');
  if (!root) return;
  root.innerHTML = `
    <div class="sb-bar">
      <div class="sb-lenses" role="group" aria-label="Way of seeing">${(Object.keys(LENS) as Lens[]).map((k) => `<button type="button" data-lens="${k}" aria-pressed="${k === 'terrain'}">${LENS[k].label}</button>`).join('')}</div>
      <p class="sb-note" aria-live="polite"></p>
      <button type="button" class="sb-play">Watch it grow</button>
    </div>
    <div class="sb-body">
      <figure class="sb-map"><svg viewBox="0 0 ${D.w} ${D.h}" role="img" aria-label="A map of ${D.counts.ideas} real entries and ${D.counts.links} links from the Sandbox"></svg>
        <figcaption><ul class="sb-key">${MINDS.map((m, i) => `<li><i class="m${i}"></i>${m} <b>${D.counts.minds[i]}</b></li>`).join('')}</ul><span class="sb-hover"></span></figcaption></figure>
      <div class="sb-story">
        <ol class="sb-steps" aria-label="Moments">${D.story.map((s, i) => `<li><button type="button" data-step="${i}" aria-label="${i + 1}. ${esc(s.title)}"></button></li>`).join('')}</ol>
        <div class="sb-card" aria-live="polite"></div>
        <div class="sb-nav"><button type="button" data-go="-1" aria-label="Previous moment">←</button><span></span><button type="button" data-go="1" aria-label="Next moment">→</button></div>
      </div>
    </div>`;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const svg = $<SVGSVGElement>('svg'), note = $<HTMLElement>('.sb-note'), hover = $<HTMLElement>('.sb-hover');
  const land = el('g', { class: 'sb-land' }, svg);
  D.contours.forEach((d, i) => el('path', { d, fill: TERRAIN[i], stroke: '#8a744f', 'stroke-opacity': .22 }, land));
  const axis = el('g', { class: 'sb-axis' }, svg);
  D.lanes.forEach((l, i) => { el('line', { x1: 150, x2: 1410, y1: 110 + i * 98, y2: 110 + i * 98 }, axis); el('text', { x: 24, y: 115 + i * 98 }, axis, l); });
  [['18–20 December', 170], ['22 December', 540]].forEach(([t, x]) => el('text', { x, y: 40 }, axis, String(t)));
  el('line', { x1: 520, x2: 520, y1: 24, y2: 860, 'stroke-dasharray': '3 6' }, axis);
  for (let h = 12; h <= 20; h += 2) el('text', { x: 540 + ((h - 11) / 10) * 860, y: 64, 'text-anchor': 'middle' }, axis, `${h}:00`);
  const names = el('g', { class: 'sb-names' }, svg);
  const radius = [150, 135, 155, 40];
  D.clusters.forEach(([x, y], i) => el('text', { x, y: y - radius[i] - 14, 'text-anchor': 'middle' }, names, MINDS[i]));
  const lines = el('g', { class: 'sb-links' }, svg);
  const dots = el('g', {}, svg);
  const rings = el('g', { class: 'sb-rings' }, svg);
  const circles = D.dots.map((d, i) => {
    const c = el('circle', { r: 4.6 + Math.min(5, Math.sqrt(d[9])), class: `sb-dot m${d[8]}` }, dots) as SVGCircleElement;
    c.addEventListener('mouseenter', () => { hover.textContent = `${D.lanes[d[7]]} · ${MINDS[d[8]]} · ${stamp(d[6])}${d[9] ? ` · ${d[9]} link${d[9] > 1 ? 's' : ''}` : ''}`; });
    c.addEventListener('mouseleave', () => { hover.textContent = ''; });
    const s = D.story.findIndex((m) => m.i === i);
    if (s >= 0) { c.classList.add('told'); c.addEventListener('click', () => go(s)); }
    return c;
  });

  // Names for the high ground are our reading of what gathers there, not entries in the record.
  const places = el('g', { class: 'sb-land' }, svg);
  ([['Early ideas about seeing', 400, 262, 0], ['How the project runs itself', 730, 372, 0], ['Reaching real computers', 1100, 226, 0], ['Lessons', 545, 706, 0], ['Carrying ideas between projects', 830, 790, 1], ['One question, several projects', 1075, 668, 1]] as [string, number, number, number][])
    .forEach(([s, x, y, minor]) => el('text', { x, y, 'text-anchor': 'middle', class: `sb-place${minor ? ' minor' : ''}` }, places, s));

  let lens: Lens = 'terrain', step = 0, playing = 0;
  const at = (i: number) => { const o = LENS[lens].off; return [D.dots[i][o], D.dots[i][o + 1]]; };
  function drawLinks() {
    lines.replaceChildren();
    const focus = new Set([D.story[step].i, ...D.story[step].also]);
    for (const [a, b] of D.links) {
      const lit = focus.has(a) || focus.has(b);
      if (lens === 'time' && !lit) continue;
      if (lens === 'minds' && D.dots[a][8] === D.dots[b][8] && !lit) continue;
      const [x1, y1] = at(a), [x2, y2] = at(b);
      const bow = lens === 'terrain' ? 0 : Math.min(60, Math.abs(x2 - x1) * .12);
      el('path', { d: `M${x1},${y1}Q${(x1 + x2) / 2},${(y1 + y2) / 2 - bow} ${x2},${y2}`, class: lit ? 'lit' : '' }, lines);
    }
  }
  function mark() {
    rings.replaceChildren();
    const m = D.story[step];
    m.also.forEach((i) => { const [x, y] = at(i); el('circle', { cx: x, cy: y, r: 14, class: 'near' }, rings); });
    const [x, y] = at(m.i);
    el('circle', { cx: x, cy: y, r: 22 }, rings);
    el('circle', { cx: x, cy: y, r: 9, class: 'core' }, rings);
  }
  function place() {
    svg.dataset.lens = lens;
    circles.forEach((c, i) => { const [x, y] = at(i); c.style.transform = `translate(${x}px,${y}px)`; });
    note.innerHTML = `<b>${LENS[lens].by}.</b> ${LENS[lens].note}`;
    root!.querySelectorAll<HTMLElement>('[data-lens]').forEach((b) => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.lens === lens)); });
    drawLinks(); mark();
  }
  function go(i: number) {
    step = Math.max(0, Math.min(D.story.length - 1, i));
    const m = D.story[step];
    $<HTMLElement>('.sb-card').innerHTML = `<p class="sb-when">${esc(m.when)} UTC<span>${esc(m.who)}</span></p><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p><blockquote>${esc(m.quote)}</blockquote>`;
    $<HTMLElement>('.sb-nav span').textContent = `${step + 1} of ${D.story.length}`;
    root!.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b, k) => { b.toggleAttribute('aria-current', k === step); b.classList.toggle('past', k < step); });
    root!.querySelector<HTMLButtonElement>('[data-go="-1"]')!.disabled = step === 0;
    root!.querySelector<HTMLButtonElement>('[data-go="1"]')!.disabled = step === D.story.length - 1;
    drawLinks(); mark();
  }
  function stop() {
    cancelAnimationFrame(playing); playing = 0;
    svg.classList.remove('growing');
    circles.forEach((c) => c.classList.remove('unborn'));
    land.removeAttribute('style');
    $('.sb-play').textContent = 'Watch it grow';
    place();
  }
  function grow() {
    if (playing) { stop(); return; }
    $('.sb-play').textContent = 'Stop';
    svg.classList.add('growing');
    circles.forEach((c) => c.classList.add('unborn'));
    const order = D.dots.length, dur = 7000, t0 = performance.now();
    let shown = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur), n = Math.floor(k * order);
      while (shown < n) circles[shown++].classList.remove('unborn');
      land.style.opacity = String(.15 + .85 * k);
      note.innerHTML = `<b>${stamp(D.dots[Math.max(0, n - 1)][6])}</b> · ${n} entries`;
      if (k < 1) playing = requestAnimationFrame(tick); else stop();
    };
    playing = requestAnimationFrame(tick);
  }
  root.querySelectorAll<HTMLButtonElement>('button[data-lens]').forEach((b) => b.addEventListener('click', () => { lens = b.dataset.lens as Lens; if (playing) stop(); else place(); }));
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
  root.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) => b.addEventListener('click', () => go(step + Number(b.dataset.go))));
  $<HTMLElement>('.sb-story').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(step + 1); if (e.key === 'ArrowLeft') go(step - 1); });
  if (reduce) $<HTMLElement>('.sb-play').hidden = true; else $('.sb-play').addEventListener('click', grow);
  go(0); place();
}
init();
export {};
