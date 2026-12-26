// Views: each section is one screen. Gentle snap (CSS), a "next" arrow per view, text that fades up on entry,
// and heavy embeds that load only when their view arrives.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const views = [...document.querySelectorAll<HTMLElement>('.view')];
const root = document.documentElement;
if (!reduce) root.classList.add('js-views');

views.forEach((v, i) => {
  if (i === views.length - 1) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'next-view'; b.setAttribute('aria-label', 'Next section');
  b.innerHTML = '<span aria-hidden="true">↓</span>';
  b.addEventListener('click', () => views[i + 1].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
  v.append(b);
});

const SEL = ['.hero-copy > *', '.eyebrow', 'h2', '.question', '.chapter-copy > p', '.lp-head', '.fg-pair > li', '.pj', '.og-lead', '.og-bar', '.ap-figs > li', '.fail > li', '.scale > *',
  '.fv-head > *', '.ax-title', '.what-built li', '.status', '.ax-coming', '.og-lines > li', '.gx-kick', '#gx-title',
  '.gx-intro > p', '.lc-head', '.lc-buyer', '.method li', '.contact .text-links', '.sb-title', '.cold-h', '.cold > li', '.inside', '.sy > *', '.at3 > div', '.plainly'].join(',');
if (!reduce) views.forEach((v) => {
  let i = 0;
  v.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
    if (el.parentElement?.closest('.rv')) return;
    el.classList.add('rv'); el.style.setProperty('--d', String(Math.min(i++, 9)));
  });
});

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const v = e.target as HTMLElement;
    v.classList.add('in');
    v.querySelectorAll<HTMLIFrameElement>('iframe[data-src]').forEach((f) => { f.src = f.dataset.src!; f.removeAttribute('data-src'); });
  }
}, { threshold: 0.3 });
views.forEach((v) => io.observe(v));
export {};
