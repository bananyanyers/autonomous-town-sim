#!/usr/bin/env node
/* Freeze the live world into snapshot.js so visitors resume from it instead of replaying from day 0.
   Run this BEFORE you change engine rules (sim.js): the snapshot keeps the history visitors have
   already seen, and the new rules apply from the snapshot day forward.
   Usage: node tools/make-snapshot.js [seed] [--fresh]  (default seed 20261002)
   --fresh ignores the old snapshot and replays a brand-new world from day 0 (use when the setting itself changes). */
const fs = require('fs'), path = require('path');
const HP = require(path.join(__dirname, '..', 'sim.js'));
const args = process.argv.slice(2), fresh = args.includes('--fresh'), seed = +(args.find(a => !a.startsWith('--')) || 20261002);
const prev = (() => { try { const ctx = { window: {} }; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'snapshot.js'), 'utf8'))(ctx.window); return ctx.window.HP_SNAPSHOT; } catch (e) { return null; } })();
const S = prev && !fresh ? HP.restore(prev) : HP.create(seed);
const day = HP.gameNow(Date.now()).day;
HP.advance(S, day);
const snap = JSON.parse(HP.snapshot(S));
fs.writeFileSync(path.join(__dirname, '..', 'snapshot.js'), '/* Checkpoint generated ' + new Date().toISOString() + ' at game day ' + day + ' */\nwindow.HP_SNAPSHOT = ' + JSON.stringify(snap) + ';\n');
console.log('snapshot written: day', day, 'engine', snap.engine, Math.round(JSON.stringify(snap).length / 1024) + ' KB');
