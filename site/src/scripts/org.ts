// How I build: one task through one workstream, then zoom out to the organisation.
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag: string, a: Record<string, string | number> = {}, text?: string) => {
  const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); if (text != null) e.textContent = text; return e;
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const ME = { x: 60, y: 280 };
const LEAD_X = 192;
const STREAMS = [
  { name: 'FORGE', y: 110, workers: ['Luna', 'Terra', 'Claude'] },
  { name: 'ATLAS', y: 280, workers: ['Terra', 'Terra', 'Claude'] },
  { name: 'THIS SITE', y: 450, workers: ['Terra', 'Luna', 'Claude'] },
];
const FOCUS = 1;
const MGR_X = 332, RING_X = 502, R = 60, CHIP_X = 598;
const SH_X = 834;
const STATIONS = ['Brief', 'Challenge', 'Build', 'Cross-review', 'Read-back'];
const ANG = STATIONS.map((_, i) => -90 + i * 72);
const pt = (cy: number, deg: number, r = R) => ({ x: RING_X + r * Math.cos((deg * Math.PI) / 180), y: cy + r * Math.sin((deg * Math.PI) / 180) });

const STEP_CAP: [string, string][] = [
  ['Me', 'I set the objective and make the judgement calls.'],
  ['Lead agent', 'A lead agent takes it on and hands it to the right workstream.'],
  ['1 · Brief', 'That workstream’s manager writes a brief: what to build, which files, which tests, when to stop.'],
  ['2 · Challenge', 'Before any work starts, a model from another family attacks the brief. Spec bugs are cheapest here.'],
  ['3 · Build', 'Workers build in parallel, each inside its own scope.'],
  ['4 · Cross-review', 'A different provider reviews the change and is required to argue against it.'],
  ['5 · Read-back', 'The manager reads the actual diff and test output, never the worker’s summary of it.'],
  ['Done', 'Merged. The next task is already being briefed.'],
];
const ZOOM_CAPS: [string, string][] = [
  ['Zoom out', 'That was one workstream. Several run at once, each with its own manager and loop.'],
  ['Shared state', 'They share decisions, rules and findings, not each other’s conversation histories.'],
  ['Failures become rules', 'Every failure becomes a rule that the next agent meets.'],
];
const RULES = [
  'Four briefs carried eight defects → every batch of briefs is now challenged first',
  'Web pages can carry hidden instructions → agents that read them get no keys to act',
  'A worker blamed a login for its own mistake → the rule now says how to check first',
  'Long sessions drift → before milestones, a reviewer with no history reads only the decisions and the diff',
];

const VB_OUT = [0, 0, 1020, 600];
const VB_IN = [4, 62, 750, 441];

