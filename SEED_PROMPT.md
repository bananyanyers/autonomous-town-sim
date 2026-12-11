# Seed prompt: build your own living town or country

Copy the prompt below into Claude, or any capable coding model, to build a world like the Kapuluan Herald (a self-running Philippines; formerly the town of Heils Pippin) for another country, city or theme. Replace the bracketed choices. Ask the model to research before it writes code.

---

Build an autonomous, observer-only "living town" simulation as a static web page that anyone can visit.

**Premise.** Either [COUNTRY] at national scale with real offices, regions and agencies but invented officials (the reference build does this for the Philippines: President, Senate, Congress, COA, Ombudsman, Sandiganbayan; one presidential term), or a fictional town called [TOWN NAME] in [COUNTRY/REGION]. At national scale, let each agent stand for a fixed number of people and each scheme for a program of many contracts, and scale money and casualty figures to match. AI politicians scam AI citizens, using patterns drawn from publicly reported corruption cases in [COUNTRY]. AI citizens live, work, remember, protest, sometimes rebel, and vote every [6] game years. The viewer cannot intervene. Their only interaction is reading the town's newspaper and opening stories, which moves the camera to where each story happened. The game never ends: reform and entrenched corruption are eras, not endings.

**Research first.** Search recent, reputable news and research for:
1. Major corruption scandals and their mechanics: ghost projects, kickback percentages, fake NGOs, confidential funds, overpriced procurement, import cartels, vote buying, dynasties.
2. Everyday problems: taxes and who bears them, prices versus wages, unemployment, hunger, healthcare access by region and class, education, housing, power and water, debt, migration and remittances, disasters, environmental damage, press freedom, political violence.
3. How foreign investment responds to governance and stability.

Keep a source list with URLs. Cite only what the searches actually returned. Fictionalize every person, party and company. Many reports are allegations, so never use real names.

**Time.** 1 real minute = 1 game hour. Derive the world from a fixed seed plus the real clock since a fixed epoch, and replay day by day on load. Every visitor then sees the same world at the same moment, it keeps living while the page is closed, and it needs no server. Choose the epoch so the first election is a few real days after launch. Use a seeded PRNG for every decision; the simulation core must never call Math.random. Add snapshot/restore so rule changes don't rewrite the history people have already seen.

**Agents.**
- *Politicians:* greed, honesty, fear, charisma and wealth. They run schemes, collude, feud, leak rivals' deals, field relatives when term-limited, buy votes, and hire killers when threatened. Greed drifts with impunity and with what their peers do.
- *Justice:* exposure through audit, press, disasters, whistleblowers and rivals, then inquiry, prosecution and trial. Low conviction odds, lowest for big fish. Acquittals raise impunity.
- *Citizens:* class, district, age, job, anger, trust, memory, awareness and vote-buying susceptibility. A threshold-cascade protest model escalates rally → mass march → uprising, which can oust the head of government or end in a crackdown.
- *Life cycle:* birth, aging, natural and unnatural death (disaster, untreated illness, crime, assassination, revenge). Children inherit their parents' memory, loyalties and grudges. Heirs continue or renounce a family's legacy.
- *Learning:* give each political family a small from-scratch neural network (situation inputs → predicted payoff per scheme), trained online by gradient descent on real outcomes, plus a shared citizen network predicting whether protest wins. Use only + and * so all browsers agree. Hidden schemes are rewarded and exposure or jail is punished; protest wins raise citizens' belief that marching works, while crackdowns and fatigue lower it. Heirs inherit or reject the lessons.
- *Faith:* fictional faiths that residents found, split and leave: churches, breakaway congregations, reform movements and cults with prophets and failed doomsday dates. Children inherit faith, bigger intolerant faiths discriminate against smaller ones (jobs, housing, schools, rare riots), bloc-voting churches endorse candidates, and abusive cults face exposure, stalled probes or police sieges. Never name or mock a real religion.
- *Disasters and aid:* the country's real hazards (typhoons, floods, outbreaks, a pandemic, drought, earthquakes, fires, eruptions). Each opens a crisis with a relief need. Officials help, campaign with relief, or turn the emergency fund into a scandal that can be exposed later. Citizens demand aid, and neighbors fill the gap with pantries and donations. Each resident carries a learned, inheritable habit of helping that grows when the state fails.
- *Taxes and loans:* model who pays each tax by class (regressive levies and fees, exemptions and evasion for the rich), infrastructure loans with interest, grace periods, a legal debt-service cap and collateral, padded projects that fail but must still be repaid, and councils that cover repayments with fair or unfair taxes. Add tax revolts, delinquency auctions, restructuring, collateral seizure and a national takeover.
- *Population:* births tied to a fertility rate that falls with education, migration pulled by jobs, and housing growth that sprawls onto farmland. Cap the agent count to keep replay fast.
- *Economy:* taxes, regressive levies and evasion, jobs by sector, prices and wages, hunger, debt, migration and remittances, uneven healthcare.
- *Islands and local government:* if the country is an archipelago, draw it from simplified real coastlines. Give each island group its own production and needs, and ship surpluses along real sea routes with limited capacity, so typhoons, disease bans, smuggling and checkpoint fees show up in island prices. Add cities and provinces with their own mayors and governors, three-year terms, term limits that families pass to relatives, local schemes and their own audits.
- *Foreign AI investors:* they enter when confidence is high, leave after scandal, extortion or unrest, and bring both jobs and side effects.

**Data-driven issues.** Keep world problems in a separate data file. Each entry has an id, an activation date, conditions, effects, headline and body templates, and a source article. People can then add news-based events without touching the engine.

**Look.** A 3D voxel ("3D pixel") overworld in an isometric view that keeps north up, with islands, sea lanes and ships, a camera that tours one town at a time, districts, a river, flood walls, ghost-project signboards, mansions that grow with stolen wealth, investor buildings, crowds that gather when people protest, typhoons, floods, day and night, and brownouts. Beside it, a newspaper feed with section filters, plus panels for officials (declared versus lifestyle wealth), vital signs, the economy, healthcare access by district, investors and a chronicle. Add a "While you were away" digest for returning visitors.

**Verify.** Run the core headless in Node across many seeds and decades. Confirm that elections fire on schedule, uprisings happen only occasionally, and outcomes vary between seeds (entrenchment, reform, relapse). Confirm that replay is deterministic and that snapshot/restore matches a full replay. Take a browser screenshot on desktop and mobile with no console errors.

---

Reference implementation: the autonomous-town-sim repository (`index.html`, `sim.js`, `data/issues.js`, `tools/`). Read `README.md` for the architecture, hosting and data rules.
