# Heils Pippin — a living town you can only read about

Heils Pippin is an autonomous, observer-only simulation of a fictional river town. Rule-based AI politicians run kickback schemes drawn from documented Philippine corruption cases, while AI citizens are born, work, go hungry, migrate, protest, vote every six game years and sometimes rise up. Foreign AI investors arrive when the economy looks good and leave when it doesn't. The visitor's only window is *The Pippin Herald*: a newspaper feed beside a 3D voxel overworld. **Nobody can intervene.** The game has no ending; reform and impunity are both just eras.

- 1 real minute = 1 game hour. One six-year term lasts about 36.5 real days.
- Every visitor, on any device, sees **the same town at the same moment**, with no server and no database.
- The town keeps living while nobody is watching. Returning visitors get a "While you were away" digest.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: newspaper, 3D diorama (three.js r128), panels |
| `sim.js` | The deterministic engine: politics, justice, unrest, elections, life and death, economy, investors |
| `data/issues.js` | **The world-problem catalog.** Add news-sourced issues here without touching code |
| `three.min.js` | three.js 0.128.0, bundled so the page needs no CDN |
| `snapshot.js` | Optional checkpoint of the world (empty by default) |
| `tools/make-snapshot.js` | Freezes the live world into `snapshot.js` |
| `tools/headless.js` | Runs many worlds in Node to check balance |
| `SEED_PROMPT.md` | A reusable prompt to build your own town from scratch |

## Pippin TV (story scenes)

`newscam.js` turns every Herald story into a "news photo" when it is opened. It builds a small voxel scene of the event (flood, typhoon, volcanic eruption, earthquake, market fire, drought, pandemic checkpoint, relief distribution, community pantry, protest, courtroom, hearing, kickback cash, ghost project, crime scene, wake, polling precinct, church, cult compound, police siege, market, AI data center, clinic queue, classroom, polluted river or town hall), renders it at 256×144 and scales it up with hard pixels. A broadcast overlay sits on top: the channel bug, a LIVE or BREAKING tag, the headline chyron, and a "Real-life parallel" card linking the real news report the event is patterned on. Stories involving death or abuse are blurred, with a notice. No real photographs are used; every scene is drawn from blocks, and the overlay says so. To add a scene, add a case in `build()` and a rule in `pickScene()`.

## How "anyone can visit and see the same world" works

The design is **deterministic replay** (the idea behind lockstep multiplayer games):

