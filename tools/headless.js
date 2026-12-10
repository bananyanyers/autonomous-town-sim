#!/usr/bin/env node
/* Run many worlds fast to check balance. Usage: node tools/headless.js [seeds=10] [years=36] */
const HP = require('../sim.js');
const seeds = +(process.argv[2] || 10), years = +(process.argv[3] || 36);
for (let sd = 1; sd <= seeds; sd++) {
  const S = HP.create(sd * 7919), t = Date.now(); HP.advance(S, years * 365);
  const I = HP.indicators(S);
  console.log(`seed ${sd} ${Date.now() - t}ms | stolen ${HP.peso(S.stolen)} | uprisings ${S.uprisings} | era ${I.era} | jobless ${(S.ec.unemp * 100).toFixed(0)}% | hungry ${(S.ec.hunger * 100).toFixed(0)}% | investors ${S.inv.filter(i => i.st === 'ok').length} | presidents ${S.elections.map(e => e.party).join(',')}`);
}
