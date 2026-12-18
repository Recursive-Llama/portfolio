# Glyph experiments — December 2026 follow-up to 2025 Lotus Protocol

Can conventional symbols, composed without a shared bespoke codebook, convey an abstract mechanism between models?

The original [2025 Lotus Protocol prototype](https://github.com/Recursive-Llama/Lotus_Protocol/tree/eb3e9f3f4188ab68c0eca7f2872d1c34959d0d75) explored symbolic compression alongside a game and interactive puzzle. The following two small experiments were conducted on 17 December 2026, not in 2025. Claude recorded a target meaning and scoring elements before transmission; the user supplied only the glyphs to GPT, according to the experiment record. The sender then scored the reported responses.

| Test | Recorded outcome | Evidence |
| --- | --- | --- |
| C-001 | Trust asymmetry; 6/6 scored elements, subject recovered | [Intent](C-001-intent.md) · [Result](C-001-result.md) |
| C-002 | Braess's paradox; 6/6 scored elements, subject recovered | [Intent](C-002-intent.md) · [Result](C-002-result.md) |

Recorded SHA-256 commitments, verified against the exact preserved intent bytes on 18 December:

```
8eca8bb133104db3fe91557bad222385d7dfaeaba7e3aff62636c2bfe0ebaed6  C-001-intent.md
8115378458ce65308b21af1b30fdf67c234ce86985a4d166a93e2230e7054ce7  C-002-intent.md
```

These commitments support the integrity of the recorded intents, not independent proof of when they were created or that the receiving session was isolated. The result files are sender-authored summaries, not complete transcripts.

The interesting distinction is between encoding a structure and encoding its cause. In C-002 the outcome and decision structure were recovered; congestion was inferred rather than specified. Familiar symbols and prior knowledge may explain part of both successes. There are only two recorded tests, no shuffled or plain-language control, and no token-efficiency measurement. This is exploratory evidence, not proof of a generally reliable compression language.

To try it yourself, copy just the glyph block from one intent file into a fresh model session without its heading or explanation, ask for a reading, and compare it with the recorded target.
