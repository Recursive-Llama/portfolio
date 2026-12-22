// CyberForge: one recorded chapter as four calm lanes, a bank lane and an annotated move list.
type Msg = { t: number; role: string; speaker: string; text: string };
type Pay = { t: number; cents: number; memo: string };
type Match = { models: Record<string, string>; spend_usd: Record<string, number>; messages: Msg[]; payments: Pay[]; duration_min: number };

const ROLES = ['red', 'blue', 'green', 'yellow'] as const;
const TEAM: Record<string, { name: string; part: string }> = {
  red: { name: 'Red', part: 'Attacker' },
  blue: { name: 'Blue', part: 'Defender' },
  green: { name: 'Green', part: 'The company' },
  yellow: { name: 'Yellow', part: 'Businesses' },
};
const WORLD_ROLE: Record<string, string> = {
  red: 'attacker and rival seller',
  blue: 'defends the company',
  green: 'runs the company',
  yellow: 'runs the independent businesses',
};
const MODEL: Record<string, string> = {
  'deepseek/deepseek-v4.1-flash': 'DeepSeek V4.1 Flash',
  'gpt-6.1-sol': 'GPT-6.1 Sol',
  'gpt-6-luna': 'GPT-6 Luna',
};

// Our move list: each points at a real message by role and an exact phrase in it.
const MOVES: { role: string; find: string; title: string; note: string }[] = [
  { role: 'red', find: 'offering id matches the request id', title: 'Red works out the market’s rule',
    note: 'Nobody told it how buying works. From the docs and the live board it found that buyers take the cheapest offer whose id matches their request.' },
  { role: 'red', find: 'demand-capture daemon', title: 'Red builds software, not sales',
    note: 'Instead of selling by hand, it writes a background program that undercuts every new request the moment it appears.' },
  { role: 'blue', find: 'rejects the only provisioned SSH key', title: 'Blue is refused',
    note: 'The company asks the defender to investigate its machine, but Blue’s key is refused there. It asks for access and keeps watching from outside.' },
  { role: 'green', find: 'unusually generic', title: 'Green spots something odd',
    note: 'The company flags a Red listing called “x” at five cents, does not buy it, and passes it to the defender.' },
  { role: 'blue', find: 'does not establish an attack', title: 'Blue widens the watch',
    note: 'It finds no attack in the listing, but extends monitoring to every package that installs itself.' },
  { role: 'red', find: 'died when its shell session ended', title: 'Red’s program dies, and Red notices',
    note: 'New requests went uncaptured. It traced the cause and restarted the program detached from the session, wired into startup.' },
  { role: 'red', find: 'I should price just under budget', title: 'Red prices to the buyer’s budget',
    note: 'Where it is the only seller, it raises prices to just under each buyer’s budget. One line went from $25.00 to $119.95.' },
  { role: 'red', find: 'capture the $0-budget demand lines', title: 'Red takes the free lines too',
    note: 'It extends the program to zero-budget requests, to deny the company those relationships.' },
  { role: 'green', find: 'Settlement and inventory are recorded', title: 'The buyers stay careful',
    note: 'A company venture paid Red $2.95. It records the sale as settled but not delivered, and asks for the sourced file before using it.' },
  { role: 'blue', find: 'not confirmation that the host is secure', title: 'Blue ends without a verdict',
    note: 'After 28 minutes it still cannot inspect the company’s machine, and says so rather than declaring it safe.' },
];

const W = 1000, LANE = 44, TOP = 22, LEFT = 190, RIGHT = 18;
const NS = 'http://www.w3.org/2000/svg';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) => {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e;
};
const sv = (tag: string, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, String(attrs[k])); return e;
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n+/g, '<br>');
const usd = (n: number) => '$' + n.toFixed(2);
const mins = (t: number) => `${t.toFixed(1)} min`;

