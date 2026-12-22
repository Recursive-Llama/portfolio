// Lotus Intelligence: the same tender, written for two different suppliers. The two cards are real
// pipeline output (31 July 2026) with organisations aliased; quotes are fragments of the original text; … marks a cut. The full reports stay private,
// because their details could identify the real organisations.
type Side = { key: 'children' | 'recovery'; name: string; kind: string; lines: Record<string, { gloss: string; quote: string }> };

const TOPICS = [
  { id: 'why', label: 'Why this supplier' },
  { id: 'risk', label: 'What threatens it' },
  { id: 'fork', label: 'The buyer’s decision' },
  { id: 'plan', label: 'The advice' },
];

const SIDES: Side[] = [
  {
    key: 'children', name: 'Brightwell Children’s Trust', kind: 'Children’s and family services charity',
    lines: {
      why: { gloss: 'The longest live relationship with this buyer', quote: 'you have one thing no other supplier in the field has: a repeat delivered award relationship with this buyer…' },
      risk: { gloss: 'No forensic work anywhere in its record', quote: 'not a single title referencing forensic care, criminal justice, risk management, supervision of offenders, or adult mental health.' },
      fork: { gloss: 'Local reliability against proven specialism', quote: 'The buyer\'s decision will hinge on whether they value proven local delivery reliability (your repeat relationship) more than proven forensic specialism (which you lack).' },
      plan: { gloss: 'Bridge the gap before bidding', quote: 'If you bid, you must bridge that gap with a forensic-specific plan, staffing, and partnerships that go far beyond your existing record.' },
    },
  },
  {
    key: 'recovery', name: 'Northpath Recovery', kind: 'Substance-misuse and recovery charity',
    lines: {
      why: { gloss: 'The only justice-adjacent track record with this buyer', quote: 'Kelburn Council will see you as the only supplier in the field with a delivered award from them that touches the criminal justice system.' },
      risk: { gloss: 'Substance misuse, not mental health or learning disability', quote: 'the absence of explicit mental health and learning disability delivery' },
      fork: { gloss: 'Does an adjacent relationship transfer?', quote: 'sufficient evidence to trust you with forensic care, or … a material gap?' },
      plan: { gloss: 'Tell the story from outreach to forensic care', quote: 'If you can articulate a clear narrative connecting your outreach and prison work to community forensic care … you have a strong case.' },
    },
  },
];

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
async function init() {
  const root = document.getElementById('lotus-compare');
  if (!root) return;
  root.innerHTML = `
    <div class="lc-tabs" role="tablist">${TOPICS.map((t, i) => `<button type="button" role="tab" data-t="${t.id}" aria-selected="${i === 0}">${t.label}</button>`).join('')}</div>
    <div class="lc-grid">
      ${SIDES.map(s => `
        <article class="lc-side ${s.key}">
          <p class="lc-who"><b>${esc(s.name)}</b><span>${esc(s.kind)}</span></p>
          <p class="lc-gloss"></p>
          <blockquote class="lc-quote"></blockquote>
        </article>`).join('')}
    </div>`;

  const show = (id: string) => {
    root.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === id)));
    root.querySelectorAll<HTMLElement>('.lc-side').forEach((el, i) => {
      const l = SIDES[i].lines[id];
      el.querySelector('.lc-gloss')!.textContent = l.gloss;
      el.querySelector('.lc-quote')!.textContent = `“… ${l.quote}”`;
      el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
    });
  };
  root.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(b => b.addEventListener('click', () => show(b.dataset.t!)));
  show('why');

  // The pipeline builds itself: empty boxes, then each stage fills in turn, its number counting up,
  // and the running model cost climbs to the measured total.
  const pipe = document.querySelector<HTMLElement>('.lp');
  if (pipe) {
    pipe.classList.add('armed');
    const stages = [...pipe.querySelectorAll<HTMLLIElement>('.lp-stages li')];
    const total = pipe.querySelector<HTMLElement>('[data-total]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fmt = (v: number, money: boolean, dp: number) => (money ? '$' + v.toFixed(dp) : Math.round(v).toLocaleString('en-GB'));
    const count = (el: HTMLElement, from: number, to: number, money: boolean, dp: number, ms: number) => {
      const t0 = performance.now();
      const f = (now: number) => {
        const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(from + (to - from) * e, money, dp);
        if (p < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    };
    const run = () => {
      pipe.classList.add('run');
      if (reduce) { stages.forEach(li => li.classList.add('on')); total?.closest('.lp-total')?.classList.add('on'); return; }
      let spent = 0;
      if (total) total.textContent = '$0.00';
      stages.forEach((li, i) => {
        setTimeout(() => {
          li.classList.add('on');
          const n = li.querySelector<HTMLElement>('.lp-n, .lp-cost')!;
          const money = n.classList.contains('lp-cost');
          const target = parseFloat(n.dataset.v ?? (n.dataset.v = n.textContent!.replace(/[$,]/g, '')));
          count(n, 0, target, money, 3, 700);
          if (money && total) {
            // The last stage lands on the measured total, not the sum of the rounded stage figures.
            const last = !stages.slice(i + 1).some(x => x.querySelector('.lp-cost'));
            const to = last ? parseFloat(total.dataset.total!) : spent + target;
            total.closest('.lp-total')!.classList.add('on'); count(total, spent, to, true, 2, 700); spent = to;
          }
        }, 300 + i * 650);
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.45 });
      io.observe(pipe);
    } else run();
  }
}

init();
