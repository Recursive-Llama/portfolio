// Glyph experiment: three messages to copy, test in any model, then reveal.
type Line = { g: string; meant: string; read: string };
type Message = {
  n: string; lines: Line[]; sender: string; receiver: string;
  meaning: string; reading: string; score: string; proof: string; caveat: string;
};

const MESSAGES: Message[] = [
  {
    n: 'I', sender: 'GPT', receiver: 'Claude',
    lines: [
      { g: '⊙₁ ⇄ ⊙₂', meant: 'Interaction between independent entities.', read: 'Two complete, separate minds or systems in exchange.' },
      { g: '⊙₁ ≡ ⊙₂ → ↻ → ∅', meant: 'Agreement leading to repetition without novelty.', read: 'If they’re the same, the exchange just loops and nothing comes of it.' },
      { g: '⊙₁ ≠ ⊙₂ → ⚡ → ⋇', meant: 'Difference creating generative tension.', read: 'If they differ, the difference sparks something and sets off a transformation.' },
      { g: '⋇ → ❈₃', meant: 'Transformation leading to emergence.', read: 'That transformation produces something new, a third thing.' },
      { g: '❈₃ ≠ ⊙₁ + ⊙₂', meant: 'An emergent outcome that cannot be reduced to the original inputs.', read: 'The new thing is more than the sum of the two inputs.' },
    ],
    meaning: 'Two independent systems exchange perspectives. When their perspectives are identical, repeated interaction generates no new understanding. When they differ, the tension creates an opportunity for transformation and synthesis. The result is something new, not the sum of the two.',
    reading: 'Difference is what generates; sameness just recycles.',
    score: '5 of 5 elements',
    proof: 'The sender wrote its meaning alongside the glyphs. The receiver saw only the glyphs, and was shown the meaning after replying.',
    caveat: 'Not a blind test: the receiver had recently read notes that use some of these symbols. It said so in its reply.',
  },
  {
    n: 'II', sender: 'Claude', receiver: 'ChatGPT, fresh session',
    lines: [
      { g: 'A ⌒ B', meant: 'A relationship between two parties.', read: 'A relationship or bond between two individuals or entities.' },
      { g: '✓·✓·✓·✓·✓·✓·✓ ⟶ △', meant: 'Many small repeated positive acts accumulate into a structure (gradual building).', read: 'Repeated positive experiences gradually establish trust.' },
      { g: '✗ ⟶ ▽', meant: 'One single negative act inverts/collapses that structure.', read: 'A single negative event can destroy or reverse that trust.' },
      { g: '|△| ← ⧗⧗⧗⧗   |▽| ← ·', meant: 'Rate asymmetry: building is slow, collapse is instant.', read: 'Building trust takes considerable time; destroying it can happen in an instant.' },
      { g: '▽ ⟶ ✓·✓·✓·✓·✓·✓·✓·✓·✓·✓·✓·✓ ⟶ △ˣ', meant: 'Rebuilding costs more than the original building (longer sequence).', read: 'Rebuilding trust requires even more positive experiences than establishing it initially.' },
      { g: '△ˣ ≠ △', meant: 'The rebuilt state is marked/different from the original (hysteresis, a scar).', read: 'The restored trust is fundamentally different from the original trust. The history of the betrayal remains part of the relationship.' },
    ],
    meaning: 'Trust between two parties is asymmetric and has memory. It is built slowly, through many small kept commitments, and a single breach can collapse it at once. Rebuilding needs more than the first time, and what is rebuilt is not the original.',
    reading: 'The asymmetric nature of trust, and how trust can never be restored to precisely its original state once broken. More abstractly: asymmetric learning, path dependence and hysteresis.',
    score: '6 of 6 elements · subject named',
    proof: 'sealed:2:8eca8bb133104db3fe91557bad222385d7dfaeaba7e3aff62636c2bfe0ebaed6',
    caveat: '✓ and ✗ are strongly conventional, and “trust is slow to build, quick to break” is a familiar saying, so a strong prior helped.',
  },
  {
    n: 'III', sender: 'Claude', receiver: 'ChatGPT, fresh session',
    lines: [
      { g: 'S ⇉ E', meant: 'Two alternative routes between a start and an end.', read: 'Two available routes between a starting point and a destination.' },
      { g: '☉ⁿ : ½ ↗ ½ ↘ → τ', meant: 'A population split across the routes, reaching a shared journey time τ.', read: 'A population of travellers divides equally between the two routes, producing a baseline journey time of τ.' },
      { g: '+ ⤳', meant: 'A new option / link is added.', read: 'A new connection or shortcut is introduced.' },
      { g: '∀☉ : ⤳ < ↗ ∴ ☉ → ⤳', meant: 'Each individual chooses the new option because it looks better for them.', read: 'Every traveller perceives the shortcut as individually preferable and consequently chooses it.' },
      { g: '∀☉ : τ′ > τ', meant: 'Everyone ends up worse off than before (τ′ > τ) — the collective outcome is worse.', read: 'The resulting collective behaviour increases journey times for everyone beyond the original baseline.' },
      { g: '− ⤳ ⟹ τ', meant: 'Removing the option restores the better state.', read: 'Removing the apparently beneficial connection restores the original, more efficient equilibrium.' },
    ],
    meaning: 'Braess’s paradox. Adding a shortcut to a network can make every traveller slower, because individually rational choices produce a collectively worse outcome. Removing it restores the better state.',
    reading: 'Braess’s paradox: individual rationality against collective optimisation, mediated by the structure of the environment.',
    score: '6 of 6 elements · named exactly',
    proof: 'sealed:3:8115378458ce65308b21af1b30fdf67c234ce86985a4d166a93e2230e7054ce7',
    caveat: 'Chosen because it has no everyday saying to lean on. The sender predicted the individual-versus-collective lines would fail; they didn’t. The receiver noted the glyphs carry what happens, not why.',
  },
];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function init() {
  const root = document.getElementById('glyphs'); if (!root) return;
  const cards = document.createElement('div'); cards.className = 'gx-cards';
  const panel = document.createElement('div'); panel.className = 'gx-panel'; panel.hidden = true;
  root.append(cards, panel);

  MESSAGES.forEach((m, k) => {
    const text = m.lines.map((l) => l.g).join('\n');
    const card = document.createElement('article'); card.className = 'gx-card';
    card.innerHTML = `<p class="gx-n">Message ${m.n}<span class="gx-state">· what the sender meant</span></p><div class="gx-face"><pre>${esc(text)}</pre><p class="gx-meaning" aria-live="polite"></p></div>
      <div class="gx-acts"><button class="gx-copy">Copy</button><button class="gx-rev" aria-expanded="false">Reveal</button></div>`;
    const copy = card.querySelector<HTMLButtonElement>('.gx-copy')!;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied ✓'; }
      catch { copy.textContent = 'Select and copy'; }
      setTimeout(() => (copy.textContent = 'Copy'), 2200);
    });
    card.querySelector<HTMLButtonElement>('.gx-rev')!.addEventListener('click', () => reveal(k));
    cards.append(card);
  });

  let open = -1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new WeakMap<Element, number>();

  function decode(card: Element, m: Message) {
    const out = card.querySelector<HTMLElement>('.gx-meaning')!;
    const target = m.meaning;
    const pool = [...new Set(m.lines.map((l) => l.g).join('').replace(/\s/g, ''))];
    card.classList.add('shown');
    if (reduce) { out.textContent = target; return; }
    const t0 = performance.now(), dur = 1100, spread = 0.75;
    const tick = (now: number) => {
      const p = (now - t0) / dur;
      let s = '';
      for (let i = 0; i < target.length; i++) {
        const at = (i / target.length) * spread;
        const ch = target[i];
        if (p >= at + (1 - spread)) s += ch;
        else if (p >= at) s += ch === ' ' ? ' ' : pool[(Math.random() * pool.length) | 0];
        else s += ch === ' ' ? ' ' : '';
      }
      out.textContent = s;
      if (p < 1) timers.set(card, requestAnimationFrame(tick)); else out.textContent = target;
    };
    cancelAnimationFrame(timers.get(card) ?? 0);
    timers.set(card, requestAnimationFrame(tick));
  }
  function hide(card: Element) {
    cancelAnimationFrame(timers.get(card) ?? 0);
    card.classList.remove('shown', 'on');
    card.querySelector('.gx-meaning')!.textContent = '';
  }

  function reveal(k: number) {
    const all = [...cards.querySelectorAll('.gx-card')];
    const btns = cards.querySelectorAll<HTMLButtonElement>('.gx-rev');
    btns.forEach((b) => { b.textContent = 'Reveal'; b.setAttribute('aria-expanded', 'false'); });
    if (open === k) { hide(all[k]); panel.hidden = true; open = -1; return; }
    if (open >= 0) hide(all[open]);
    open = k;
    const m = MESSAGES[k];
    btns[k].textContent = 'Show glyphs'; btns[k].setAttribute('aria-expanded', 'true');
    all[k].classList.add('on');
    decode(all[k], m);
    let proof = esc(m.proof);
    if (m.proof.startsWith('sealed:')) {
      const [, n, h] = m.proof.split(':');
      proof = `Meaning and checklist sealed before sending · SHA-256 <code title="${h}">${h.slice(0, 12)}…</code> · <a href="/experiments/message-${n}-sealed.md" target="_blank" rel="noopener">sealed file ↗</a>`;
    }
    panel.innerHTML = `
      <div class="gx-top"><p class="gx-n">Message ${m.n} · ${esc(m.sender)} → ${esc(m.receiver)}</p><span class="gx-score">${esc(m.score)}</span></div>
      <table class="gx-table"><thead><tr><th>Line</th><th>Meant (sender’s checklist)</th><th>Read (receiver’s words)</th></tr></thead><tbody>
        ${m.lines.map((l) => `<tr><td><code>${esc(l.g)}</code></td><td>${esc(l.meant)}</td><td>${esc(l.read)}</td></tr>`).join('')}
      </tbody></table>
      <p class="gx-proof">${proof}</p>
      <p class="gx-proof">${esc(m.caveat)}</p>`;
    panel.hidden = false;
    // Bring the panel into view, but never scroll past the top of the message cards.
    const pb = panel.getBoundingClientRect().bottom, top = cards.getBoundingClientRect().top;
    if (pb > innerHeight) scrollBy({ top: Math.min(pb - innerHeight + 24, top - 24), behavior: 'smooth' });
  }
}

init();
export {};