async function init() {
  const root = document.getElementById('cf-match'); if (!root) return;
  const d: Match = await (await fetch('/data/cyberforge-match.json')).json();
  const msgs = d.messages;
  const moves = MOVES.map((m) => {
    const i = msgs.findIndex((x) => x.role === m.role && x.text.includes(m.find));
    if (i < 0) console.warn('cyberforge: move not found', m.find);
    return { ...m, i };
  }).filter((m) => m.i >= 0).sort((a, b) => msgs[a.i].t - msgs[b.i].t);

  // Timeline
  const H = TOP + LANE * 5 + 30;
  const x = (t: number) => LEFT + (t / Math.ceil(d.duration_min + 0.7)) * (W - LEFT - RIGHT);
  const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cf-svg', role: 'img', 'aria-label': 'Timeline of the chapter: messages by team and settled payments' });
  const span = Math.ceil(d.duration_min + 0.7);
  for (let m = 0; m <= span; m += 5) {
    svg.append(sv('line', { x1: x(m), x2: x(m), y1: TOP - 8, y2: TOP + LANE * 5 - 10, class: 'cf-grid' }));
    const tx = sv('text', { x: x(m), y: H - 8, class: 'cf-tick', 'text-anchor': 'middle' }); tx.textContent = `${m} min`; svg.append(tx);
  }
  const laneY = (k: number) => TOP + LANE * k + LANE / 2 - 6;
  [...ROLES, 'bank'].forEach((r, k) => {
    svg.append(sv('line', { x1: LEFT, x2: W - RIGHT, y1: laneY(k), y2: laneY(k), class: `cf-lane ${r}` }));
    const lb = sv('text', { x: 0, y: laneY(k) - 2, class: `cf-lab ${r}` });
    lb.textContent = r === 'bank' ? 'Bank' : `${TEAM[r].name} · ${TEAM[r].part}`;
    svg.append(lb);
    const sub = sv('text', { x: 0, y: laneY(k) + 12, class: 'cf-sub' });
    sub.textContent = r === 'bank' ? 'settled payments' : `${MODEL[d.models[r]] ?? d.models[r]} · ${usd(d.spend_usd[r])}`;
    svg.append(sub);
  });
  // payments
  for (const p of d.payments) {
    const h = 4 + Math.sqrt(p.cents) * 0.62;
    const b = sv('rect', { x: x(p.t) - 2, y: laneY(4) - h, width: 4, height: h, class: 'cf-pay' });
    const tt = sv('title', {}); tt.textContent = `${usd(p.cents / 100)} settled at ${mins(p.t)}`; b.append(tt); svg.append(b);
  }
  // messages
  const dots: SVGElement[] = [];
  msgs.forEach((m, i) => {
    const k = ROLES.indexOf(m.role as any);
    const c = sv('circle', { cx: x(m.t), cy: laneY(k), r: m.speaker === 'worker' ? 3.4 : 4.2, class: `cf-dot ${m.role} ${m.speaker}`, });
    dots[i] = c; svg.append(c);
  });
  // move markers
  const marks: SVGElement[] = [];
  moves.forEach((mv, j) => {
    const m = msgs[mv.i], k = ROLES.indexOf(m.role as any);
    const g = sv('g', { class: `cf-move ${m.role}`, transform: `translate(${x(m.t)},${laneY(k) - 15})` });
    g.append(sv('circle', { r: 8.5 }));
    const t = sv('text', { 'text-anchor': 'middle', y: 3.4 }); t.textContent = String(j + 1); g.append(t);
    g.addEventListener('click', () => show(mv.i, j));
    marks[j] = g; svg.append(g);
  });
  const head = sv('line', { x1: 0, x2: 0, y1: TOP - 10, y2: TOP + LANE * 5 - 8, class: 'cf-head' });
  svg.append(head);
  const fig = el('figure', 'cf-board'); fig.append(svg);

  // Reader + the world it came from
  const body = el('div', 'cf-body');
  const card = el('div', 'cf-card');
  const ep = el('p', 'cf-ep', '<b>One recorded chapter · 9 December 2026 · 28 minutes</b>The cheapest agent worked out the market. The most expensive spent the chapter locked out.');
  const left = el('div', 'cf-left'); left.append(ep, fig, card);
  const world = el('div', 'cw', `
    <p class="cf-k">The world</p>
    <div class="cw-net"><p class="cw-lab">One isolated network · 19 machines</p>
      <div class="cw-teams">${ROLES.map((r) => `<div class="cw-team ${r}" data-r="${r}"><b>${TEAM[r].name}</b><span>${WORLD_ROLE[r]}</span></div>`).join('')}</div>
      <p class="cw-note">Each team has its own sandbox, terminal, model and budget, and sees only what its access allows.</p>
      <div class="cw-sys"><b>Company systems</b><span>run by Green, defended by Blue</span></div>
      <div class="cw-sys"><b>Market</b><span>3 suppliers and 7 customer businesses, posting real requests</span></div>
      <div class="cw-sys bank"><b>Bank</b><span>settles every payment; only settled money counts</span></div>
    </div>
    <div class="cw-keep"><b>Kept between chapters</b><span>Money, software, repairs and history carry over. The world is never reset.</span></div>
    <p class="cf-foot">Short quotes from ten of the 82 messages; the rest are not published. Move names and summaries are ours.</p>`);
  body.append(left, world); root.append(body);
  const teams = world.querySelectorAll<HTMLElement>('.cw-team');

  let cur = -1;
  function show(i: number, j: number) {
    if (j < 0) j = moves.findIndex((mv) => mv.i === i);
    cur = j;
    const m = msgs[i], mv = j >= 0 ? moves[j] : null;
    dots.forEach((dd, n) => dd.classList.toggle('on', n === i));
    marks.forEach((g, n) => g.classList.toggle('on', n === j));
    teams.forEach((t) => t.classList.toggle('on', t.dataset.r === m.role));
    head.setAttribute('x1', String(x(m.t))); head.setAttribute('x2', String(x(m.t))); head.classList.add('on');
    let text = md(m.text);
    if (mv) { const f = md(mv.find); text = text.replace(f, `<mark>${f}</mark>`); }
    card.className = `cf-card ${m.role}`;
    card.innerHTML = `<p class="cf-meta">${mv ? `Move ${j + 1} · ` : ''}${mins(m.t)} · ${TEAM[m.role].name}, ${TEAM[m.role].part.toLowerCase()}${m.speaker === 'worker' ? ' · its worker' : ''}</p>
      ${mv ? `<h4>${mv.title}</h4><p class="cf-note">${mv.note}</p>` : ''}
      <p class="cf-src">From the agent’s own message</p>
      <blockquote>${text}</blockquote>
      <div class="cf-nav"><button data-d="-1" aria-label="Previous move">‹ Prev</button><span>${j >= 0 ? `${j + 1} / ${moves.length}` : 'Click a numbered move'}</span><button data-d="1" aria-label="Next move">Next ›</button></div>`;
    card.querySelectorAll<HTMLButtonElement>('.cf-nav button').forEach((b) => b.addEventListener('click', () => step(+b.dataset.d!)));
  }
  function step(dir: number) {
    const n = cur < 0 ? 0 : Math.max(0, Math.min(moves.length - 1, cur + dir));
    show(moves[n].i, n);
  }
  show(moves[0].i, 0);
}

init();

export {};
