/* Kapuluan TV: a voxel "news photo" for every Herald story.
   Clicking a story builds a small 3D pixel scene of the event (flood, protest, courtroom, raid...),
   renders it at low resolution and scales it up with hard pixels. A broadcast overlay sits on top:
   the channel bug, a LIVE tag, the headline chyron, and a card linking the real-life news report the
   event is patterned on. Scenes involving death or abuse are blurred, the way a broadcaster would. */
(function (root) {
  const W = 256, H = 144;
  let renderer = null, scene = null, cam = null, raf = 0, anim = [], host = null, t0 = 0;

  // real-life parallels for stories that carry no source of their own
  const PARALLEL = {
    port: 'ferry', checkpoint: 'eo41', cityhall: 'mandanas',
    flood: 'typhoon', weather: 'typhoon', crime: 'pressKill', obituary: 'typhoon', protest: 'march', court: 'bigfish', inquiry: 'discaya',
    money: 'flood', election: 'votebuy', faith: 'incvote', cult: 'socorro', raid: 'kojc', bias: 'faithbias', market: 'x_rice-emergency',
    invest: 'fdi', tax: 'train', auction: 'rpvara', infra: 'chico', eruption: 'taal', quake: 'yolanda', fire: 'yolanda', drought: 'x_rice-emergency', pantry: 'pantry', relief: 'epal', pandemic: 'pharmally', health: 'hospital', school: 'x_learning-poverty', council: 'dynasty', env: 'x_reclamation', town: 'dynasty', hub: 'pogo'
  };

  function pickScene(n) {
    const t = (n.h + ' ' + n.b).toLowerCase(), c = n.cat;
    if (c === 'TRADE') return /checkpoint|pass-through|bans pork|truckers/.test(t) ? 'checkpoint' : /hearing|senate/.test(t) ? 'inquiry' : /rice costs|prices|market/.test(t) && !/ship|port|ferr/.test(t) ? 'market' : 'port';
    if (c === 'LOCAL') return /checkpoint|bans pork|pass-through|truckers/.test(t) ? 'checkpoint' : /quarry/.test(t) ? 'env' : /local elections|wins|violence|shot/.test(t) ? 'election' : 'cityhall';
    if (/compound|sect leader|prophet|chosen|world did not end|cult|holy ark|kingdom of|divine mission|celestial|last light/.test(t)) return /surround|raid|standoff|surrender|tunnel|barricade/.test(t) ? 'raid' : 'cult';
    if (/^after the |nasaan ang tulong/.test(t)) return 'relief';
    if (/tax-delinquency auction|lose homes at/.test(t)) return 'auction';
    if (/daily fee|sales levy|vendor and tricycle|strike against new fees|assessor|reassess|idle-land|amnesty|delinquents|excise|vat exemptions|valuation law|train 2/.test(t)) return 'tax';
    if (/\bloan\b|exim|bonds|takes over the country|does not work|opens$|restructures|finances; /.test(t) && !/EXPOSÉ/.test(c)) return 'infra';
    if (/EXPOSÉ|BUDGET|COURT|INQUIRY/.test(c)) { /* scandals keep their own scenes */ }
    else if (/taal volcano|erupts|ashfall/.test(t)) return 'eruption';
    else if (/earthquake|magnitude/.test(t)) return 'quake';
    else if (/fire guts|blaze|stalls lost/.test(t)) return 'fire';
    else if (/el niño|drought|fields crack/.test(t)) return 'drought';
    else if (/pantry|pantries|take what you need/.test(t)) return 'pantry';
    else if (/face printed|tulong mula|relief packs|wades into/.test(t)) return 'relief';
    else if (/pandemic|lockdown|oxygen|wave \d/.test(t)) return 'pandemic';
    if (c === 'FAITH') return /clash|chapel|vandal/.test(t) ? 'bias' : /refuse|turns away|landlord|preacher|bullied/.test(t) ? 'bias' : 'faith';
    if (!/EXPOSÉ|BUDGET|COURT|INQUIRY|COUNCIL|ELECTION/.test(c) && /flood|submerge|typhoon|evacuat|displaced/.test(t)) return c === 'WEATHER' && !/flood|submerge/.test(t) ? 'weather' : 'flood';
    if (c === 'WEATHER') return 'weather';
    if (c === 'PROTEST' || /march|rally|people power|protest/.test(t)) return 'protest';
    if (c === 'COURT') return 'court';
    if (c === 'INQUIRY' || /hearing|inquiry|senate/.test(t)) return 'inquiry';
    if (c === 'CRIME') return 'crime';
    if (c === 'OBITUARY') return 'obituary';
    if (c === 'ELECTION' || /vote|ballot|candidate|proclaimed/.test(t)) return 'election';
    if (/offshore|hub|fingerprint/.test(t)) return 'hub';
    if (c === 'EXPOSÉ' || c === 'BUDGET' || c === 'FARMS' || c === 'TECH' || /kickback|₱|ghost/.test(t)) return 'money';
    if (/investor|ai-run|data cent|plant|call center|pulls out/.test(t)) return 'invest';
    if (c === 'HEALTH' || /clinic|hospital|outbreak/.test(t)) return 'health';
    if (c === 'SCHOOLS') return 'school';
    if (c === 'MARKET' || /rice|price|market|fuel/.test(t)) return 'market';
    if (c === 'ECONOMY') return 'invest';
    if (c === 'ENVIRONMENT') return 'env';
    if (c === 'COUNCIL' || c === 'POLITICS') return 'council';
    return 'town';
  }
  const SENSITIVE = /dead|killed|shot|dies|died|death|body|bodies|abuse|child marriage|riot|clash|murder|hitman|gunmen|martyr/i;

  function rnd(seed) { let x = (seed * 2654435761) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

  function init() {
    if (renderer) return true;
    if (!root.THREE) return false;
    const T = root.THREE;
    try { renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: false }); } catch (e) { return false; }
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    renderer.domElement.className = 'tvcanvas';
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(38, W / H, 0.1, 200);
    return true;
  }

  const t0txt = n => (n.h + ' ' + n.b).toLowerCase();
  function build(kind, n) {
    const T = root.THREE, r = rnd(n.id + 7);
    while (scene.children.length) { const o = scene.children.pop(); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }
    anim = [];
    const night = n.hr != null && (n.hr < 6 || n.hr > 18);
    scene.background = new T.Color(night ? '#1b2440' : kind === 'eruption' ? '#8f8a82' : kind === 'flood' || kind === 'weather' ? '#7f8c99' : kind === 'drought' ? '#e6d9a8' : '#9fd3f2');
    scene.add(new T.HemisphereLight(night ? 0x8899cc : 0xffffff, 0x445533, night ? 0.5 : 0.7));
    const sun = new T.DirectionalLight(0xffffff, night ? 0.35 : 0.75); sun.position.set(5, 10, 6); scene.add(sun);
    const G = new T.BoxGeometry(1, 1, 1);
    const box = (x, y, z, w, h, d, col, o) => { const m = new T.Mesh(G, new T.MeshLambertMaterial({ color: col, transparent: !!(o && o.alpha), opacity: o && o.alpha || 1, emissive: o && o.glow ? col : 0x000000 })); m.scale.set(w, h, d); m.position.set(x + w / 2, y + h / 2, z + d / 2); scene.add(m); return m; };
    const SK = ['#8d5524', '#c68642', '#e0ac69', '#a0662d'], SH = ['#d4202a', '#2f6fd6', '#ffcc00', '#1f9d55', '#ffffff', '#e8772e', '#8e44ad', '#222'];
    const person = (x, z, o) => { o = o || {}; const y = o.y || 0, s = o.shirt || SH[Math.floor(r() * SH.length)];
      box(x, y, z, 0.12, 0.32, 0.12, '#2c3e50'); box(x + 0.14, y, z, 0.12, 0.32, 0.12, '#2c3e50');
      const b = box(x - 0.02, y + 0.32, z - 0.02, 0.3, 0.38, 0.18, s); const h = box(x + 0.03, y + 0.72, z + 0.0, 0.2, 0.2, 0.16, SK[Math.floor(r() * SK.length)]);
      box(x + 0.02, y + 0.9, z - 0.01, 0.22, 0.07, 0.18, '#1a1a1a');
      let sign = null; if (o.sign) { box(x + 0.12, y + 0.7, z + 0.02, 0.04, 0.6, 0.04, '#7a5a35'); sign = box(x - 0.15, y + 1.15, z, 0.55, 0.32, 0.04, o.sign); }
      if (o.bob) anim.push(tt => { const k = Math.abs(Math.sin(tt * 4 + x * 3 + z)) * 0.06; b.position.y = y + 0.51 + k; h.position.y = y + 0.82 + k; if (sign) sign.position.y = y + 1.31 + k; });
      return b; };
    const ground = (col, size) => { box(-size / 2, -0.2, -size / 2, size, 0.2, size, col || '#6dbb4f'); box(-20, -0.25, -20, 40, 0.04, 40, '#5f9a48'); };
    const house = (x, z, wall, roof, h) => { h = h || 1; box(x, 0, z, 1.2, h, 1.2, wall); box(x - 0.1, h, z - 0.1, 1.4, 0.15, 1.4, roof); box(x + 0.35, h * 0.35, z - 0.01, 0.25, 0.25, 0.02, '#fff7c9'); };
    const tarp = (x, y, z, col) => { box(x, y, z, 1.2, 0.6, 0.03, col); box(x + 0.1, y + 0.1, z - 0.01, 0.4, 0.4, 0.02, '#e0ac69'); box(x + 0.6, y + 0.35, z - 0.01, 0.5, 0.1, 0.02, '#ffffff'); box(x + 0.6, y + 0.15, z - 0.01, 0.4, 0.08, 0.02, '#ffffff'); };
    const rain = (count) => { for (let k = 0; k < count; k++) { const d = box((r() - 0.5) * 10, r() * 6, (r() - 0.5) * 8, 0.02, 0.3, 0.02, '#cfe3f5', { alpha: 0.7 }); const sp = 3 + r() * 2; anim.push(tt => { d.position.y = 6 - ((tt * sp + k) % 6); }); } };
    let target = [0, 0.8, 0], dist = 9, hgt = 3.9;
    switch (kind) {
      case 'flood': {
        ground('#5d6b4a', 14);
        for (let k = 0; k < 5; k++) house(-4 + k * 1.8, -1 + (k % 2) * 1.6, ['#f4e4c1', '#e9a9a0', '#a9d1e8'][k % 3], ['#b8432f', '#2e6db4', '#3f8f5a'][k % 3], 1.3);
        const water = box(-7, 0, -7, 14, 0.9, 14, '#6e8a96', { alpha: 0.82 }); anim.push(tt => { water.position.y = 0.45 + Math.sin(tt * 1.3) * 0.05; });
        for (let k = 0; k < 4; k++) person(-3.8 + k * 1.8, -0.8 + (k % 2) * 1.6, { y: 1.45, bob: false });
        const boat = box(1.5, 0.85, 1.8, 1.6, 0.25, 0.6, '#d35400'); person(1.9, 1.95, { y: 1.1, shirt: '#ffcc00' }); anim.push(tt => { boat.position.x = 2.3 + Math.sin(tt * 0.6) * 0.6; });
        box(-5.5, 0, 2.5, 0.08, 2.2, 0.08, '#555'); box(-6.1, 1.8, 2.5, 1.4, 0.6, 0.05, '#ffcc00'); box(-6, 2.0, 2.48, 1.2, 0.1, 0.02, '#333'); box(-6, 2.2, 2.48, 0.8, 0.08, 0.02, '#333');
        rain(90); hgt = 4.4; break; }
      case 'eruption': {
        ground('#8d877c', 16);
        for (let l = 0; l < 6; l++) box(-6 + l * 0.7, l * 0.8 - 0.2, -9 + l * 0.7, 12 - l * 1.4, 0.8, 6 - l * 0.7, l > 3 ? '#5b534b' : '#6b7c55');
        const lava = box(-0.8, 4.6, -6.6, 1.6, 0.2, 1.4, '#ff5a1f', { glow: true }); anim.push(tt => { lava.material.emissive.setHSL(0.04, 1, 0.35 + Math.sin(tt * 4) * 0.1); });
        for (let k = 0; k < 16; k++) { const a = box(0, 5, -6, 1, 1, 1, k % 3 ? '#7d7872' : '#5e5a55', { alpha: 0.85 }); anim.push(tt => { const ph = (tt * 0.12 + k / 16) % 1, sc = 0.6 + ph * 3.2; a.scale.set(sc, sc, sc); a.position.set(Math.sin(k * 2.3) * ph * 2 + ph * 3, 5.2 + ph * 7, -6.5 + ph); }); }
        for (let k = 0; k < 60; k++) { const d = box((r() - 0.5) * 12, r() * 6, (r() - 0.5) * 8, 0.05, 0.05, 0.05, '#b8b2a8'); const sp = 0.4 + r() * 0.5; anim.push(tt => { d.position.y = 6 - ((tt * sp + k * 0.1) % 6); }); }
        for (let k = 0; k < 3; k++) { house(-4 + k * 2.4, 1, '#d8d2c4', '#8f8a82', 1); box(-4 + k * 2.4, 1.15, 1, 1.2, 0.12, 1.2, '#c9c4ba'); }
        for (let k = 0; k < 6; k++) person(-3.5 + k * 1.2, 3.2, { shirt: SH[k], bob: true }); box(3.2, 0, 3, 2, 0.9, 1, '#2e6db4'); box(3.2, 0.9, 3, 0.7, 0.5, 1, '#2e6db4');
        target = [0, 2, -1]; dist = 14; hgt = 5.5; break; }
      case 'quake': {
        ground('#a08f78', 14);
        house(-4, -1.5, '#f4e4c1', '#b8432f', 1.3); house(2.6, -1.5, '#a9d1e8', '#2e6db4', 1.3);
        for (let k = 0; k < 14; k++) { const w = 0.3 + r() * 0.5; box(-1.6 + r() * 3, r() * 0.4, -1.8 + r() * 1.6, w, 0.18, 0.3 + r() * 0.3, k % 3 ? '#cfc4b2' : '#9e9688'); }
        box(-1.5, 0, -2, 0.15, 1.1, 0.15, '#8a8a8a'); box(-1.5, 1.0, -2, 1.6, 0.12, 0.12, '#8a8a8a'); box(-3, 0.01, 0.4, 6, 0.02, 0.12, '#3a2f2a'); box(0.5, 0.01, 0.4, 0.12, 0.02, 2, '#3a2f2a');
        for (let k = 0; k < 5; k++) person(-2.5 + k * 1.1, 1.4, { shirt: k === 2 ? '#ffcc00' : SH[k] }); box(-0.4, 1.8, -2.4, 0.08, 0.08, 0.08, '#ffffff');
        const sh = scene.children.slice(); anim.push(tt => { const j = Math.sin(tt * 40) * 0.03 * Math.max(0, Math.sin(tt * 0.8)); for (const o of sh) if (o.isMesh) o.position.x += j - (o.userData.j || 0), o.userData.j = j; });
        break; }
      case 'fire': {
        ground('#5d5752', 14);
        for (let i = 0; i < 5; i++) { const x = -4.5 + i * 1.9; box(x, 0, -1.5, 1.4, 0.4, 0.9, '#2b2522'); box(x + 0.1, 0.4, -1.4, 0.1, 0.9, 0.1, '#1b1714'); }
        for (let k = 0; k < 24; k++) { const f = box(-4.5 + r() * 9, 0.4, -1.4 + r() * 0.8, 0.3, 0.5, 0.3, k % 2 ? '#ff7a1a' : '#ffcc00', { glow: true }); const sp = 1.4 + r(); anim.push(tt => { const ph = (tt * sp + k * 0.3) % 1; f.position.y = 0.5 + ph * 1.6; f.scale.set(0.3 * (1 - ph) + 0.05, 0.5 * (1 - ph) + 0.05, 0.3 * (1 - ph) + 0.05); }); }
        for (let k = 0; k < 10; k++) { const sm = box(-3 + r() * 6, 2, -1.5, 1, 1, 1, '#4a4644', { alpha: 0.7 }); anim.push(tt => { const ph = (tt * 0.2 + k / 10) % 1; sm.position.y = 2 + ph * 5; sm.scale.setScalar(0.6 + ph * 2); }); }
        box(2.5, 0, 2, 2.6, 1, 1.1, '#c0392b'); box(2.5, 1, 2, 0.9, 0.5, 1.1, '#c0392b'); for (let k = 0; k < 4; k++) person(-3 + k * 1.2, 2.5, { shirt: '#ffcc00' });
        break; }
      case 'drought': {
        ground('#b49a5c', 14);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { box(-5 + i * 1.7, 0, -3 + j * 1.4, 1.5, 0.05, 1.2, '#c4a96a'); box(-5 + i * 1.7 + 0.7, 0.05, -3 + j * 1.4, 0.04, 0.01, 1.2, '#7a6440'); box(-5 + i * 1.7, 0.05, -3 + j * 1.4 + 0.6, 1.5, 0.01, 0.04, '#7a6440'); for (let k = 0; k < 3; k++) box(-4.8 + i * 1.7 + k * 0.45, 0.05, -2.8 + j * 1.4, 0.06, 0.2, 0.06, '#9c8a4a'); }
        box(-6, -0.05, 3, 12, 0.05, 1, '#8a7b5a'); const sun2 = box(4, 6, -6, 1.6, 1.6, 0.2, '#ffcc33', { glow: true }); anim.push(tt => { sun2.material.emissive.setHSL(0.13, 1, 0.45 + Math.sin(tt * 2) * 0.05); });
        person(-1, 0.3, { shirt: '#ffffff' }); person(1, -1, { shirt: '#2f6fd6' }); box(-0.6, 0, 0.8, 0.4, 0.3, 0.3, '#b98b55');
        break; }
      case 'pandemic': {
        ground('#8b8f94', 14);
        box(-6, 0, -0.2, 12, 0.08, 0.4, '#f4f1e6'); box(-1.2, 0, -0.5, 0.15, 1.1, 0.15, '#d4202a'); box(-1.2, 1.0, -0.5, 2.6, 0.15, 0.15, '#d4202a'); const bar = box(-1.2, 1.0, -0.5, 2.6, 0.15, 0.15, '#ffffff'); bar.visible = false;
        box(-3.5, 0, -2.5, 1.6, 1.4, 1.4, '#f2f2f2'); box(-3.6, 1.4, -2.6, 1.8, 0.1, 1.6, '#2f6fd6'); box(-3.2, 0.9, -1.11, 0.9, 0.3, 0.02, '#d4202a');
        for (let k = 0; k < 3; k++) { person(-2.8 + k * 1.3, -1.2, { shirt: '#2f6fd6' }); box(-2.75 + k * 1.3, 0.75, -1.03, 0.22, 0.08, 0.02, '#ffffff'); }
        for (let k = 0; k < 9; k++) { person(-4 + k * 1.0, 1.4 + (k % 2) * 0.3, { shirt: SH[k % 8] }); box(-3.95 + k * 1.0, 0.76, 1.58 + (k % 2) * 0.3, 0.22, 0.08, 0.02, '#ffffff'); box(-4.1 + k * 1.0, 0, 1.3 + (k % 2) * 0.3, 0.5, 0.01, 0.5, '#ffcc00'); }
        box(3, 0, -3, 1.2, 1.6, 0.8, '#bfc6cc'); for (let k = 0; k < 4; k++) box(3.1 + k * 0.28, 0, -2.1, 0.2, 0.6, 0.2, '#2fb36b');
        break; }
      case 'relief': {
        ground('#d3c19a', 14); box(-4, 0, -3.5, 8, 2.2, 1.2, '#f2e3a4'); box(-4.1, 2.2, -3.6, 8.2, 0.15, 1.4, '#2f7d4a');
        tarp(-2.7, 1.1, -2.32, '#e8772e'); tarp(0.8, 1.1, -2.32, '#e8772e');
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { box(-2.2 + i * 0.5, j * 0.5, -1.4, 0.42, 0.48, 0.35, '#f4f1e6'); box(-2.12 + i * 0.5, j * 0.5 + 0.12, -1.06, 0.26, 0.26, 0.01, '#e0ac69'); }
        person(1.4, -1.4, { shirt: '#e8772e' }); const cam2 = box(2.2, 0.9, -0.6, 0.3, 0.22, 0.2, '#222'); person(2.1, -0.4, { shirt: '#222' }); anim.push(tt => { cam2.material.emissive.setHex(Math.sin(tt * 5) > 0.93 ? 0xffffff : 0); });
        for (let k = 0; k < 10; k++) person(-4 + k * 0.8, 1.2 + (k % 2) * 0.5, { shirt: SH[k % 8] });
        break; }
      case 'tax': {
        ground('#b7b2a6', 12);
        for (let i = 0; i < 4; i++) { const x = -4 + i * 2.1; box(x, 0, -1.5, 1.6, 0.7, 1, '#c79d62'); box(x - 0.1, 1.5, -1.6, 1.8, 0.08, 1.2, ['#d4202a', '#ffcc00', '#2f6fd6', '#1f9d55'][i]); for (let k = 0; k < 2; k++) box(x + k * 1.5, 0, -1.55, 0.06, 1.5, 0.06, '#666'); person(x + 0.6, -2.2, { shirt: SH[i + 2] }); }
        person(0.2, 0.6, { shirt: '#f4f1e6' }); box(0.5, 0.75, 0.55, 0.35, 0.25, 0.05, '#ffffff'); box(-0.3, 0, 0.9, 0.5, 0.75, 0.4, '#5d4037');
        for (let k = 0; k < 6; k++) { const c = box(0.1 + k * 0.05, 0.75 + k * 0.03, 1.0, 0.12, 0.02, 0.12, '#ffcc33', { glow: true }); anim.push(tt => { c.position.y = 0.76 + ((tt * 0.6 + k * 0.17) % 1) * 0.5; }); }
        box(-5, 0, 2, 0.08, 1.8, 0.08, '#555'); box(-5.6, 1.5, 2, 1.3, 0.55, 0.05, '#ffffff'); box(-5.5, 1.75, 1.98, 1.1, 0.1, 0.02, '#d4202a'); box(-5.5, 1.58, 1.98, 0.8, 0.07, 0.02, '#333');
        for (let k = 0; k < 6; k++) person(-3 + k * 1.1, 2.2, { shirt: SH[k], bob: true, sign: k % 2 ? '#ffffff' : null });
        break; }
      case 'auction': {
        ground('#7cae52', 14); house(-3.5, -1.5, '#f4e4c1', '#b8432f', 1.2); house(-1, -1.5, '#a9d1e8', '#2e6db4', 1.2); house(1.5, -1.5, '#e9a9a0', '#3f8f5a', 1.2);
        for (const hx of [-3.5, 1.5]) { box(hx + 0.2, 0.3, -0.29, 0.8, 0.5, 0.03, '#ffcc00'); box(hx + 0.28, 0.55, -0.31, 0.64, 0.08, 0.02, '#d4202a'); box(hx + 0.28, 0.4, -0.31, 0.5, 0.06, 0.02, '#333'); }
        box(-0.5, 0, 1, 1.4, 0.8, 0.6, '#5d4037'); person(0, 0.6, { y: 0, shirt: '#222' }); const g = box(0.5, 0.85, 1.1, 0.25, 0.1, 0.1, '#3e2723'); anim.push(tt => { g.position.y = 0.9 + Math.max(0, Math.sin(tt * 2)) * 0.2; });
        for (let k = 0; k < 3; k++) person(2.4 + k * 0.6, 2, { shirt: '#ffffff' });
        for (let k = 0; k < 5; k++) person(-4 + k * 0.9, 2.6, { shirt: SH[k + 1] }); box(-4.4, 0, 3.3, 0.9, 0.5, 0.6, '#b98b55'); box(-3.4, 0, 3.3, 0.6, 0.4, 0.5, '#8a6a3f');
        break; }
      case 'infra': {
        ground('#a6a198', 14); const river = box(-7, -0.15, 0.5, 14, 0.1, 2.6, '#5b8aa6'); anim.push(tt => { river.material.color.setHSL(0.56, 0.3, 0.48 + Math.sin(tt) * 0.02); });
        box(-6, 0.9, 1.1, 12, 0.25, 1.4, '#b7b9bd'); for (let k = 0; k < 4; k++) box(-4.5 + k * 3, -0.1, 1.5, 0.4, 1.0, 0.6, '#9c9a94');
        box(-6, 1.15, 1.1, 12, 0.12, 0.06, '#d4202a'); box(-6, 1.15, 2.44, 12, 0.12, 0.06, '#d4202a');
        const crane = box(3.5, 0, -3, 0.3, 4.5, 0.3, '#f39c12'); box(1.2, 4.4, -3, 4, 0.2, 0.2, '#f39c12'); const hook = box(1.6, 3, -3, 0.1, 1.4, 0.1, '#333'); anim.push(tt => { hook.position.x = 1.7 + Math.sin(tt * 0.5) * 1.4; });
        box(-4, 0, -3, 3, 1.4, 0.1, '#ffffff'); box(-3.9, 0.9, -3.05, 2.8, 0.3, 0.02, '#c0392b'); box(-3.9, 0.5, -3.05, 2, 0.15, 0.02, '#333'); box(-3.9, 0.25, -3.05, 2.4, 0.12, 0.02, '#333');
        for (let k = 0; k < 6; k++) person(-4.5 + k * 1.1, -1.6, { shirt: k === 2 ? '#e8772e' : SH[k] }); box(-2.3, 0.9, -1.4, 1.4, 0.05, 0.05, '#d4202a');
        break; }
      case 'pantry': {
        ground('#c8b48a', 14); house(-5, -3, '#f4e4c1', '#b8432f', 1.4); house(3.4, -3, '#a9d1e8', '#2e6db4', 1.4);
        box(-1.5, 0, -1.4, 3, 0.8, 1.2, '#c8a45a'); for (const ox of [-1.5, 1.4]) box(ox, 0, -1.4, 0.1, 2.1, 0.1, '#b89a52'); box(-1.7, 2.1, -1.6, 3.4, 0.08, 1.6, '#d4202a');
        box(-1.3, 0.8, -1.3, 0.8, 0.3, 0.5, '#7cbf4a'); box(-0.3, 0.8, -1.3, 0.7, 0.3, 0.5, '#f4f1e6'); box(0.6, 0.8, -1.3, 0.7, 0.25, 0.5, '#e8772e');
        box(-1.2, 1.5, -1.43, 2.4, 0.45, 0.03, '#ffffff'); box(-1.05, 1.7, -1.45, 2.1, 0.08, 0.02, '#1f9d55'); box(-1.05, 1.56, -1.45, 1.4, 0.06, 0.02, '#333');
        for (let k = 0; k < 9; k++) person(-3.5 + k * 0.85, 0.6 + (k % 3) * 0.55, { shirt: SH[k % 8], bob: k % 2 === 0 });
        break; }
      case 'weather': {
        ground('#5f8f42', 14); rain(140);
        for (let k = 0; k < 6; k++) { const px = -4 + k * 1.6; box(px, 0, -1.5, 0.15, 2.4, 0.15, '#8a6a3f'); const fr = box(px - 0.6, 2.3, -1.6, 1.3, 0.15, 0.35, '#3f9a3a'); anim.push(tt => { fr.rotation.z = Math.sin(tt * 3 + k) * 0.35 - 0.3; }); }
        house(-1, 1, '#a9d1e8', '#2e6db4', 1); const roof = box(1.4, 1.6, 0.8, 1.2, 0.08, 1.0, '#9aa3ab'); anim.push(tt => { roof.position.set(1.4 + (tt * 0.8) % 4, 1.6 + Math.sin(tt * 2) * 0.4, 0.8); roof.rotation.z = tt * 2; });
        for (let k = 0; k < 10; k++) { const w = box(-6, 0.5 + r() * 3, -3 + r() * 6, 1.2, 0.03, 0.03, '#ffffff', { alpha: 0.6 }); const sp = 4 + r() * 3; anim.push(tt => { w.position.x = -6 + ((tt * sp + k) % 12); }); }
        break; }
      case 'protest': {
        ground('#d3c19a', 14); box(-4, 0, -4, 8, 2.4, 1.2, '#f4f2ec'); for (let k = 0; k < 7; k++) box(-3.6 + k * 1.15, 0, -2.85, 0.18, 2.4, 0.18, '#ffffff'); box(-4.2, 2.4, -4.2, 8.4, 0.25, 1.6, '#b8432f');
        box(-2.5, 1.5, -2.7, 5, 0.6, 0.04, '#ffffff'); box(-2.3, 1.65, -2.72, 4.6, 0.12, 0.02, '#d4202a'); box(-2.3, 1.85, -2.72, 3, 0.12, 0.02, '#111');
        const signs = ['#ffffff', '#ffcc00', '#ffffff', '#d4202a'];
        for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) person(-3.8 + i * 0.85 + r() * 0.2, -1 + j * 0.8 + r() * 0.2, { bob: true, sign: (i + j) % 3 === 0 ? signs[(i + j) % 4] : null });
        hgt = 3.6; break; }
      case 'court': case 'inquiry': {
        ground('#8b6b4a', 12); box(-6, 0, -4, 12, 3.5, 0.2, '#d9cfb8');
        if (kind === 'court') { box(-1.5, 0, -3.2, 3, 1.2, 1, '#5d4037'); box(-1.6, 1.2, -3.3, 3.2, 0.12, 1.2, '#4e342e'); person(-0.15, -3.0, { y: 0.9, shirt: '#111' }); box(-2.8, 1.8, -3.85, 0.9, 1.3, 0.05, '#2f6fd6'); box(-2.8, 2.6, -3.84, 0.9, 0.5, 0.05, '#d4202a'); box(-2.8, 1.8, -3.84, 0.3, 1.3, 0.05, '#ffffff');
          box(-0.4, 0, 0, 0.8, 1, 0.5, '#6d4c41'); person(-0.15, 0.6, { shirt: '#ff8c00' }); const g = box(0.6, 1.33, -2.6, 0.3, 0.12, 0.12, '#3e2723'); anim.push(tt => { g.position.y = 1.39 + Math.max(0, Math.sin(tt * 2.5)) * 0.25; }); }
        else { box(-4, 0, -2.6, 8, 0.8, 0.9, '#3e2723'); for (let k = 0; k < 6; k++) { person(-3.6 + k * 1.3, -2.9, { y: 0.0, shirt: SH[k % 4] }); box(-3.4 + k * 1.3, 0.8, -2.1, 0.04, 0.3, 0.04, '#111'); }
          box(-0.6, 0, 0.6, 1.2, 0.8, 0.6, '#5d4037'); person(-0.15, 1.3, { shirt: '#ffffff' }); box(-0.05, 0.8, 0.9, 0.04, 0.3, 0.04, '#111'); for (let k = 0; k < 3; k++) { const f = box(-3 + k * 3, 0.2, 3, 0.4, 0.3, 0.3, '#222'); anim.push(tt => { f.material.emissive.setHex(Math.sin(tt * 6 + k) > 0.95 ? 0xffffff : 0); }); } }
        for (let k = 0; k < 8; k++) person(-3.5 + k, 2.2 + (k % 2) * 0.6, { shirt: SH[(k + 3) % 8] });
        break; }
      case 'money': case 'hub': {
        ground('#6dbb4f', 12);
        if (kind === 'hub') { box(-2, 0, -2.5, 4, 3, 3, '#24262f'); for (let k = 0; k < 5; k++) { const s = box(-2.05, 0.4 + k * 0.5, -2.55, 4.1, 0.08, 3.1, '#ff3ea5', { glow: true }); anim.push(tt => { s.visible = Math.sin(tt * 3 + k) > -0.6; }); } box(-3, 0, 1, 6, 0.05, 0.05, '#ffcc00'); for (let k = 0; k < 4; k++) person(-2 + k * 1.2, 2, { shirt: '#1d3f8f' }); hgt = 3.4; break; }
        box(-3.5, 0, -2.5, 0.12, 2.6, 0.12, '#555'); box(-4.4, 2.1, -2.5, 2, 1, 0.06, '#ffcc00'); box(-4.2, 2.75, -2.52, 1.6, 0.14, 0.02, '#111'); box(-4.2, 2.45, -2.52, 1.1, 0.12, 0.02, '#111'); box(-4.2, 2.2, -2.52, 0.6, 0.12, 0.02, '#d4202a');
        box(-3.8, 0, -1.8, 3, 0.15, 0.6, '#9c9a94'); box(-3.8, 0, -1.8, 0.6, 0.35, 0.6, '#9c9a94');
        box(0.5, 0, -1.2, 2.6, 0.75, 1.4, '#5d4037');
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 1 + ((i + j) % 4); k++) box(0.7 + i * 0.45, 0.75 + k * 0.12, -1.0 + j * 0.42, 0.38, 0.1, 0.3, k % 2 ? '#3f8f5a' : '#5fae4c');
        for (let k = 0; k < 6; k++) { const p = box(0.4 + r() * 2.4, 2.5 + r() * 2, -1 + r() * 1.2, 0.3, 0.02, 0.4, '#ffffff'); const sp = 0.5 + r(); anim.push(tt => { p.position.y = 3.5 - ((tt * sp + k) % 3); p.rotation.y = tt * sp; }); }
        person(3.4, -0.6, { shirt: '#222' }); person(-0.6, 0.6, { shirt: '#ffffff' });
        break; }
      case 'crime': {
        ground('#3d3f45', 12); box(-6, 0, -1, 12, 0.02, 2, '#55575c'); for (let k = 0; k < 6; k++) box(-5 + k * 2, 0.02, -0.05, 0.8, 0.01, 0.1, '#f4f1e6');
        box(-1.2, 0.02, 0.2, 1.1, 0.14, 0.45, '#f4f4f4'); box(-3, 0.5, -1.6, 6, 0.05, 0.04, '#ffcc00'); for (let k = 0; k < 4; k++) box(-3 + k * 2, 0, -1.62, 0.06, 0.55, 0.06, '#666');
        const car = box(1.6, 0, 1.2, 1.8, 0.6, 0.9, '#f4f4f4'); box(1.6, 0.6, 1.3, 1.1, 0.35, 0.7, '#1d3f8f'); const l1 = box(2.0, 0.95, 1.4, 0.2, 0.1, 0.2, '#ff0000', { glow: true }), l2 = box(2.3, 0.95, 1.4, 0.2, 0.1, 0.2, '#0044ff', { glow: true }); anim.push(tt => { const s = Math.sin(tt * 10) > 0; l1.visible = s; l2.visible = !s; });
        box(-4.5, 0, 0.6, 1.1, 0.4, 0.3, '#222'); box(-4.6, 0, 0.55, 0.3, 0.3, 0.4, '#111'); box(-3.7, 0, 0.55, 0.3, 0.3, 0.4, '#111');
        person(0.4, -0.5, { shirt: '#1d3f8f' }); person(-2.8, 1.5, { shirt: '#1d3f8f' }); for (let k = 0; k < 5; k++) person(-4 + k * 1.6, -3, { shirt: SH[k] });
        for (let k = 0; k < 4; k++) { box(-5 + k * 3.2, 0, -4.5, 0.1, 3, 0.1, '#444'); box(-5 + k * 3.2, 3, -4.5, 0.5, 0.1, 0.2, '#ffe9a8', { glow: true }); }
        break; }
      case 'obituary': {
        ground('#6b5a45', 10); box(-1.5, 0, -0.6, 3, 0.8, 1.1, '#f4f1e6'); box(-1.6, 0.8, -0.7, 3.2, 0.15, 1.3, '#d9d4c7');
        for (let k = 0; k < 8; k++) { box(-2 + k * 0.55, 0, 1.2, 0.12, 0.35, 0.12, '#fff7c9'); const fl = box(-1.99 + k * 0.55, 0.35, 1.21, 0.1, 0.12, 0.1, '#ffb300', { glow: true }); anim.push(tt => { fl.scale.y = 0.12 + Math.abs(Math.sin(tt * 9 + k)) * 0.06; }); }
        for (let k = 0; k < 6; k++) box(-2.5 + k, 0, -1.6, 0.4, 0.5, 0.4, ['#ffffff', '#ffcc00', '#d4202a'][k % 3]);
        for (let k = 0; k < 6; k++) person(-3 + k * 1.1, 2.4, { shirt: '#111' });
        box(-0.5, 1.0, -1.6, 1, 1.2, 0.05, '#111'); box(-0.4, 1.1, -1.58, 0.8, 1, 0.02, '#c68642');
        break; }
      case 'election': {
        ground('#d9d4c7', 12); box(-5, 0, -3.5, 10, 2.6, 0.2, '#f2e3a4'); box(-4.6, 1.2, -3.32, 2, 1, 0.02, '#2f7d4a');
        box(-0.5, 0, -1.6, 1, 0.8, 0.7, '#f4f4f4'); box(-0.45, 0.8, -1.55, 0.9, 0.5, 0.6, '#ffffff', { alpha: 0.6 }); box(-0.2, 1.3, -1.3, 0.4, 0.02, 0.06, '#111');
        for (let k = 0; k < 7; k++) person(-0.2 + (k % 2) * 0.1, -0.4 + k * 0.6, { shirt: SH[k % 8] });
        for (let k = 0; k < 4; k++) tarp(-4.8 + k * 2.6, 1.6, -3.36, ['#e8772e', '#2f6fd6', '#e8772e', '#1f9d55'][k]);
        const env = box(2.5, 0.9, 0.5, 0.35, 0.22, 0.02, '#f2e9d0'); anim.push(tt => { env.position.x = 2.5 + Math.sin(tt * 1.5) * 0.4; });
        person(2.6, 0.4, { shirt: '#e8772e' }); person(3.3, 0.6, { shirt: '#ffffff' });
        break; }
      case 'faith': case 'bias': case 'cult': case 'raid': {
        ground(kind === 'cult' || kind === 'raid' ? '#7cae52' : '#d3c19a', 14);
        if (kind === 'cult' || kind === 'raid') {
          for (const [x, z, w, d] of [[-4, -4, 8, 0.15], [-4, 2, 8, 0.15], [-4, -4, 0.15, 6], [4, -4, 0.15, 6.15]]) box(x, 0, z, w, 1.1, d, '#8d7b5c');
          box(-1.5, 0, -2.5, 3, 1.8, 2, '#d9cfb8'); box(-1.7, 1.8, -2.7, 3.4, 0.2, 2.4, '#c0392b'); box(-0.2, 2, -1.7, 0.4, 2.2, 0.4, '#d9cfb8'); const st = box(-0.35, 4.1, -1.85, 0.7, 0.7, 0.7, '#ffd84a', { glow: true }); anim.push(tt => { st.rotation.y = tt; });
          if (kind === 'raid') { for (let k = 0; k < 8; k++) person(-3.5 + k, 3.4, { shirt: '#1d3f8f' }); for (let k = 0; k < 9; k++) person(-3.6 + k * 0.85, 1.2, { shirt: '#ffffff', bob: true }); box(-4.5, 1.3, 2.8, 9, 0.04, 0.04, '#ffcc00'); }
          else for (let k = 0; k < 10; k++) person(-3 + (k % 5) * 1.4, -0.4 + Math.floor(k / 5) * 1.0, { shirt: '#ffffff', bob: true });
        } else {
          box(-1.5, 0, -3.5, 3, 2.2, 2, '#f4f1e6'); box(-1.7, 2.2, -3.7, 3.4, 0.25, 2.4, kind === 'bias' ? '#2fa37a' : '#3d6fb0'); box(-0.25, 2.45, -2.9, 0.5, 1.6, 0.5, '#f4f1e6'); box(-0.15, 4.05, -2.75, 0.3, 0.6, 0.06, '#e8d27a'); box(-0.35, 4.35, -2.75, 0.7, 0.12, 0.06, '#e8d27a'); box(-0.4, 0, -1.52, 0.8, 1.3, 0.04, '#6b4e2e');
          if (kind === 'bias') { for (let k = 0; k < 5; k++) box(-1.3 + k * 0.5, 0.6 + (k % 2) * 0.4, -1.49, 0.4, 0.12, 0.02, '#d4202a'); box(1.2, 1.2, -1.49, 0.4, 0.4, 0.02, '#222'); for (let k = 0; k < 4; k++) person(-2 + k * 1.2, 1.2, { shirt: SH[k + 2] }); }
          else for (let k = 0; k < 12; k++) { const p = person(-3 + (k % 4) * 1.2, 0.2 + Math.floor(k / 4) * 1.0, { shirt: '#ffffff' }); const c = box(-2.75 + (k % 4) * 1.2, 0.9, 0.05 + Math.floor(k / 4) * 1.0, 0.05, 0.12, 0.05, '#ffb300', { glow: true }); anim.push(tt => { c.visible = Math.sin(tt * 7 + k) > -0.8; }); }
        }
        hgt = 3.8; break; }
      case 'market': {
        ground('#b7b2a6', 12);
        for (let i = 0; i < 4; i++) { const x = -4 + i * 2.1; box(x, 0, -1.5, 1.6, 0.7, 1, '#c79d62'); box(x - 0.1, 1.5, -1.6, 1.8, 0.08, 1.2, ['#d4202a', '#ffcc00', '#2f6fd6', '#1f9d55'][i]); for (let k = 0; k < 2; k++) box(x + k * 1.5, 0, -1.55, 0.06, 1.5, 0.06, '#666'); for (let k = 0; k < 3; k++) box(x + 0.15 + k * 0.45, 0.7, -1.3, 0.35, 0.35, 0.5, '#f2e9d0'); box(x + 0.3, 0.95, -0.49, 1, 0.45, 0.02, '#111'); box(x + 0.4, 1.12, -0.48, 0.6, 0.12, 0.01, '#ffcc00'); }
        for (let k = 0; k < 8; k++) person(-4 + k * 1.1, 1.2 + (k % 2) * 0.6, { bob: false });
        break; }
      case 'invest': {
        ground('#6dbb4f', 14); box(-3, 0, -3, 6, 2.2, 3, '#e8edf2'); box(-3.1, 2.2, -3.1, 6.2, 0.15, 3.2, '#0d7a5f');
        for (let k = 0; k < 10; k++) { const l = box(-2.8 + k * 0.58, 0.6, -0.02, 0.3, 0.12, 0.04, '#00e5ff', { glow: true }); anim.push(tt => { l.visible = Math.sin(tt * 5 + k * 1.7) > 0; }); }
        box(-2, 2.35, -2.5, 1, 0.6, 1, '#9aa3ab'); box(0.5, 2.35, -2.5, 1, 0.6, 1, '#9aa3ab'); const fan = box(-1.9, 2.97, -2.4, 0.8, 0.04, 0.12, '#333'); anim.push(tt => { fan.rotation.y = tt * 8; });
        box(3.6, 0, -2, 0.2, 4.5, 0.2, '#f39c12'); box(2.2, 4.4, -2, 3, 0.15, 0.15, '#f39c12');
        for (let k = 0; k < 6; k++) person(-3 + k * 1.2, 1.2, { shirt: '#ffcc00' });
        break; }
      case 'health': {
        ground('#d9d4c7', 12); box(-3, 0, -3.5, 6, 2.2, 2, '#f7f7f7'); box(-3.1, 2.2, -3.6, 6.2, 0.15, 2.2, '#b9c2c9'); box(-0.15, 1.4, -1.49, 0.3, 0.8, 0.02, '#d4202a'); box(-0.4, 1.65, -1.49, 0.8, 0.3, 0.02, '#d4202a');
        for (let k = 0; k < 12; k++) person(-4.5 + k * 0.8, -0.6 + (k % 3) * 0.2, { shirt: SH[k % 8] });
        box(2.5, 0, 0.8, 1.6, 0.45, 0.7, '#ffffff'); person(2.9, 0.9, { y: 0.45, shirt: '#a9d1e8' });
        break; }
      case 'school': {
        ground('#c8b48a', 12); box(-4, 0, -3, 8, 3, 0.15, '#f2e3a4'); box(-2.5, 1, -2.84, 5, 1.6, 0.04, '#2f4f3a'); for (let k = 0; k < 4; k++) box(-2.2 + k * 1.2, 1.9, -2.8, 0.8, 0.04, 0.01, '#ffffff');
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { box(-3 + i * 1.6, 0, -1 + j * 1.3, 0.9, 0.45, 0.5, '#8a6a3f'); person(-2.75 + i * 1.6, -0.35 + j * 1.3, { shirt: '#ffffff' }); }
        person(2.8, -2.2, { shirt: '#8e44ad' });
        break; }
      case 'env': {
        ground('#7cae52', 14); const river = box(-7, 0, -1.5, 14, 0.1, 3, '#5b8aa6'); anim.push(tt => { river.material.color.setHSL(0.56, 0.3, 0.48 + Math.sin(tt) * 0.02); });
        for (let k = 0; k < 40; k++) { const p = box(-6 + r() * 12, 0.1, -1.4 + r() * 2.8, 0.15, 0.04, 0.1, SH[Math.floor(r() * 8)]); const sp = 0.3 + r() * 0.4; anim.push(tt => { p.position.x = -6 + ((tt * sp + k) % 12); }); }
        box(2, 0, -4.5, 3, 1.2, 1.5, '#9aa3ab'); box(3, 1.2, -4.2, 0.3, 2.2, 0.3, '#f39c12'); for (let k = 0; k < 4; k++) person(-4 + k * 1.3, 2.3, { shirt: SH[k] });
        break; }
      case 'port': {
        const sink = /capsiz|sink|sank/.test(t0txt(n)), storm = /typhoon|halts|stranded/.test(t0txt(n));
        box(-8, -0.3, -6, 16, 0.25, 12, '#2f6fa8'); const wv = box(-8, -0.06, -6, 16, 0.04, 12, '#3f8fd0', { alpha: 0.6 }); anim.push(tt => { wv.position.y = -0.04 + Math.sin(tt * 1.5) * 0.04; });
        box(-6, 0, 1.2, 12, 0.25, 3, '#9a9da2'); for (let k = 0; k < 6; k++) box(-5.8 + k * 2.2, -0.3, 1.25, 0.2, 0.3, 0.2, '#6b5a45');
        const ship = new root.THREE.Group(); scene.add(ship);
        const sb = (x, y, z, w, h, d, col) => { const m = new root.THREE.Mesh(G, new root.THREE.MeshLambertMaterial({ color: col })); m.scale.set(w, h, d); m.position.set(x + w / 2, y + h / 2, z + d / 2); ship.add(m); };
        sb(-4, -0.2, -2.8, 7, 0.9, 2, '#f4f2ec'); sb(-4, 0.25, -2.81, 7, 0.15, 0.02, '#2e6db4'); sb(-1.5, 0.7, -2.6, 3.5, 0.8, 1.6, '#ffffff'); sb(-1.3, 1.05, -2.62, 3.1, 0.2, 0.02, '#334'); sb(0.6, 1.5, -2.1, 0.3, 0.8, 0.3, '#d4202a');
        if (sink) { ship.rotation.z = 0.35; ship.position.y = -0.5; } else anim.push(tt => { ship.position.y = Math.sin(tt * 1.2) * 0.06; ship.rotation.z = Math.sin(tt * 0.9) * 0.02; });
        for (let k = 0; k < 4; k++) box(-5.5 + k * 1.3, 0.25, 3, 1.1, 0.7, 0.9, ['#c0392b', '#2f6fd6', '#1f9d55', '#e8772e'][k]);
        for (let k = 0; k < (storm ? 12 : 6); k++) person(-1 + (k % 6) * 0.7, 1.7 + Math.floor(k / 6) * 0.6, { y: 0.25, shirt: SH[k % 8] });
        if (storm) rain(120);
        target = [0, 0.6, 0]; break; }
      case 'checkpoint': {
        ground('#6dbb4f', 14); box(-7, 0, -1.2, 14, 0.04, 2.4, '#7d8085'); for (let k = 0; k < 6; k++) box(-6 + k * 2.3, 0.04, -0.05, 1, 0.01, 0.1, '#f4f1e6');
        box(-0.3, 0, -1.6, 0.2, 1, 0.2, '#c0392b'); const bar = box(-0.3, 0.9, -1.6, 0.12, 0.12, 2.8, '#ffffff'); anim.push(tt => { bar.material.color.set(Math.floor(tt * 2) % 2 ? '#ffffff' : '#d4202a'); });
        box(1.2, 0, -3.2, 1.6, 1.4, 1.4, '#f4f2ec'); box(1.1, 1.4, -3.3, 1.8, 0.12, 1.6, '#1f4f9a');
        for (let k = 0; k < 3; k++) { const x = -6.5 + k * 2.1; box(x, 0.2, -0.9, 1.3, 1.1, 1.2, ['#e8b400', '#2f6fd6', '#c0392b'][k]); box(x + 1.3, 0.2, -0.85, 0.5, 0.8, 1.1, '#dfe6ee'); box(x + 0.2, 0, -1, 0.3, 0.3, 0.1, '#111'); box(x + 1.3, 0, -1, 0.3, 0.3, 0.1, '#111'); }
        person(0.4, 0.4, { shirt: '#1d3f8f' }); person(0.9, -2.1, { shirt: '#1d3f8f' }); person(-1.2, 1.6, { shirt: '#ffffff' });
        target = [-1, 0.6, -0.5]; break; }
      default: { // council, town, cityhall
        ground('#d3c19a', 12); box(-4, 0, -4, 8, 2.8, 1.5, '#f4f2ec'); for (let k = 0; k < 7; k++) box(-3.6 + k * 1.15, 0, -2.6, 0.18, 2.8, 0.18, '#ffffff'); box(-4.2, 2.8, -4.2, 8.4, 0.3, 1.9, '#b8432f'); box(-0.05, 3.1, -3.3, 0.06, 1.5, 0.06, '#ddd'); const flag = box(0.01, 4.1, -3.3, 0.7, 0.4, 0.03, '#1f9d55'); anim.push(tt => { flag.rotation.y = Math.sin(tt * 3) * 0.3; });
        box(-0.6, 0, -1.2, 1.2, 1, 0.5, '#5d4037'); person(-0.15, -1.6, { y: 0, shirt: kind === 'council' ? '#e8772e' : '#ffffff' }); box(-0.05, 1, -0.95, 0.04, 0.35, 0.04, '#111');
        for (let k = 0; k < 3; k++) tarp(-4 + k * 3, 1.5, -2.45, ['#e8772e', '#2f6fd6', '#1f9d55'][k]);
        for (let k = 0; k < 10; k++) person(-4 + k * 0.9, 1 + (k % 2) * 0.6, { shirt: SH[k % 8] });
      }
    }
    return { target, dist, hgt };
  }

  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function show(container, n, HP) {
    hide();
    const kind = pickScene(n), sens = SENSITIVE.test((n.h + ' ' + n.b).replace(/no one died|no deaths were reported|no one was hurt/gi, ''));
    const srcKey = n.src || PARALLEL[kind], src = srcKey && HP.SOURCES[srcKey];
    const wrap = document.createElement('div'); wrap.className = 'tv' + (sens ? ' blur' : '');
    const ok = init();
    if (ok) wrap.appendChild(renderer.domElement); else { const f = document.createElement('div'); f.className = 'tvcanvas tvfallback'; wrap.appendChild(f); }
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    wrap.insertAdjacentHTML('beforeend', `<div class="tvbug">KAPULUAN TV</div><div class="tvlive">${n.imp >= 4 ? 'BREAKING' : 'LIVE'}</div>
      ${sens ? '<div class="tvwarn">Image blurred: this story involves death or abuse</div>' : ''}
      <div class="tvchyron"><b>${esc(({ TOWN: 'NATION', COUNCIL: 'CONGRESS', LOCAL: 'PROVINCES' })[n.cat] || n.cat)}</b><span>${esc(n.h)}</span></div>
      ${src ? `<a class="tvreal" href="${esc(src.u)}" target="_blank" rel="noopener"><small>Real-life parallel</small>${esc(src.t)}</a>` : ''}
      <div class="tvnote">Voxel reconstruction. Not a photograph.</div>`);
    container.prepend(wrap); host = wrap;
    if (!ok) return;
    const v = build(kind, n), T = root.THREE; t0 = performance.now();
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = () => {
      const tt = (performance.now() - t0) / 1000, a = reduce ? 0.6 : 0.6 + Math.sin(tt * 0.25) * 0.5;
      cam.position.set(v.target[0] + Math.sin(a) * v.dist, v.hgt, v.target[2] + Math.cos(a) * v.dist); cam.lookAt(v.target[0], v.target[1], v.target[2]);
      if (!reduce) for (const f of anim) f(tt);
      renderer.render(scene, cam);
      raf = reduce ? 0 : requestAnimationFrame(frame);
    };
    frame();
  }
  function hide() { stop(); if (host && host.parentNode) host.parentNode.removeChild(host); host = null; }

  function adopt(container) { if (host && container && host.parentNode !== container) container.prepend(host); }
  root.NewsCam = { show, hide, adopt, pickScene };
})(this);
