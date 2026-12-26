// Hero: the Minds view of the Sandbox exhibit, growing on a loop. The same dated public export, places, colours and
// order as the exhibit further down. Reduced motion shows the finished network, still.
import SB from '../data/worlds/sandbox.json';

const NS = 'http://www.w3.org/2000/svg';
const GROW = 13000, HOLD = 3500, FADE = 900, BOX = [276, 92, 1090, 726]; // ms; and the part of the exhibit's map in view
function el(tag: string, attrs: Record<string, string | number>, parent: Element) {
  const e = document.createElementNS(NS, tag) as SVGElement;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent.append(e);
  return e;
}

function hero() {
  const host = document.getElementById('hero-graph');
  if (!host) return;
  const P = SB.places, N = P.length, at = (i: number) => P[i].minds, near = P.map(() => 0);
  SB.links.forEach(([p, q]) => { near[p]++; near[q]++; });
  const svg = el('svg', { viewBox: BOX.join(' '), role: 'img', 'aria-label': `A network of ${N} real entries and the links between them, gathered in ${SB.minds.length} groups: ${SB.minds.map((m) => m.replace(',', '')).join(', ')}.` }, host);
  const all = el('g', { class: 'hm' }, svg), lines = el('g', { class: 'hm-lines' }, all), dots = el('g', {}, all), names = el('g', {}, all);

  // Everything is drawn once and waits for its step: an entry for its turn, a link for the moment it was made
  const steps: Element[][] = Array.from({ length: N + 1 }, () => []);
  for (const [p, q, t] of SB.links) {
    const [x1, y1] = at(p), [x2, y2] = at(q), made = P.findIndex((e) => e.t >= t);
    const line = el('path', { class: `s${P[Math.max(p, q)].m}`, d: `M${x1},${y1}Q${(x1 + x2) / 2},${(y1 + y2) / 2 - Math.min(60, Math.abs(x2 - x1) * .12)} ${x2},${y2}` }, lines);
    steps[Math.max(p + 1, q + 1, made < 0 ? N : made + 1)].push(line);
  }
  P.forEach((p, i) => steps[i + 1].push(el('circle', { cx: at(i)[0], cy: at(i)[1], r: (p.title ? 7.2 : 5) + Math.min(6, Math.sqrt(near[i]) * 1.2), class: `hm-dot m${p.m}${p.title ? ' open' : ''}` }, dots)));
  SB.minds.forEach((name, m) => {
    const mine = P.map((_, i) => i).filter((i) => P[i].m === m), y = Math.min(...mine.map((i) => at(i)[1])) - 24;
    const x = SB.clusters[m][0], edge = x > 1300, label = el('text', { x: edge ? BOX[0] + BOX[2] : x, y, class: `hm-name${edge ? ' edge' : ''}` }, names); // the one by the edge ends there, so it is never cut
    label.textContent = name; steps[mine[0] + 1].push(label);
  });

  // Names keep a readable size however small the picture is
  const fit = () => { const w = svg.clientWidth; if (w) names.style.fontSize = `${Math.max(12.5, Math.min(15, w / 38)) * BOX[2] / w}px`; };
  new ResizeObserver(fit).observe(svg);

  let shown = 0;
  const show = (k: number) => { while (shown < k) steps[++shown].forEach((e) => e.classList.add('on')); while (shown > k) steps[shown--].forEach((e) => e.classList.remove('on')); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { show(N); return; }

  let clock = 0, prev = 0, frame = 0, seen = false, paused = false;
  const tick = (now: number) => {
    clock += Math.max(0, Math.min(100, now - prev)); prev = now;
    if (clock >= GROW + HOLD + FADE) { clock = 0; show(0); }
    show(Math.min(N, Math.round(clock / GROW * N)));
    all.classList.toggle('out', clock > GROW + HOLD);
    frame = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(frame); if (seen && !paused) { prev = performance.now(); frame = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(svg);

  // Movement that never ends needs a way to stop it: click the picture, or tab to this button, which shows only then
  const stop = document.createElement('button');
  stop.type = 'button'; stop.className = 'hm-stop'; stop.textContent = 'Pause animation';
  const toggle = () => { paused = !paused; if (paused && clock > GROW + HOLD) { clock = GROW + HOLD; all.classList.remove('out'); } stop.textContent = paused ? 'Play animation' : 'Pause animation'; run(); };
  stop.addEventListener('click', toggle); svg.addEventListener('click', toggle); host.append(stop);
}
hero();
