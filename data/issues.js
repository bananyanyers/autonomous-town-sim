/* Kapuluan (Philippine national simulation) — world-problem catalog. ADD NEW ENTRIES HERE; no engine changes needed.
   Each entry is drawn from a real, published news article (src). The engine checks every
   eligible entry once a month; when its conditions hold it may fire, change the economy and
   people, and print a story in the Herald.

   FIELDS
   id        unique string (never reuse or rename an id once published)
   since     ISO date the entry becomes active. ALWAYS use a date in the future when you add an
             entry to a live world; a past date rewrites history that visitors have already seen.
   cat       newspaper section: ECONOMY, HEALTH, SCHOOLS, ENVIRONMENT, CRIME, MARKET, POLITICS, TOWN
   imp       importance 1–5 (4+ appears in the chronicle and can steer the camera)
   weight    monthly chance multiplier when conditions hold (1 ≈ once every few years)
   cooldown  minimum game days between firings
   when      conditions, all must hold. Keys:
               trapo:true|false   president belongs to a family/machine bloc (true) or reform (false)
               deficit:true       treasury ran a deficit last year
               gt / lt: { field: value }  fields: unemp, prices, hunger, impunity, debtRatio, conf,
                                  tax, outage, services, healthGap, anger, ofw, protest
               season:'typhoon'   June–November only
               campaign:true      only during campaign season
               sector:'dc'|'bpo'|'plant'  an AI investor of this kind is operating in country
               investors:true     any AI investor is operating in country
   effects   what happens. Keys (all optional):
               prices, tax, levy, evasion, conf, power, services, health, edu, audit, press,
               impunity, trust, dikes (added to flood-wall quality), housing
               anger: [poor, middle, rich]   added to citizens' anger by class
               deaths: n      poor citizens in the district who die (uneven care, violence, disaster)
               displaced: n   homes in the district reduced to rubble
               emigrate: n    working-age citizens who leave to work overseas
               investorExit: true   the least committed AI investor leaves
   district  0 Makati, 1 Luzon, 2 Visayas, 3 Mindanao, 4 Bicol (default 4)
   h, b      headline and body. Placeholders: {mayor} {district} {investor} {n} {pct} {amount}
   src       { t: article title, u: article URL }
*/
(function (root) {
const ISSUES = [
  { id: 'train-levy', since: '2026-10-02', cat: 'ECONOMY', imp: 3, weight: 1.4, cooldown: 900,
    when: { trapo: true, deficit: true },
    effects: { tax: 0.02, levy: 0.015, prices: 0.04, anger: [0.08, 0.04, 0.01], conf: -0.04 },
    h: 'Senate passes "TRAIN 2" tax package: fuel, sachet and business levies up',
    b: 'With the treasury short, {mayor} signed new excise and business taxes. Economists warn consumption taxes take a bigger bite from poor households. Tricycle fares rose by ₱3 the next morning.',
    src: { t: 'PIDS: More Filipinos dragged into poverty by higher taxes under TRAIN', u: 'https://pids.gov.ph/details/more-filipinos-dragged-into-poverty-by-higher-taxes-under-train' } },
  { id: 'fuel-shock', since: '2026-10-02', cat: 'ECONOMY', imp: 2, weight: 0.6, cooldown: 900, when: {},
    effects: { prices: 0.05, power: 0.06, anger: [0.06, 0.03, 0.0] },
    h: 'Oil price spike passes straight to pumps; jeepney and tricycle fares climb',
    b: 'Transport groups in the Visayas held a one-day strike. Farmers in Mindanao say diesel for water pumps now costs more than the harvest earns.',
    src: { t: 'PIDS: Impacts of TRAIN fuel excise taxes on employment and poverty', u: 'https://pids.gov.ph/publication/policy-notes/impacts-of-train-fuel-excise-taxes-on-employment-and-poverty' } },
  { id: 'power-rates', since: '2026-10-02', cat: 'ECONOMY', imp: 3, weight: 1, cooldown: 700, when: { gt: { power: 1.15 } },
    effects: { anger: [0.06, 0.05, 0.02], conf: -0.05 },
    h: 'Philippine power rates now the highest in the region at {pct}% above last year',
    b: 'Households in Bicol report bills larger than a week\'s wages. The power distributor blames spot-market prices; consumers blame the regulator, chaired by a cousin of {mayor}.',
    src: { t: 'DOE: Philippines power rates now highest in SEA (2026)', u: 'https://www.philstar.com/nation/2026/07/21/2543545/doe-philippines-power-rates-now-highest-sea' } },
  { id: 'brownout', since: '2026-10-02', cat: 'ECONOMY', imp: 2, weight: 1.2, cooldown: 400, when: { gt: { outage: 0.25 } },
    effects: { anger: [0.04, 0.04, 0.02], conf: -0.03 },
    h: 'Red alert: rotating brownouts hit the Luzon grid for a {n}th night',
    b: 'Supply cannot meet demand. Hospitals in Luzon run on generators; families in Bicol sleep on rooftops for the breeze.',
    src: { t: 'PE2: Data center boom may push power prices higher', u: 'https://business.inquirer.net/604355/pe2-data-center-boom-may-push-power-prices-higher' } },
  { id: 'dc-thirst', since: '2026-10-02', cat: 'ENVIRONMENT', imp: 3, weight: 1, cooldown: 900, when: { sector: 'dc' },
    effects: { power: 0.05, health: -0.02, anger: [0.05, 0.03, 0.0], trust: -0.02 },
    h: '{investor}\'s AI data center draws river water; wells in Bicol run dry',
    b: 'The facility says it recycles its cooling water. Residents queue at the barangay hall for water rations while the data center\'s lights never go out.',
    src: { t: 'The environmental price of the AI boom (Philstar, 2026)', u: 'https://www.philstar.com/nation/2026/10/25/2565467/environmental-price-ai-boom' } },
  { id: 'hospital-deposit', since: '2026-10-02', cat: 'HEALTH', imp: 4, weight: 0.7, cooldown: 700, when: { gt: { healthGap: 0.35 } }, district: 4,
    effects: { deaths: 1, anger: [0.07, 0.03, 0.0], trust: -0.02 },
    h: 'Turned away: Bicol mother dies after hospital asks for ₱50,000 deposit',
    b: 'Families pay {pct}% of health costs out of their own pockets. The public hospital had no doctor on duty; the private hospital in Makati had beds but wanted cash first.',
    src: { t: 'PIDS: Out-of-pocket health costs higher for elderly, women, poor, rural Filipinos', u: 'https://pids.gov.ph/details/news/press-releases/out-of-pocket-health-costs-higher-for-elderly-women-poor-rural-pinoys-pids-study' } },
  { id: 'nurse-exodus', since: '2026-10-02', cat: 'HEALTH', imp: 2, weight: 1, cooldown: 400, when: { lt: { services: 0.6 } },
    effects: { health: -0.05, emigrate: 3 },
    h: 'Provincial hospital loses its last three nurses to jobs abroad',
    b: 'A nurse in the Philippines earns a fraction of what the same job pays overseas. One nurse now covers the whole ward on night shifts.',
    src: { t: 'Highly-educated Filipinos as OFWs: a double-edged sword for PH', u: 'https://newsinfo.inquirer.net/1938802/highly-educated-filipinos-as-ofws-a-double-edged-sword-for-ph' } },
  { id: 'learning-poverty', since: '2026-10-02', cat: 'SCHOOLS', imp: 3, weight: 0.7, cooldown: 1000, when: { lt: { services: 0.55 } },
    effects: { edu: -0.04, anger: [0.02, 0.03, 0.01] },
    h: 'Nine in ten Grade 4 pupils in the Philippines cannot read a simple story',
    b: 'Classrooms in Bicol hold 60 children in two shifts. The education department\'s laptop budget, a teacher noted, was spent years ago.',
    src: { t: 'World Bank backs better learning for 21 million Filipino students (2026)', u: 'https://www.worldbank.org/en/news/press-release/2026/04/03/world-bank-backs-better-learning-for-21-million-filipino-students' } },
  { id: 'demolition', since: '2026-10-02', cat: 'TOWN', imp: 4, weight: 0.9, cooldown: 700, when: { investors: true, trapo: true }, district: 4,
    effects: { displaced: 6, anger: [0.08, 0.02, 0.0], housing: 0.03 },
    h: 'Demolition crews clear riverbank homes in Bicol for "{investor} access road"',
    b: 'About {n}00 informal settlers lost their homes before dawn. Relocation is promised to a site two hours away with no jobs and no water.',
    src: { t: 'PH\'s worsening housing backlog (Philstar/PIDS, 2025)', u: 'https://www.philstar.com/business/2025/02/09/2420183/phls-worsening-housing-backlog' } },
  { id: 'hunger', since: '2026-10-02', cat: 'ECONOMY', imp: 4, weight: 1.2, cooldown: 365, when: { gt: { hunger: 0.2 } },
    effects: { anger: [0.06, 0.02, 0.0], trust: -0.03 },
    h: 'Survey: {pct}% of Filipino families went hungry at least once in three months',
    b: 'Hunger is concentrated in Bicol and Mindanao. Half of all households now rate themselves poor.',
    src: { t: 'SWS: Hunger rises in Q3 2025 (Philstar)', u: 'https://www.philstar.com/headlines/2025/11/07/2485387/hunger-rises-q3-sws' } },
  { id: 'rice-emergency', since: '2026-10-02', cat: 'MARKET', imp: 4, weight: 1.3, cooldown: 500, when: { gt: { prices: 1.18 } },
    effects: { prices: -0.04, anger: [0.04, 0.02, 0.0] },
    h: 'Food security emergency declared as rice prices refuse to fall',
    b: 'The National Food Authority released old buffer stocks at a capped price. Farmers say a third of the sacks are "aging" rice; traders say prices will drop "soon."',
    src: { t: 'DA chief declares food security emergency on rice (2025)', u: 'https://www.da.gov.ph/da-chief-declares-food-security-emergency-on-rice/' } },
  { id: 'scam-hub', since: '2026-10-02', cat: 'CRIME', imp: 4, weight: 0.8, cooldown: 900, when: { gt: { impunity: 0.6 } }, district: 2,
    effects: { impunity: -0.03, conf: -0.03, press: 0.01 },
    h: 'Raid on "AI customer service" compound in the Visayas frees {n}0 trafficked scam workers',
    b: 'Investigators say the operation ran romance and crypto scams using AI-cloned voices, protected by monthly payments to local officials. The owners had relocated from a hub banned years ago.',
    src: { t: 'Philippines thought POGOs were gone. Corruption and AI still power them (SCMP)', u: 'https://scmp.com/week-asia/politics/article/3370281/philippines-thought-pogos-were-gone-corruption-and-ai-still-power-them' } },
  { id: 'red-tag', since: '2026-10-02', cat: 'POLITICS', imp: 3, weight: 1, cooldown: 400, when: { trapo: true, gt: { protest: 0.04 } },
    effects: { press: -0.04, anger: [0.02, 0.04, 0.02] },
    h: 'Herald reporters and protest leaders red-tagged as "enemies of the state" by a government task force',
    b: 'Rights groups warn that being labelled this way has preceded violence. The Herald will keep publishing.',
    src: { t: 'CPJ: Red-tagging of journalists looms over Philippine elections', u: 'https://cpj.org/2022/05/red-tagging-of-journalists-looms-over-philippine-elections/' } },
  { id: 'troll-farm', since: '2026-10-02', cat: 'POLITICS', imp: 2, weight: 2, cooldown: 400, when: { campaign: true },
    effects: { trust: 0.03, press: -0.02 },
    h: 'Hundreds of new accounts praise {mayor} overnight; researchers trace them to one office',
    b: 'The pages share identical posts within seconds and attack anyone who mentions the flood walls. The office lease is paid by a contractor.',
    src: { t: 'Reuters Institute: Navigating malign influence campaigns in the Philippines', u: 'https://reutersinstitute.politics.ox.ac.uk/navigating-malign-influence-campaigns-philippines-guide-journalists-and-newsrooms' } },
  { id: 'reclamation', since: '2026-10-02', cat: 'ENVIRONMENT', imp: 3, weight: 0.7, cooldown: 1200, when: { investors: true }, district: 4,
    effects: { emigrate: 2, anger: [0.06, 0.02, 0.0], services: -0.01 },
    h: 'River-mouth reclamation for {investor} campus ends fishing for Bicol families',
    b: 'Dredgers filled the shallows where families have fished for generations. An environmental impact study "has yet to be done," the government admits.',
    src: { t: 'Hold companies accountable for fisherfolk displaced by Manila Bay reclamation', u: 'https://philstar.com/climate-and-environment/2023/08/09/2287391/hold-companies-accountable-fisherfolk-displaced-manila-bay-reclamation-group' } },
  { id: 'sachet-drains', since: '2026-10-02', cat: 'ENVIRONMENT', imp: 2, weight: 1.2, cooldown: 365, when: { season: 'typhoon' },
    effects: { dikes: -0.04 },
    h: 'Sachets and plastic bags choke Luzon drains days before the rains',
    b: 'Engineers say most drains are clogged with garbage and silt. Garbage collection was contracted to a firm owned by a senator\'s in-law.',
    src: { t: 'Greenpeace: Comprehensive flood control must include a national ban on sachets', u: 'https://www.greenpeace.org/philippines/press/66598/greenpeace-comprehensive-flood-control-must-include-national-ban-on-sachets/' } },
  { id: 'drug-war', since: '2026-10-02', cat: 'CRIME', imp: 5, weight: 0.5, cooldown: 1500, when: { trapo: true, gt: { impunity: 0.65 } }, district: 4,
    effects: { deaths: 3, anger: [0.07, 0.04, 0.0], press: -0.03, trust: -0.04 },
    h: '"Oplan Linis Bayan": {n} killed in night raids in Bicol; families say victims were unarmed',
    b: 'Police say all fought back. Neighbors say the men were taken from their homes. Human rights lawyers are collecting testimony for an international court.',
    src: { t: 'Why has the Philippines arrested ex-President Duterte on ICC warrant? (Al Jazeera)', u: 'https://www.aljazeera.com/news/2025/3/11/why-has-the-philippines-arrested-ex-president-duterte-on-icc-warrant' } },
  { id: 'debt-burden', since: '2026-10-02', cat: 'ECONOMY', imp: 3, weight: 1, cooldown: 700, when: { gt: { debtRatio: 0.6 } },
    effects: { services: -0.02, conf: -0.03 },
    h: 'Debt payments now swallow {pct}% of the national budget',
    b: 'The government borrowed to cover deficits for years. Interest now costs more than the health and school budgets combined.',
    src: { t: 'Government debt climbs to record ₱19.1 trillion (Philstar, 2026)', u: 'https://www.philstar.com/business/2026/07/31/2545863/government-debt-climbs-record-p191-trillion' } },
  { id: 'fdi-chill', since: '2026-10-02', cat: 'ECONOMY', imp: 3, weight: 1.2, cooldown: 500, when: { investors: true, gt: { impunity: 0.6 } },
    effects: { conf: -0.06, investorExit: true },
    h: 'Graft scandals chill investment; {investor} shelves expansion and cuts jobs',
    b: 'Foreign investors say they are "watching governance closely." Approved investment pledges to the country fell by half this year.',
    src: { t: 'Corruption scandal clouds FDI outlook (Philstar, 2025)', u: 'https://www.philstar.com/business/2025/11/26/2489832/corruption-scandal-clouds-fdi-outlook' } },
  { id: 'remittances', since: '2026-10-02', cat: 'ECONOMY', imp: 2, weight: 1, cooldown: 700, when: { gt: { ofw: 0.08 } },
    effects: { anger: [-0.03, -0.01, 0.0] },
    h: 'Money from family abroad now keeps one in {n} Filipino households afloat',
    b: 'Remittances fund school fees and new concrete houses in Mindanao. Children grow up seeing their parents on video calls.',
    src: { t: 'PIDS: Beyond remittances — holistic policymaking for OFWs', u: 'https://pids.gov.ph/details/news/press-releases/beyond-remittances-pids-study-calls-for-holistic-policymaking-for-ofws' } }
];
if (typeof module !== 'undefined' && module.exports) module.exports = ISSUES; else root.HP_ISSUES = ISSUES;
})(this);
