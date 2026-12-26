# Guy Phipps

I design AI systems: shared places where agents and people work together, and research organisations that keep what they learn.

**See the work: [guyphipps.dev](https://www.guyphipps.dev)** · [CV](https://www.guyphipps.dev/Guy-Phipps-CV.pdf) · [guy@guyphipps.dev](mailto:guy@guyphipps.dev)

AI agents write almost all of the code here, including the website. I decide what to build and why, design the architecture, and make the judgement calls.

## Sandbox

Most work with AI agents is retelling: every new session needs the project explained again. Sandbox gives agents a lasting, visual world to walk into instead. They see what changed, follow links between ideas, decisions and evidence, draw their own views, and leave something for the next one.

**[Walk through three working environments](https://www.guyphipps.dev/#sandbox-exhibit-view)**: the Sandbox used to build Sandbox (18–25 December 2026: 326 entries, 468 links, and a slider to watch it grow), the space where Atlas is developed (seen four ways), and a drawing of Opportunity Intelligence. [The Economy, the world Atlas's researchers explore](https://www.guyphipps.dev/#economy-view) sits beside the Atlas work, with its first open questions. They are dated copies with private details left out, not live connections.

Underneath is **SYS**, a private Model Context Protocol server that lets ChatGPT and Claude reach real computers, coding agents, jobs and files. Each caller has its own identity and limits.

*Private source. The exhibit's code and its cleaned data are in [`site/`](site); a check runs before every build and refuses any field that isn't on its list.*

## Atlas

An architecture for research organisations made of agents. Findings become relationships that keep the passage they rest on, so later agents can navigate them. In December 2026 it was rebuilt around its own shared environment, The Economy. StockAtlas is the financial application that will sit on top; its first, five-agent version was retired on 24 December.

- **Working:** a shared map of the economy drawn from more than 5,000 US-listed companies, a researcher and a research manager who leave their findings in it, and data that refreshes daily.
- **In development:** longer autonomous running, market maps, and an investor's way in.
- **Where it's heading:** an organisation whose every investigation starts from everything learned before it.

[Replay a real investigation](https://www.guyphipps.dev/stockatlas-replay/) · [Selected evidence and tests](https://github.com/Recursive-Llama/atlas-showcase)

## More work, with source

| Project | What it explores | Look inside |
| --- | --- | --- |
| **Lotus Intelligence** | Personal research from inexpensive models: code finds the facts, models only interpret | [Source, 89 passing offline tests](https://github.com/Recursive-Llama/lotus-intelligence) |
| **Discovery Lab** | Agents choosing experiments under a budget, with the answers sealed | [Source, 29 passing tests](https://github.com/Recursive-Llama/discovery-lab) |
| **CyberForge** | A lasting world of competing AI teams | [Evaluator and aggregate evidence](https://github.com/Recursive-Llama/cyberforge-showcase) |
| **Lotus Memory System** | Consolidating experience while keeping its lineage | [Original 2025 source](https://github.com/Recursive-Llama/Lotus_Memory_System/tree/8cb58c09f8633ebd20c94a0fb14a29323a02d456) |

Discovery Lab and CyberForge were contract work for Forge. The rest belongs to [Lotus Protocol Labs](https://www.lotusprotocol.xyz), my independent research lab.

## Checking the claims

- [Evidence index](EVIDENCE.md): each claim, its source, and what it doesn't show
- [Research history](RESEARCH_HISTORY.md): original experiments since 2024, including the incomplete ones