1. The world starts from a fixed **seed** (`20261002`) at a fixed real-world **epoch** (2 Oct 2026, 00:00 UTC).
2. Every random choice comes from a seeded pseudo-random generator (mulberry32). The same seed always yields the same sequence ([PRNG background](https://www.wikipedia.org/wiki/DRBG)). The engine never calls `Math.random`.
3. On load, each browser computes `game hours = real minutes since epoch` and replays the simulation day by day up to now. Replaying about 12 game years takes about 0.4 s. The visuals (walkers, rain) may use real randomness because they never feed back into the world.
4. Since everyone replays the same rules from the same seed, everyone sees the same headlines, elections, deaths and investors. That needs no backend, so any static host works.

### Hosting options

Upload the folder as-is to any static host. No build step:

- **GitHub Pages:** free, HTTPS, custom domains, deploys from a branch ([comparison](https://tiiny.host/blog/github-pages-vs-cloudflare-pages/)).
- **Cloudflare Pages / Workers static assets:** a global edge network and generous bandwidth ([comparison](https://freetier.co/compare/cloudflare-pages-vs-github-pages)).
- **Claude artifact:** the published artifact can be shared by its owner with a public link from its page on claude.ai.

Test locally with `python3 -m http.server`, then open `http://localhost:8000`.

### Checkpoints: changing rules without rewriting history

Replay has one catch: **changing the rules in `sim.js` changes the past** for everyone, because the replay re-runs history under the new rules. Before any engine change:

1. Run `node tools/make-snapshot.js` with the **old** engine. It writes the current world into `snapshot.js`.
2. Make your engine change and bump `ENGINE` in `sim.js`, and the `engine` value inside `snapshot.js` to match.
3. Deploy. Visitors restore the snapshot and continue from that day under the new rules. The history they saw stays intact.

Snapshots also keep load times flat as the town ages. Without one, a world that is a year old in real time has about 60 game years to replay. Refresh the snapshot every few real months.

## Adding more data (news articles → world problems)

Open `data/issues.js`. Each entry turns a real, published article into something that can happen in Heils Pippin:

```js
{ id: 'power-rates', since: '2027-01-15', cat: 'ECONOMY', imp: 3, weight: 1, cooldown: 700,
  when: { gt: { power: 1.15 } },                       // conditions
  effects: { anger: [0.06, 0.05, 0.02], conf: -0.05 }, // what changes
  h: 'Heils Pippin power rates now the highest in the region at {pct}% above last year',
  b: 'Households in Ilog report bills larger than a week\'s wages…',
  src: { t: 'DOE: Philippines power rates now highest in SEA (2026)', u: 'https://…' } }
```

The full list of fields, conditions and effects is at the top of `data/issues.js`. Rules for a live world:

- **Set `since` to a future date.** An issue only becomes eligible from that day, so the past is untouched. A past date rewrites history that visitors have already read.
- **Never rename or reuse an `id`.**
- **Fictionalize.** Keep real names, parties and brands out of headlines; the article goes in `src`, where the Herald shows it as "Pattern drawn from".
- Check balance with `node tools/headless.js 10 36` before deploying.

New *kinds* of schemes (with their own exposé, inquiry and trial chain) live in `SCHEMES` and `EXPOSE` inside `sim.js`. They are engine changes, so take a snapshot first.

## What the simulation models

- **Politicians** (mayor, vice mayor, six councilors, appointed engineer and treasurer) have greed, honesty, fear, charisma and wealth. They run 14 scheme types, from ghost flood walls and budget insertions to permit extortion of investors. Greed drifts with impunity and peer behaviour, so reformers can be corrupted, and rival clans leak each other's deals.
- **Justice** runs as exposé → council inquiry (often whitewashed by allies) → Ombudsman → years-long trial. Conviction odds are low and lower for big fish. Contractors can turn witness. Every acquittal raises impunity; every conviction lowers it and frightens peers.
- **Citizens** (each agent stands for about 100 residents) have class, district, anger, trust, memory, awareness, susceptibility to vote buying and a protest threshold. Protests spread by a threshold cascade: plaza rally → mass march → People Power, which can oust the mayor or end in a crackdown.
- **Life and death.** People age, have children, and die of old age, illness, floods, crime or hired killings. Children inherit their parents' memory, loyalties and grudges, and a child of a murdered activist may run for office or take revenge. Politicians' heirs either continue the family legacy or break with it publicly.
- **Self-learning agents (engine 4: neural networks).** Each political family has its own small neural network, written from scratch in `sim.js` (softsign activations, online gradient descent, no library). It has 12 inputs (impunity, audit, press, Ombudsman, police, protest size, election nearness, own fear, own scandals, services, outbreak, council control), 10 hidden units and 14 outputs, one predicted payoff per scheme type. The predictions decide which scheme to run and how often to scheme at all. When a scheme's outcome lands (hidden for two years, exposed, jail or ouster), the network trains on the situation it decided in. Heirs who continue a legacy inherit the trained network; heirs who break with it start fresh. A shared 7→6→1 "street" network learns whether marches win anything, from how past protests ended, and that prediction, blended with each citizen's inherited belief, moves people toward or away from the plaza. Only + and * are used in the networks, so every V8 browser computes identical weights and every visitor sees the same minds. The engine-3 lookup tables are distilled into the networks on load.
- **Faith (engine 5).** The town starts with three fictional faiths: a majority parish, a disciplined church that votes as a bloc, and a minority faith rooted in Bukid. Residents can found new ones. Schisms split off over tithes or politics, reform movements grow out of the protest crowd, and cults form around a self-proclaimed prophet when hunger and disasters bite. Children inherit their parents' faith, and people convert, especially in hard times. A larger, less tolerant faith discriminates against a smaller one in hiring, renting, schools, sermons and vandalism, and rarely in deadly riots. Those members then find jobs harder to get and grow angrier. Bloc-voting faiths endorse candidates, sometimes in exchange for favours. Cults hide abuse until ex-members talk, after which a probe either stalls under a protective mayor or ends in a police siege (surrender, escape or a deadly raid). Doomsday dates fail, and faiths fade when their fervour cools or their prophet dies. The council can pass an anti-discrimination ordinance or a "morality ordinance" against smaller faiths. Patterns come from public reporting on bloc voting, the 2023 Socorro "cult" Senate probe, the 2024 siege of a Davao church compound, and surveys of bias against Muslim Filipinos. Every faith and leader is invented.
- **Taxes, fairness and infrastructure loans (engine 7).** Each tax lands differently on poor, middle-class and rich residents. Sales levies and daily fees for vendors and tricycle drivers take the biggest share of a poor family's income. Payroll and property tax squeeze the middle class. The rich are protected by exemptions, old property values and evasion. Mayors borrow for infrastructure (irrigation, bridges, farm roads, drainage, hospitals, a port) from four kinds of lenders: a foreign state bank that names its own contractor and takes town revenue as collateral, a development bank with open bidding, a state bank and town bonds. Loans have interest, grace periods and terms, and are repaid every year out of the budget. Borrowing is capped at 20% of regular income, as in the Local Government Code, but family-run councils stretch the cap. A greedy mayor can pad the loan; the project then costs more, often never works, and must still be repaid. When payments squeeze the budget, a reform council taxes Burol estates, idle land and evaders. A family council raises fees and levies on the poor, reassesses riverside homes while keeping Burol at old values, and grants amnesty to big delinquents. Over-taxation drives evasion, shrinks small business and angers residents, and can lead to vendor strikes, homeowner marches and tax-delinquency auctions of poor families' homes. Missed payments bring penalty restructuring, a cut credit rating or a lender seizing its collateral. If debt passes about four years of budget, the national government takes over the town's finances and writes part of it off. Patterns come from PIDS research on TRAIN's tax burden, the 2024 property valuation reform, the Chico River irrigation loan, and the country's record ₱17.71 trillion debt at the end of 2025.
- **Disasters, aid and mutual help (engine 6).** Typhoons, monsoon floods, leptospirosis after the water recedes, dengue outbreaks, a rare pandemic with lockdowns and waves, El Niño drought, earthquakes, market fires and eruptions of Mount Pippin. Each disaster opens a crisis with a relief need. Officials then choose. Honest ones and reformers deliver aid quietly. Others hand out relief bags printed with their faces ("epal"). The greedy ask for an emergency fund, skip bidding, and turn it into a scandal: overpriced relief packs, a ghost evacuation center, rotting relief goods, a drained calamity fund or sham rehabilitation contracts. Each of these can be exposed later. Citizens who get nothing paint "Nasaan ang tulong?" on a roof. Neighbors step in with donations and community pantries, which a hostile mayor may red-tag. After each crisis every resident updates a learned "help" habit. It grows most when the state failed or stole and neighbors filled the gap, and children inherit it. Over decades, a town whose relief keeps being stolen learns to look after itself. Which disasters strike, who is in office, what their networks have learned and how strong the habit is all differ, so no two runs or crises play out the same way. The live world everyone sees is still one shared history.
- **Population growth (engine 3).** Births follow a fertility rate that falls as education rises and prices and hunger bite. Jobs pull migrants in and joblessness pushes them out. New homes follow population, and when lots run out the town sprawls onto rice land, costing farm jobs. Booms can overshoot into unemployment and hunger, then shrink back. The town is capped at 150,000 residents (1,500 agents) to keep page loads fast.
- **Elections every six game years.** Dynasties field relatives when term limits bite. There is vote buying and ayuda, reform slates grow with public anger, and celebrity and mystery candidates appear.
- **Economy.** Taxes and a regressive sales levy (raised when budgets run short), evasion by the rich, prices versus wages, jobs (farms, shops, government, investors), unemployment, hunger, debt and debt service, overseas work and remittances, nurse emigration, and education quality passed to the next generation.
- **Uneven healthcare.** Access to care differs by district and class. Poor residents far from care die younger.
- **AI investors** arrive when confidence (governance, services, power reliability, taxes, stability) is high and leave after scandals, extortion or unrest. They bring jobs and also data-center power and water strain, demolitions and reclamation.
- **Environment.** A typhoon season tests the flood walls; ghost walls fail and get exposed. Sachet waste clogs drains, and data centers draw on the river.

## Research the patterns draw from

All sources are listed in-page under "Sources and method" and on each story. The corruption patterns come from the 2025 flood-control scandal, the PDAF pork-barrel scam, OVP confidential-fund receipts, Pharmally, the DepEd laptops, the PhilHealth fund transfer, the "pastillas" scheme, the Bamban POGO mayor, the Estrada jueteng plunder case, the sugar import probe, the Makati parking building, and the NBN-ZTE and fertilizer fund scandals. Social and economic patterns come from PIDS (TRAIN taxes, out-of-pocket health costs, dynasties), SWS hunger surveys, the World Bank on learning poverty, DOE power rates, BSP/PSA FDI data, DHSUD housing, CPJ on red-tagging, Greenpeace on sachets, reporting on scam hubs and data centers, and the ICC case on drug-war killings. Disaster patterns come from the COA findings on Yolanda relief goods left to spoil, the 2020 Taal eruption displacing over 26,000 families, the Palace order that relief packs must not carry officials' names, and the Maginhawa community pantry that kept going after organizers were red-tagged. Many of the underlying reports are allegations, not convictions. The town and everyone in it are fictional.

## Learning libraries, if you want to go further

The built-in networks are about 60 lines, have no dependencies and are deterministic, so every visitor sees the same lessons. A laptop or phone runs them in milliseconds, so no special hardware is needed. For richer learning:
- [REINFORCEjs](https://cs.stanford.edu/people/karpathy/reinforcejs/) (Karpathy): tabular TD, Q-learning, SARSA and Deep Q-Networks in plain JavaScript. It is the closest drop-in for agents with small state spaces.
- [RL.ts](https://github.com/StoneT2000/rl-ts) and [ReImproveJS](https://github.com/fjrdomingues/ReImproveJS): deep RL on TensorFlow.js, with WebGL acceleration.

Deep RL in the browser is not bit-for-bit reproducible across GPUs. Train offline in Node, then ship the learned weights as data, the same way `snapshot.js` ships state.

## Roadmap ideas

- Optional LLM-written articles: a small server runs the same engine, asks a model to rewrite each templated story, and caches the text by story id so every visitor still sees the same words.
- A shared archive page per election.
- More districts, a provincial layer, national elections and a second town for migration.

## Known limits

- **Cross-browser determinism.** Replay has been verified identical on V8 (Chrome, Edge, Node). `Math.sin` and `Math.pow` are not guaranteed bit-identical in Safari or Firefox, so their towns could drift slightly. Publishing a fresh `snapshot.js` periodically (`node tools/make-snapshot.js`) bounds any drift to the period since the last checkpoint.
- **Fonts.** Google Fonts load where allowed; otherwise the page falls back to Impact and system sans-serif.
