import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const repoRoot = path.resolve(import.meta.dirname, '..');
const htmlPath = path.join(repoRoot, 'outils/fractions/bandes_fractions.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const tailwindPath = path.join(repoRoot, 'assets/css/bandes-fractions-tailwind.css');

function pureHelpers(){
  const match = html.match(/\/\* BANDES_FRACTIONS_PURE_START \*\/([\s\S]*?)\/\* BANDES_FRACTIONS_PURE_END \*\//);
  assert.ok(match, 'le bloc de fonctions pures doit rester extractible');
  const context = vm.createContext({});
  const source = `${match[1]}\n;globalThis.helpers = { formatRationalLabel, formatTextFraction, normalizeTokenLabelModes };`;
  new vm.Script(source, {filename:'bandes-fractions-pure.js'}).runInContext(context);
  return context.helpers;
}

function appPrototype(){
  const script = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .find(source => source.includes('class FractionStripsApp'));
  assert.ok(script);
  const context = vm.createContext({
    window:{addEventListener(){}},
    document:{},
    console,
    setTimeout,
    clearTimeout
  });
  new vm.Script(`${script}\n;globalThis.FractionApp = FractionStripsApp;`).runInContext(context);
  return context.FractionApp.prototype;
}

test('les scripts intégrés restent syntaxiquement valides', () => {
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(source => source.trim());
  assert.ok(scripts.length > 0);
  scripts.forEach((source, index) => new vm.Script(source, {filename:`bandes-fractions-inline-${index}.js`}));
});

test('les écritures exactes et approchées sont explicites', () => {
  const {formatRationalLabel, formatTextFraction} = pureHelpers();
  assert.equal(formatRationalLabel(1, 2, 'decimal'), '0,5');
  assert.equal(formatRationalLabel(1, 3, 'decimal'), '≈ 0,333');
  assert.equal(formatRationalLabel(1, 8, 'percent'), '12,5 %');
  assert.equal(formatRationalLabel(1, 3, 'percent'), '≈ 33,33 %');
  assert.equal(formatRationalLabel(13, 12, 'numeric'), '13/12');
  assert.equal(formatTextFraction(1, 3), 'un tiers');
});

test('les anciennes scènes reçoivent leur mode global sans modifier les nouveaux objets', () => {
  const {normalizeTokenLabelModes} = pureHelpers();
  const migrated = normalizeTokenLabelModes([
    {id:1, denom:2},
    {id:2, denom:3, labelMode:'text'},
    {id:3, denom:4, labelMode:'inconnu'}
  ], 'decimal');
  assert.deepEqual(JSON.parse(JSON.stringify(migrated.map(token => token.labelMode))), ['decimal', 'text', 'decimal']);
});

test('l’interface contient les commandes des droites multiples et le canvas paresseux', () => {
  for(const id of ['btn-numberline-add', 'nl-handle-close']){
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(html, /addNumberLine\(\)/);
  assert.match(html, /deleteNumberLine\(/);
  assert.match(html, /rows:\s*\[\]/);
  assert.match(html, /this\.canvas\.width\s*=\s*1/);
  assert.match(html, /requestIdleCallback\(warmCanvas/);
  assert.match(html, /startDraw\(e\)\{\s*this\.ensureCanvas\(\)/);
  assert.match(html, /if\(this\._canvasReady\) this\.resizeCanvas\(\)/);
});

test('les styles Tailwind sont précompilés localement', () => {
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com/);
  assert.match(html, /\.\.\/\.\.\/assets\/css\/bandes-fractions-tailwind\.css/);
  const css = fs.readFileSync(tailwindPath, 'utf8');
  assert.ok(css.length < 30000, 'la feuille dédiée doit rester nettement plus légère que le compilateur CDN');
  for(const selector of [
    '.grid-cols-\\[repeat\\(5\\2c max-content\\)\\]',
    '.z-\\[110\\]',
    '.w-\\[340px\\]',
    '.disabled\\:opacity-40:disabled',
    '.focus\\:ring-2:focus',
    '.active\\:scale-95:active'
  ]){
    assert.ok(css.includes(selector), `sélecteur précompilé manquant : ${selector}`);
  }
});

test('la barre d’outils reste défilable sans afficher d’ascenseur horizontal', () => {
  assert.match(
    html,
    /<header class="[^"]*\bno-scrollbar\b[^"]*">/,
    'l’en-tête doit masquer visuellement sa barre de défilement',
  );
  assert.match(
    html,
    /<div id="header-left" class="[^"]*\boverflow-x-auto\b[^"]*\bno-scrollbar\b[^"]*">/,
    'la zone principale doit rester défilable tout en masquant son ascenseur',
  );
  assert.match(html, /@media \(min-width: 641px\) and \(max-width: 1500px\)/);
  assert.match(html, /#selection-actions button > span\{ display:none; \}/);
  for(const id of ['btn-hide', 'btn-flip', 'btn-separate', 'btn-cut', 'btn-fuse', 'btn-duplicate', 'btn-delete']){
    assert.match(html, new RegExp(`id="${id}"[^>]+aria-label="[^"]+"`));
  }
});

test('la palette est escamotable et le son a entièrement disparu', () => {
  assert.match(
    html,
    /id="btn-palette-toggle"[^>]+aria-controls="projection-palette-bar"[^>]+aria-expanded="true"[^>]+aria-label="Masquer les bandes"/,
  );
  assert.match(html, /id="utility-actions"[\s\S]*id="btn-help"[\s\S]*id="btn-palette-toggle"[\s\S]*id="btn-fullscreen"/);
  assert.match(html, /function setPaletteCollapsed\(collapsed\)/);
  assert.match(html, /classList\.toggle\('palette-collapsed', isCollapsed\)/);
  assert.match(html, /button\.setAttribute\('aria-label', actionLabel\)/);
  assert.match(html, /setPaletteCollapsed\(false\);\s*applyFixedLayout\(\);/);
  assert.match(html, /body\.palette-collapsed #projection-palette-bar\{ display:none !important; \}/);
  assert.doesNotMatch(html, /id="projection-palette-area"|#btn-palette-toggle\{\s*position:absolute/);
  assert.doesNotMatch(html, /id="btn-sound"/);
  assert.doesNotMatch(html, /AudioContext|SOUND_ENABLED|playSound\(/);
});

test('le mode noir et blanc retire seulement les aplats des bandes', () => {
  assert.match(
    html,
    /id="btn-monochrome"[^>]+aria-pressed="false"[^>]+aria-label="Afficher les bandes en noir et blanc"/,
  );
  assert.match(html, /body\.strips-monochrome \.strip\{\s*--fillColor:#ffffff !important;/);
  assert.match(
    html,
    /body\.strips-monochrome \.face,[\s\S]*body\.strips-monochrome \.seam-cover\{/,
  );
  assert.match(html, /function setMonochromeMode\(enabled\)/);
  assert.match(html, /classList\.toggle\('strips-monochrome', isMonochrome\)/);
  assert.match(html, /getElementById\('btn-monochrome'\)\?\.addEventListener\('click'/);
  assert.match(html, /setMonochromeMode\(false\);\s*setPaletteCollapsed\(false\);/);
});

test('les écritures compactes de la palette restent dans les petites parts', () => {
  const prototype = appPrototype();
  assert.equal(prototype.menuLabelFontSize.call({labelMode:'text'}, 2, 'text'), 12);
  assert.equal(prototype.menuLabelFontSize.call({labelMode:'text'}, 3, 'text'), 9);
  assert.equal(prototype.menuLabelFontSize.call({labelMode:'text'}, 12, 'text'), 6);
  assert.equal(prototype.menuLabelFontSize.call({labelMode:'percent'}, 3, 'percent'), 8);
  assert.equal(prototype.menuLabelFontSize.call({labelMode:'percent'}, 12, 'percent'), 6);
  assert.match(html, /compactVertical = denom >= 6/);
  assert.match(html, /label\.classList\.add\('text-rotated'\)/);
});

test('une ancienne droite unique migre en première droite alignée', () => {
  const prototype = appPrototype();
  const migrated = prototype.normalizeNumberLineState.call({}, {
    active:true,
    initialized:true,
    x:40,
    y:120,
    len:800,
    gradDenom:3
  });
  assert.equal(migrated.x, 40);
  assert.equal(migrated.len, 800);
  assert.equal(migrated.selectedRowId, 1);
  assert.equal(migrated.rows.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(migrated.rows[0])), {
    id:1,
    y:120,
    gradDenom:3,
    displayMode:'numeric'
  });

  const deselected = prototype.normalizeNumberLineState.call({}, {
    active:true,
    rows:[{id:4, y:80, gradDenom:2, displayMode:'decimal'}],
    selectedRowId:null
  });
  assert.equal(deselected.selectedRowId, null);
  assert.equal(prototype.getSelectedNumberLineRow.call({numberLine:deselected}), null);
  assert.equal(prototype.serializeNumberLine.call({numberLine:deselected}).selectedRowId, null);
  assert.match(html, /deselectNumberLine\(\)/);
  assert.match(html, /this\.selectToken\(null\);\s*this\.deselectNumberLine\(\);/);
});

test('le crayon conserve aussi un point seul et le redessine', () => {
  const prototype = appPrototype();
  const calls = [];
  const ctx = {
    strokeStyle:'#111827',
    save(){ calls.push('save'); },
    restore(){ calls.push('restore'); },
    beginPath(){ calls.push('beginPath'); },
    arc(...args){ calls.push(['arc', ...args]); },
    fill(){ calls.push('fill'); },
    moveTo(){},
    lineTo(){},
    quadraticCurveTo(){},
    stroke(){}
  };
  prototype.redrawStrokes.call({
    _canvasReady:true,
    strokes:[{pts:[{x:12,y:18}], width:2.4}],
    ctx,
    basePenPx:2.55,
    scale:1
  });
  assert.ok(calls.some(call => Array.isArray(call) && call[0] === 'arc'));
  assert.ok(calls.includes('fill'));
  assert.match(html, /_currentStroke\.pts\.length >= 1/);
});

// --- Bande au choix (2 à 20) et palette commune des outils de fractions (05/12/2026) ---

const COULEURS_DECIDEES = {
  1:'#fff7e6', 2:'#facc15', 3:'#e9d5ff', 4:'#84cc16', 5:'#38bdf8',
  6:'#f97316', 7:'#99ccff', 8:'#f472b6', 9:'#fca5a5', 10:'#b91c1c',
  11:'#cc99ff', 12:'#99ffff', 13:'#ffd6a5', 14:'#caffbf', 15:'#2dd4bf',
  16:'#bdb2ff', 17:'#a8a29e', 18:'#fdffb6', 19:'#4ade80', 20:'#d0f4de'
};

function bandeHelpers(){
  const match = html.match(/\/\* BANDES_FRACTIONS_PURE_START \*\/([\s\S]*?)\/\* BANDES_FRACTIONS_PURE_END \*\//);
  assert.ok(match);
  const context = vm.createContext({});
  new vm.Script(`${match[1]}\n;globalThis.h = { DENOM_COLORS, ALLOWED_DENOMS, PALETTE_DENOMS, UNIT_FRACTION_NAMES, normalizeCustomDenom, contrastRatio, textColorForFill, fractionConfig, formatTextFraction, sanitizeSnapshotTokens, formatRationalLabel };`).runInContext(context);
  return context.h;
}
const plat = v => JSON.parse(JSON.stringify(v));

test('les vingt couleurs décidées ne bougent pas, et la palette garde ses neuf bandes', () => {
  const h = bandeHelpers();
  assert.deepEqual(plat(h.DENOM_COLORS), COULEURS_DECIDEES);
  assert.deepEqual(plat(h.PALETTE_DENOMS), [1, 2, 3, 4, 5, 6, 8, 10, 12]);
  assert.deepEqual(plat(h.ALLOWED_DENOMS), Array.from({length:20}, (_, i) => i + 1));
});

test('chaque écriture se lit sur sa couleur (contraste ≥ 4,5) ; dixièmes en blanc', () => {
  const h = bandeHelpers();
  for(let d = 1; d <= 20; d++){
    const cfg = h.fractionConfig(d);
    assert.ok(h.contrastRatio(cfg.color, cfg.text) >= 4.5, `contraste trop faible pour 1/${d}`);
  }
  assert.equal(h.fractionConfig(10).text, '#ffffff');
  assert.equal(h.fractionConfig(5).text, '#111827');
  assert.equal(h.fractionConfig(12).color, '#99ffff');
  assert.equal(h.fractionConfig(5).color, '#38bdf8');
});

test('les noms en lettres vont jusqu’aux vingtièmes, au singulier et au pluriel', () => {
  const h = bandeHelpers();
  assert.equal(h.formatTextFraction(1, 7), 'un septième');
  assert.equal(h.formatTextFraction(2, 14), 'deux quatorzièmes');
  assert.equal(h.formatTextFraction(1, 17), 'un dix-septième');
  assert.equal(h.formatTextFraction(3, 20), 'trois vingtièmes');
  assert.equal(h.formatTextFraction(7, 7), 'une unité');
  for(let d = 2; d <= 20; d++) assert.equal(h.UNIT_FRACTION_NAMES[d].length, 2);
  assert.equal(h.fractionConfig(18).plural, 'Dix-huitièmes');
});

test('la bande au choix ne garde qu’un entier de 2 à 20', () => {
  const h = bandeHelpers();
  assert.equal(h.normalizeCustomDenom(9), 9);
  assert.equal(h.normalizeCustomDenom(20), 20);
  assert.equal(h.normalizeCustomDenom(2), 2);
  for(const bad of [1, 21, 0, -3, 7.5, '9', null, undefined, NaN, Infinity, {}, '<img>']){
    assert.equal(h.normalizeCustomDenom(bad), 7, `valeur acceptée à tort : ${String(bad)}`);
  }
});

test('une séance relue accepte 1 à 20 et rien d’autre (audit « données reçues »)', () => {
  const h = bandeHelpers();
  const tokens = [7, 13, 20, 21, 0, '7', 7.5, '<b>', null].map((denom, i) => ({id:i + 1, denom, kind:'piece', side:'front', x:0, y:0, z:0}));
  const propres = h.sanitizeSnapshotTokens(tokens, h.ALLOWED_DENOMS);
  assert.deepEqual(plat(propres.map(t => t.denom)), [7, 13, 20]);
  assert.match(html, /app\.customDenom = normalizeCustomDenom\(snap\.customDenom\);/);
  assert.match(html, /this\.customDenom = normalizeCustomDenom\(snap\.customDenom, this\.customDenom\);/);
});

test('couper et fusionner suivent la limite de 20', () => {
  const prototype = appPrototype();
  const self = { DENOM_SET: new Set(Array.from({length:20}, (_, i) => i + 1)), pieceW: d => 420 / d };
  const canCut = d => prototype.canCut.call(self, {denom:d});
  assert.equal(canCut(7), true);   // septième → quatorzièmes
  assert.equal(canCut(10), true);  // dixième → vingtièmes
  assert.equal(canCut(12), false); // 24 > 20
  const rangee = denoms => { let x = 0; return denoms.map((d, i) => { const t = {id:i, denom:d, kind:'piece', side:'front', x, y:0}; x += 420 / d; return t; }); };
  const fuse = denoms => plat(prototype.getFusionPlan.call(self, rangee(denoms)));
  assert.equal(fuse([14, 14]).resultDenom, 7);
  assert.equal(fuse([20, 20]).resultDenom, 10);
  assert.equal(fuse([9, 18]).resultDenom, 6);       // 1/9 + 1/18 = 1/6
  assert.equal(fuse([14, 7, 14]).ok, false);       // 2/7 : pas une fraction unitaire
  assert.equal(fuse([7, 7, 7, 7, 7, 7, 7]).resultKind, 'band');
  assert.equal(fuse([20, 5]).resultDenom, 4);      // 1/20 + 1/5 = 1/4
});

test('la palette place la bande au choix sous l’unité ; touches 7 et 9 ; menu Grad.', () => {
  assert.match(html, /custom:\{r:2,c:1\}/);
  assert.match(html, /Digit7: 7, Numpad7: 7/);
  assert.match(html, /Digit9: 9, Numpad9: 9/);
  assert.match(html, /\[\.\.\.new Set\(\[0, \.\.\.PALETTE_DENOMS, this\.customDenom, d\]\)\]/);
  assert.match(html, /#projection-palette-bar\{ justify-content: safe center; \}/);
});

test('les quatre outils de fractions partagent les vingt couleurs', () => {
  const lire = rel => fs.readFileSync(path.join(repoRoot, rel), 'utf8');
  const table = (source, debut) => {
    const i = source.indexOf(debut);
    assert.ok(i >= 0, debut);
    const bloc = source.slice(i, source.indexOf('}', i));
    return Object.fromEntries([...bloc.matchAll(/(\d+)\s*:\s*'(#[0-9a-f]{6})'/gi)].map(m => [Number(m[1]), m[2].toLowerCase()]));
  };
  const attendu = Object.fromEntries(Object.entries(COULEURS_DECIDEES).map(([k, v]) => [Number(k), v]));
  const sur20 = t => Object.fromEntries(Object.entries(t).filter(([k]) => Number(k) <= 20));
  assert.deepEqual(sur20(table(lire('outils/fractions/bandes_maker_v2.html'), 'var denomColors = {')), attendu);
  assert.deepEqual(sur20(table(lire('outils/fractions/mur_fractions.html'), 'const pedagogicalColors = {')), attendu);
  assert.deepEqual(sur20(table(lire('outils/fractions/disque_maker.html'), 'var denomColorsPedago = {')), attendu);
});

test('pointillés bien visibles sans changer la largeur des parts ; plus de reflet blanc', () => {
  // Les pointillés sont tracés par un pseudo-élément : une bordure sur .seg
  // rendait la première part plus étroite que les autres (≈ 1,5 px mesuré).
  assert.doesNotMatch(html, /\.seg \+ \.seg\{\s*border-left/);
  assert.match(html, /\.seg \+ \.seg::before\{[^}]*position: absolute;[^}]*border-left: 2px dashed rgba\(0,0,0,0\.55\);/);
  assert.match(html, /\.seg\.on-dark \+ \.seg\.on-dark::before\{ border-left-color: rgba\(255,255,255,0\.7\); \}/);
  assert.match(html, /body\.strips-monochrome \.seg \+ \.seg::before,\s*body\.strips-monochrome \.spawn-seg \+ \.spawn-seg\{\s*border-left-color:#000000 !important;/);
  assert.match(html, /\.spawn-seg \+ \.spawn-seg\{ border-left: 1px dashed rgba\(0,0,0,0\.5\); \}/);
  // Le reflet blanc sous les écritures (effet « gravé ») a disparu.
  assert.doesNotMatch(html, /text-shadow: 0 [12]px 0 rgba\(255,255,255/);
  assert.doesNotMatch(html, /drop-shadow\(0 1px 0 rgba\(255,255,255/);
});
