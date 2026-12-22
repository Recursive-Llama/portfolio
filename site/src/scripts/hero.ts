// Hero: research that becomes the map. An excerpt from a real StockAtlas record (16 Dec 2026);
// three of its passages light up in turn and each becomes a relationship the knowledge network recorded
// from it. Plays once; reduced motion shows the finished frame.
const SVGNS = 'http://www.w3.org/2000/svg';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}

// Map: a descending staircase so each label has its own line. viewBox 460 x 200.
const NODES = [
  { label: 'Advanced packaging demand', x: 14, y: 22 },
  { label: 'Semiconductor capex', x: 120, y: 74 },
  { label: 'Cash after investment', x: 226, y: 126 },
  { label: 'Amkor', x: 332, y: 178, company: true },
];

function hero() {
  const host = document.getElementById('hero-graph');
  if (!host) return;
  host.innerHTML = `
    <div class="hx">
      <div class="hx-doc" aria-hidden="true">
        <p class="hx-meta">From a research record · Economic researcher · 16 Dec 2026, 09:59 UTC</p>
        <p>… Fitch expects ASE LEAP demand to remain materially above capacity through at least 2027 … <mark data-i="0">This is strong evidence of a current bottleneck and investment response, not evidence of overbuild.</mark></p>
        <p>… <mark data-i="1">Amkor’s nine-month CFO was US$868m against US$1.237bn capex, giving reported free cash flow of -US$319m.</mark> <mark data-i="2">The filing says capex is generally made ahead of expected revenue and without firm customer commitments</mark> …</p>
      </div>
      <div class="hx-map"></div>
      <svg class="hx-links" aria-hidden="true"></svg>
      <p class="hx-cap">A real research record, and three of the relationships Atlas recorded from it. Each one keeps the passage it rests on.</p>
      <button type="button" class="hx-replay" aria-label="Play the animation again">↺ replay</button>
    </div>`;
  const root = host.querySelector<HTMLElement>('.hx')!;
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'A passage from a research record becomes a chain in the Atlas knowledge network: advanced packaging demand drives semiconductor capex, which lowers cash after investment at Amkor.');

  const map = el('svg', { viewBox: '0 0 460 200', class: 'hx-svg' }, host.querySelector('.hx-map')!);
  const defs = el('defs', {}, map);
  const mk = el('marker', { id: 'hx-arrow', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
  el('path', { d: 'M0,1 L7,4 L0,7 z', class: 'hx-head' }, mk);

  const edges = NODES.slice(1).map((b, i) => {
    const a = NODES[i];
    const d = `M${a.x + 5},${a.y + 6} C${a.x + 5},${b.y} ${b.x - 40},${b.y} ${b.x - 9},${b.y}`;
    return el('path', { d, class: 'hx-edge', 'marker-end': 'url(#hx-arrow)' }, map) as SVGPathElement;
  });
  const nodes = NODES.map(n => {
    const g = el('g', { class: `hx-node${n.company ? ' company' : ''}`, transform: `translate(${n.x},${n.y})` }, map);
    el('circle', { r: n.company ? 5.5 : 4.5 }, g);
    el('text', { x: 12, y: 4.5 }, g).textContent = n.label;
    return g;
  });
  const marks = [...root.querySelectorAll<HTMLElement>('mark')];
  const links = root.querySelector<SVGSVGElement>('.hx-links')!;
  const doc = root.querySelector<HTMLElement>('.hx-doc')!;
  const cap = root.querySelector<HTMLElement>('.hx-cap')!;
  const replay = root.querySelector<HTMLButtonElement>('.hx-replay')!;

  const finish = () => {
    edges.forEach(e => e.setAttribute('marker-end', 'url(#hx-arrow)'));
    marks.forEach(m => m.classList.add('on'));
    nodes.forEach(n => n.setAttribute('opacity', '1'));
    edges.forEach(e => { e.style.strokeDasharray = ''; e.style.strokeDashoffset = ''; });
    doc.classList.add('settled');
    cap.classList.add('on');
  };

  let running: Animation[] = [];
  function play() {
    running.forEach(a => a.cancel());
    running = [];
    links.innerHTML = '';
    marks.forEach(m => m.classList.remove('on'));
    doc.classList.remove('settled');
    cap.classList.remove('on');
    replay.classList.remove('on');
    nodes.forEach(n => n.setAttribute('opacity', '0'));
    const box = root.getBoundingClientRect();
    links.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const mapBox = map.getBoundingClientRect();
    const scale = mapBox.width / 460;
    const fade = (g: Element, delay: number) => running.push((g as SVGGElement).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay, fill: 'forwards', easing: 'ease-out' }));
    fade(nodes[0], 300);

    edges.forEach((edge, i) => {
      const t0 = 700 + i * 1600;
      const mark = marks[i];
      setTimeout(() => mark.classList.add('on'), t0);
      // A thread from the passage to where its relationship will be drawn.
      const mb = mark.getClientRects()[mark.getClientRects().length - 1] ?? mark.getBoundingClientRect();
      const L = edge.getTotalLength();
      const mid = edge.getPointAtLength(L / 2);
      const x1 = mb.right - box.left - 6, y1 = mb.bottom - box.top;
      const x2 = mapBox.left - box.left + mid.x * scale, y2 = mapBox.top - box.top + mid.y * scale;
      const thread = el('path', { d: `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2 - 20} ${x2},${y2}`, class: 'hx-thread' }, links) as SVGPathElement;
      const TL = thread.getTotalLength();
      thread.style.strokeDasharray = `${TL}`;
      thread.style.strokeDashoffset = `${TL}`;
      running.push(thread.animate([{ strokeDashoffset: TL }, { strokeDashoffset: 0 }], { duration: 650, delay: t0 + 350, fill: 'forwards', easing: 'ease-in-out' }));
      running.push(thread.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: t0 + 1500, fill: 'forwards' }));
      edge.style.strokeDasharray = `${L}`;
      edge.style.strokeDashoffset = `${L}`;
      edge.removeAttribute('marker-end');
      const draw = edge.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 650, delay: t0 + 950, fill: 'forwards', easing: 'ease-out' });
      draw.finished.then(() => edge.setAttribute('marker-end', 'url(#hx-arrow)'), () => {});
      running.push(draw);
      fade(nodes[i + 1], t0 + 1350);
    });
    const end = 700 + edges.length * 1600 + 400;
    setTimeout(() => { doc.classList.add('settled'); cap.classList.add('on'); replay.classList.add('on'); }, end);
  }
  replay.addEventListener('click', play);

  if (reduced) { finish(); replay.classList.remove('on'); return; }
  replay.classList.remove('on');
  // Start when the fonts have settled, so the threads start from the right place.
  document.fonts.ready.then(() => requestAnimationFrame(play));
}

hero();
