// How I build: people and agents around one shared place, and a real piece of work passing through it.
import SB from '../data/worlds/sandbox.json';
const NS = 'http://www.w3.org/2000/svg', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
type P = [number, number];
const sv = (tag: string, a: Record<string, string | number>, to?: Element, text?: string) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); if (text != null) e.textContent = text; to?.append(e); return e; };

const WHO = [['Guy', 'direction, judgement'], ['GPT', 'leads and researches'], ['Claude', 'manages each project'], ['Coding workers', 'Claude and Codex'], ['Reviewers', 'arrive with no history']];
const KINDS: [string, string[]][] = [['Decisions', ['Decision']], ['Knowledge', ['Lesson', 'Idea', 'Question']], ['Evidence', ['Evidence', 'Work', 'Review']], ['Views', ['Picture']]];
const OUT = ['Computers', 'Coding agents', 'Jobs', 'Files'];
// each step: who acts, what they leave (a kind, or nothing), and what is said
const STEPS: { who: number[]; leave?: number; sys?: boolean; k: string; t: string }[] = [
  { who: [0, 1], leave: 0, k: 'A decision', t: 'I say what a piece of work should become. GPT writes it into the shared space, with the reasons.' },
  { who: [2], leave: 1, k: 'Someone picks it up', t: 'The Claude managing that project finds the decision there, along with everything decided before it. Much less has to be retold.' },
  { who: [2, 3], leave: 3, k: 'It gets built', t: 'The manager plans and builds. When a piece is big enough, coding workers take it on, each with its own scope and tests.' },
  { who: [4], leave: 2, k: 'It gets challenged', t: 'Two Claude reviewers who have seen none of the work check the words and the code. They find a failed save the story had left out.' },
  { who: [2, 0], leave: 2, k: 'It’s put right', t: 'The story is corrected and goes live, under approval I had already given. What is still uncertain is written down for whoever comes next.' },
  { who: [], sys: true, k: 'SYS connects it', t: 'Agents reach the space through SYS, my own connector. It also lets them run jobs, move files and start other agents on real computers.' },
];
type Plan = { box: [number, number]; room: [number, number, number, number]; who: P[]; r: number; kinds: P[]; gap: number; sys: [number, number, number]; out: P[]; tag: number };
const WIDE: Plan = { box: [1200, 620], room: [600, 238, 300, 214], who: [[118, 128], [118, 350], [1060, 86], [1086, 240], [1060, 394]], r: 46, kinds: [[492, 142], [686, 160], [540, 316], [748, 318]], gap: 6.1, sys: [180, 500, 840], out: [[300, 584], [500, 584], [700, 584], [900, 584]], tag: 0 };
const TALL: Plan = { box: [390, 700], room: [195, 292, 180, 150], who: [[62, 52], [195, 52], [328, 52], [98, 524], [292, 524]], r: 32, kinds: [[132, 218], [250, 234], [146, 350], [276, 350]], gap: 4.1, sys: [24, 622, 342], out: [], tag: 1 };