function box(parent: Element, x: number, y: number, w: number, h: number, title: string, sub: string, cls: string) {
  const g = sv('g', { class: `og-node ${cls}` }); parent.append(g);
  g.append(sv('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, class: `og-box ${cls}` }));
  g.append(sv('text', { x, y: y - 2, 'text-anchor': 'middle', class: `og-bt ${cls}` }, title));
  g.append(sv('text', { x, y: y + 10, 'text-anchor': 'middle', class: `og-bs ${cls}` }, sub));
  return g;
}

function build(svg: SVGSVGElement) {
  const links = sv('g', { class: 'og-links' });
  const shared = sv('g', { class: 'og-shared' });
  const band = sv('g', { class: 'og-band' });
  svg.append(links, shared, band);
  STREAMS.forEach((s, i) => {
    const focus = i === FOCUS;
    const g = sv('g', { class: `og-stream ${focus ? 'focus' : 'sib'}` }) as SVGGElement;
    links.append(sv('path', { d: `M ${LEAD_X + 56} ${ME.y} C ${LEAD_X + 86} ${ME.y}, ${MGR_X - 90} ${s.y}, ${MGR_X - 60} ${s.y}`, class: `og-link ${focus ? '' : 'og-sibl'}` }));
    g.append(sv('text', { x: MGR_X - 60, y: s.y - 28, class: 'og-name' }, s.name));
    box(g, MGR_X, s.y, 120, 40, 'Manager agent', 'plans · briefs · decides', 'mgr');
    g.append(sv('path', { d: `M ${MGR_X + 60} ${s.y} L ${RING_X - R} ${s.y}`, class: 'og-link' }));
    g.append(sv('circle', { cx: RING_X, cy: s.y, r: R, class: 'og-ring' }));
    ANG.forEach((a, k) => {
      const p = pt(s.y, a);
      g.append(sv('circle', { cx: p.x, cy: p.y, r: 4.2, class: 'og-st', 'data-k': k }));
      if (focus) {
        const c = Math.cos((a * Math.PI) / 180), q = pt(s.y, a, R + 11);
        g.append(sv('text', { x: q.x, y: q.y + (a === -90 ? -3 : Math.sin((a * Math.PI) / 180) > 0.5 ? 10 : a === -90 ? 4 : -9), 'text-anchor': c > 0.2 ? 'start' : c < -0.2 ? 'end' : 'middle', class: 'og-sl', 'data-k': k }, STATIONS[k]));
      }
    });
    g.append(sv('path', { d: `M ${RING_X + R} ${s.y} L ${CHIP_X - 4} ${s.y}`, class: 'og-link' }));
    s.workers.forEach((w, k) => {
      const x = CHIP_X + k * 42;
      g.append(sv('rect', { x, y: s.y - 15, width: 36, height: 30, rx: 5, class: 'og-chip' }));
      g.append(sv('text', { x: x + 18, y: s.y + 3, 'text-anchor': 'middle', class: 'og-cl' }, w));
    });
    g.append(sv('path', { d: `M ${CHIP_X + 124} ${s.y} L ${SH_X} ${s.y}`, class: 'og-link og-shl-link' }));
    if (!reduce) {
      const d = sv('circle', { r: 2.6, class: 'og-pulse' });
      d.append(sv('animateMotion', { dur: `${5 + i}s`, repeatCount: 'indefinite', path: `M ${RING_X} ${s.y - R} a ${R} ${R} 0 1 1 -0.01 0`, begin: `${-i * 1.3}s` }));
      g.append(d);
      const f = sv('circle', { r: 2.2, class: 'og-pulse og-fl' });
      f.append(sv('animateMotion', { dur: '3.2s', repeatCount: 'indefinite', path: `M ${CHIP_X + 124} ${s.y} L ${SH_X} ${s.y}`, begin: `${-i}s` }));
      g.append(f);
    }
    svg.append(g);
  });
  svg.insertBefore(sv('path', { d: `M ${ME.x + 50} ${ME.y} L ${LEAD_X - 56} ${ME.y}`, class: 'og-link' }), svg.firstChild);
  box(svg, ME.x, ME.y, 100, 40, 'Me', 'objectives · judgement', 'me');
  box(svg, LEAD_X, ME.y, 112, 40, 'Lead agent', 'coordinates · reports', 'mgr lead');
  shared.append(sv('rect', { x: SH_X, y: 72, width: 168, height: 416, rx: 8, class: 'og-shbox' }));
  shared.append(sv('text', { x: SH_X + 16, y: 98, class: 'og-name' }, 'SHARED STATE'));
  ['Decision ledgers', 'Project rules', 'Status and plans', 'Test suites', 'Briefs and reviews'].forEach((t, k) =>
    shared.append(sv('text', { x: SH_X + 16, y: 132 + k * 26, class: 'og-shl' }, t)));
  shared.append(sv('text', { x: SH_X + 16, y: 462, class: 'og-shn' }, 'New agents start here,'));
  shared.append(sv('text', { x: SH_X + 16, y: 476, class: 'og-shn' }, 'not from old chats.'));
  band.append(sv('rect', { x: 10, y: 518, width: 992, height: 52, rx: 8, class: 'og-bandbox' }));
  band.append(sv('text', { x: 28, y: 538, class: 'og-name' }, 'FAILURES BECOME RULES'));
  const rule = sv('text', { x: 28, y: 557, class: 'og-rule in' }, RULES[0]);
  band.append(rule);
  return { rule };
}

function init() {
  const root = document.getElementById('org'); if (!root) return;
  root.innerHTML = '';
  const svg = sv('svg', { viewBox: VB_OUT.join(' '), class: 'og-svg', role: 'img', 'aria-label': 'One task moving through a workstream, then several workstreams sharing state' }) as SVGSVGElement;
  root.append(svg);
  root.insertAdjacentHTML('beforeend', '<div class="og-bar"><p class="og-cap" aria-live="polite"><span class="og-k"></span><span class="og-t"></span></p><button class="og-play" type="button">Pause</button></div><p class="og-foot">The workstreams are real ones from this autumn; the flow is illustrative.</p>');
  const { rule } = build(svg);
  const cap = root.querySelector<HTMLElement>('.og-cap')!;
  const btn = root.querySelector<HTMLButtonElement>('.og-play')!;
  const focus = svg.querySelector<SVGGElement>('.og-stream.focus')!;
  let run = 0, paused = false, userPaused = false, vb = [...VB_IN];

  const setVB = (v: number[]) => { vb = v; svg.setAttribute('viewBox', v.map((n) => n.toFixed(1)).join(' ')); };
  const anim = (ms: number, id: number, step: (k: number) => void) => new Promise<void>((res) => {
    const t0 = performance.now();
    const f = (t: number) => { if (id !== run) return res(); const k = ease(Math.min(1, (t - t0) / ms)); step(k); k < 1 ? requestAnimationFrame(f) : res(); };
    requestAnimationFrame(f);
  });
  const tween = (to: number[], ms: number, id: number) => { const from = [...vb]; return anim(ms, id, (k) => setVB(from.map((a, i) => a + (to[i] - a) * k))); };
  const lit = (k: number) => focus.querySelectorAll('[data-k]').forEach((e) => e.classList.toggle('on', +e.getAttribute('data-k')! === k));
  const chips = (on: boolean) => focus.querySelectorAll('.og-chip').forEach((e) => e.classList.toggle('on', on));
  const say = ([k, t]: [string, string]) => { cap.classList.remove('in'); void cap.offsetWidth; cap.querySelector('.og-k')!.textContent = k; cap.querySelector('.og-t')!.textContent = t; cap.classList.add('in'); };
  const nodes = [...svg.querySelectorAll<SVGGElement>(':scope > .og-node.me, :scope > .og-node.lead'), focus.querySelector<SVGGElement>('.og-node')!];
  const light = (n: number) => nodes.forEach((g, i) => g.classList.toggle('lit', i < n));
  const wait = async (ms: number, id: number) => { let left = ms; while (left > 0 && id === run) { await sleep(100); if (!paused) left -= 100; } };

  async function loop(id: number) {
    while (id === run) {
      svg.dataset.phase = 'in'; setVB([...VB_IN]); lit(-1); chips(false); light(0);
      await wait(500, id);
      light(1); say(STEP_CAP[0]); await wait(2600, id);
      light(2); say(STEP_CAP[1]); await wait(2800, id);
      light(3); lit(0); say(STEP_CAP[2]); await wait(3600, id);
      for (let k = 1; k < 5; k++) {
        if (id !== run) return;
        lit(k); say(STEP_CAP[k + 2]); if (k === 2) chips(true); await wait(3400, id);
      }
      lit(-1); say(STEP_CAP[7]); await wait(2200, id);
      svg.dataset.phase = 'out'; say(ZOOM_CAPS[0]); await tween(VB_OUT, 1800, id); await wait(3400, id);
      svg.dataset.phase = 'shared'; say(ZOOM_CAPS[1]); await wait(4200, id);
      svg.dataset.phase = 'rules'; say(ZOOM_CAPS[2]);
      for (const r of RULES) { rule.classList.remove('in'); await sleep(250); rule.textContent = r; rule.classList.add('in'); await wait(3800, id); }
      await tween(VB_IN, 1400, id);
    }
  }

  if (reduce) { setVB(VB_OUT); svg.dataset.phase = 'rules'; say(['How it fits together', ZOOM_CAPS[0][1] + ' ' + ZOOM_CAPS[1][1]]); btn.hidden = true; return; }
  setVB(VB_IN); svg.dataset.phase = 'in'; light(0);
  let started = false;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !started) { started = true; run++; loop(run); }
    paused = !e.isIntersecting || userPaused;
  }), { threshold: 0.4 }).observe(root);
  btn.addEventListener('click', () => { userPaused = !userPaused; paused = userPaused; btn.textContent = userPaused ? 'Play' : 'Pause'; });
}

init();
export {};
