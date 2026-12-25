// Persistent section rail: one dot per section, current one highlighted.
const GROUPS: [string, string, string[]][] = [
  ['top', 'Top', ['top']],
  ['sandbox', 'Sandbox', ['sandbox', 'sandbox-exhibit-view', 'sys']],
  ['atlas', 'Atlas', ['atlas', 'atlas-explorer-view', 'atlas-tests', 'atlas-built']],
  ['lotus', 'Lotus Intelligence', ['lotus', 'lotus-compare-view']],
  ['forge', 'Forge', ['forge', 'forge-lab', 'forge-cyber']],
  ['method', 'How I build', ['method', 'method-flow', 'method-failures']],
  ['apollo', 'Apollo', ['apollo']],
  ['origins', 'Research', ['origins', 'experiment']],
  ['contact', 'Contact', ['contact']],
];
const DARK = new Set(['atlas-explorer-view', 'forge', 'forge-lab', 'forge-cyber']);

function init() {
  const nav = document.createElement('nav');
  nav.className = 'rail'; nav.setAttribute('aria-label', 'Sections');
  nav.innerHTML = GROUPS.map(([id, label]) => `<a href="#${id}" data-g="${id}"><span>${label}</span></a>`).join('');
  document.body.append(nav);
  const owner = new Map<string, string>();
  GROUPS.forEach(([g, , ids]) => ids.forEach((i) => owner.set(i, g)));
  const set = (viewId: string) => {
    const g = owner.get(viewId); if (!g) return;
    nav.querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.g === g));
    nav.classList.toggle('dark', DARK.has(viewId));
    nav.classList.toggle('hide', viewId === 'top');
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(e.target.id); }), { rootMargin: '-50% 0px -50% 0px' });
  owner.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
}
init();
export {};