function init() {
  const root = document.getElementById('org'); if (!root) return;
  root.innerHTML = `<svg class="og-svg" role="img" aria-label="Guy, GPT, the Claude that manages each project, coding workers and independent reviewers all read from and add to one shared space of decisions, knowledge, evidence and views. SYS sits beneath it and connects it to computers, coding agents, jobs and files."></svg>
    <div class="og-bar"><p class="og-cap" aria-live="off"><span class="og-h"></span><span class="og-t"></span></p><button class="og-play" type="button"></button></div>
    <ol class="og-dots">${STEPS.map((s, i) => `<li><button type="button" data-s="${i}">${i + 1}<span> ${s.k}</span></button></li>`).join('')}</ol>
    <p class="og-foot">The example is real: how the first version of the exhibit further down was made, on 25 December 2026. The manager built that one itself, and both reviewers were Claude, because the other provider had reached its usage limit. Every small dot is a real entry from the space where Sandbox is built, not from this example; which group it’s in, and the lines, are a sketch. Agents don’t all work alike. Some write in the space themselves, and others report through the manager who called them, which is what the dotted lines show.</p>`;
  const svg = root.querySelector<SVGSVGElement>('svg')!, btn = root.querySelector<HTMLButtonElement>('.og-play')!, cap = root.querySelector<HTMLElement>('.og-cap')!;
  const small = matchMedia('(max-width:767px)'); let plan = WIDE, at = 0, paused = reduce, seen = false, timer = 0, who: SVGElement[] = [], wires: SVGPathElement[] = [], left: SVGElement, sys: SVGElement;
  const spot = (i: number): P => { const s = STEPS[i], [x, y] = plan.kinds[s.leave!], twice = STEPS.slice(0, i).some((q) => q.leave === s.leave); return [x + (twice ? 5 : -3) * plan.gap, y + (twice ? 4 : -2) * plan.gap]; };

  function draw() {
    plan = small.matches ? TALL : WIDE; const [w, h] = plan.box, [cx, cy, rx, ry] = plan.room, [sx, sy, sw] = plan.sys; svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.classList.toggle('tall', small.matches);
    const lines = sv('g', { class: 'og-wires' }, svg), via = sv('g', { class: 'og-via' }, svg);
    // the manager also briefs workers and reviewers directly, and often writes down what they found
    const [m, k, v] = [plan.who[2], plan.who[3], plan.who[4]]; if (!plan.tag) { sv('path', { d: `M${m[0] + 34},${m[1] + 40}Q${m[0] + 112},${(m[1] + k[1]) / 2 - 10} ${k[0] + 40},${k[1] - 32}` }, via); sv('path', { d: `M${m[0] + 46},${m[1] + 14}Q${m[0] + 190},${(m[1] + v[1]) / 2} ${v[0] + 46},${v[1] - 14}` }, via); }
    sys = sv('g', { class: 'og-sys' }, svg); sv('path', { d: `M${cx},${cy + ry}V${sy}`, class: 'og-pipe' }, sys); plan.out.forEach(([x, y]) => sv('path', { d: `M${x},${sy + 40}V${y - 18}`, class: 'og-pipe' }, sys));
    sv('rect', { x: sx, y: sy, width: sw, height: plan.tag ? 56 : 42, rx: 8 }, sys); sv('text', { x: sx + sw / 2, y: sy + (plan.tag ? 23 : 27), 'text-anchor': 'middle', class: 'og-st' }, sys, plan.tag ? 'SYS connects it all' : 'SYS connects the agents to the space, and to:');
    if (plan.tag) sv('text', { x: sx + sw / 2, y: sy + 43, 'text-anchor': 'middle', class: 'og-ss' }, sys, 'computers · coding agents · jobs · files'); plan.out.forEach(([x, y], i) => sv('text', { x, y, 'text-anchor': 'middle', class: 'og-out' }, sys, OUT[i]));
    wires = plan.who.map(([x, y]) => { const a = Math.atan2((cy - y) / ry, (cx - x) / rx), ex = cx - rx * Math.cos(a), ey = cy - ry * Math.sin(a); return sv('path', { d: `M${x},${y}L${ex},${ey}` }, lines) as SVGPathElement; });
    sv('ellipse', { cx, cy, rx, ry, class: 'og-room' }, svg); const dots = sv('g', { class: 'og-ents' }, svg);
    left = sv('g', { class: 'og-left' }, svg);
    KINDS.forEach(([name, kinds], g) => {
      const [x, y] = plan.kinds[g], ids = SB.places.filter((p) => kinds.includes(SB.kinds[p.k])), R = plan.gap * Math.sqrt(ids.length);
      ids.forEach((p, i) => { const r = plan.gap * Math.sqrt(i + .5), t = i * 2.39996; sv('circle', { cx: (x + r * Math.cos(t)).toFixed(1), cy: (y + r * Math.sin(t)).toFixed(1), r: plan.tag ? 1.5 : 2.3, class: `m${p.m}` }, dots); });
      sv('text', { x, y: y - R - (plan.tag ? 7 : 11), 'text-anchor': 'middle', class: 'og-kind' }, svg, name);
    });
    if (!plan.tag) sv('text', { x: cx, y: cy + ry - 18, 'text-anchor': 'middle', class: 'og-where' }, svg, 'Sandbox, the shared space');
    who = plan.who.map(([x, y], i) => { const g = sv('g', { class: `og-who w${i}` }, svg); if (i === 2 || i === 3) [2, 1].forEach((n) => sv('circle', { cx: x + n * 6, cy: y - n * 4, r: plan.r, class: 'og-back' }, g)); sv('circle', { cx: x, cy: y, r: plan.r }, g);
      const [n, s] = WHO[i], two = n.split(' '); if (two.length > 1) two.forEach((q, j) => sv('text', { x, y: y - 3 + j * (plan.tag ? 14 : 19), 'text-anchor': 'middle', class: 'og-n two' }, g, q)); else sv('text', { x, y: y + 6, 'text-anchor': 'middle', class: `og-n${n.length > 7 ? ' two' : ''}` }, g, n);
      s.split(plan.tag ? / (?=\S+$)/ : /$^/).forEach((q, j) => sv('text', { x, y: y + plan.r + (plan.tag ? 17 : 24) + j * 15, 'text-anchor': 'middle', class: 'og-role' }, g, q)); return g; });
  }
  function step(i: number, move = !reduce && !paused) {
    at = i; const s = STEPS[i]; root!.querySelectorAll<HTMLElement>('[data-s]').forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    cap.querySelector('.og-h')!.textContent = s.k; cap.querySelector('.og-t')!.textContent = s.t; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
    who.forEach((g, k) => g.classList.toggle('on', s.sys || s.who.includes(k))); wires.forEach((p, k) => p.classList.toggle('on', s.sys || s.who.includes(k))); sys.classList.toggle('on', !!s.sys);
    left.replaceChildren(); const done = STEPS.map((_, k) => k).filter((k) => k <= i && STEPS[k].leave !== undefined);
    done.forEach((k, n) => { if (!n) return; const [x1, y1] = spot(done[n - 1]), [x2, y2] = spot(k); sv('path', { d: `M${x1},${y1}Q${(x1 + x2) / 2 + (y2 - y1) * .15},${(y1 + y2) / 2 - (x2 - x1) * .15} ${x2},${y2}`, class: k === i ? 'new' : '' }, left); });
    done.forEach((k) => { const [x, y] = spot(k), g = sv('g', { class: k === i ? 'new' : '' }, left), r = plan.tag ? 9 : 12; sv('circle', { cx: x, cy: y, r }, g); sv('text', { x, y: y + (plan.tag ? 4 : 5), 'text-anchor': 'middle' }, g, String(k + 1)); });
    if (move && s.leave !== undefined) s.who.forEach((k, n) => { const [x, y] = plan.who[k], [tx, ty] = spot(i), d = sv('circle', { cx: x, cy: y, r: 6, class: 'og-pulse' }, left); (d as SVGCircleElement).animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${tx - x}px,${ty - y}px)`, opacity: 1, offset: .9 }, { transform: `translate(${tx - x}px,${ty - y}px)`, opacity: 0 }], { duration: 1100, delay: n * 260, easing: 'ease-in-out', fill: 'both' }); });
  }
  const label = () => { btn.textContent = reduce ? 'Next step' : paused ? 'Play' : 'Pause'; };
  function turn() { clearTimeout(timer); if (paused || !seen) return; timer = window.setTimeout(() => { step((at + 1) % STEPS.length); turn(); }, 3200 + STEPS[at].t.length * 34); }
  btn.addEventListener('click', () => { cap.setAttribute('aria-live', reduce ? 'polite' : 'off'); if (reduce) { step((at + 1) % STEPS.length); return; } paused = !paused; label(); if (!paused) step((at + 1) % STEPS.length); turn(); });
  root.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.addEventListener('click', () => { cap.setAttribute('aria-live', 'polite'); step(Number(b.dataset.s), !reduce); paused = true; label(); clearTimeout(timer); }));
  small.addEventListener('change', () => { draw(); step(at, false); });
  draw(); label(); step(0, false);
  new IntersectionObserver((es) => es.forEach((e) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { if (!paused) step(at); turn(); } else if (!seen) clearTimeout(timer); }), { threshold: .3 }).observe(root);
}
init();
export {};
