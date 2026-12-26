import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const gamePath = new URL("outils/club_maths/soley.html", root);
const thumbnailPath = new URL("assets/img/thumbnails/jeux/soley.svg", root);
const logoPath = new URL("assets/img/mathsgo-logo-soley.png", root);
const cataloguePath = new URL("assets/js/catalogue-refonte-data.js", root);

// Depuis le découpage d'août 2026, la page est une coquille : le style vit dans
// soley/css/soley.css et le code dans soley/js/{levels,engine,render,ui}.js.
// Lecture normalisée en LF : un poste Windows peut avoir des copies de travail en CRLF.
const lire = (chemin) => fs.readFileSync(new URL(chemin, root), "utf8").replace(/\r\n/g, "\n");
const html = lire("outils/club_maths/soley.html");
const css = lire("outils/club_maths/soley/css/soley.css");
const js = {
  levels: lire("outils/club_maths/soley/js/levels.js"),
  engine: lire("outils/club_maths/soley/js/engine.js"),
  render: lire("outils/club_maths/soley/js/render.js"),
  ui: lire("outils/club_maths/soley/js/ui.js"),
};
const tout = html + css + js.levels + js.engine + js.render + js.ui;
const thumbnail = fs.readFileSync(thumbnailPath, "utf8");

function loadCatalogue() {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(cataloguePath, "utf8"), context);
  return context.window.MATHSGO_CATALOGUE;
}

function createGameContext() {
  // La logique testable sans navigateur = données (levels.js) + moteur (engine.js).
  // engine.js ne touche au DOM qu'à l'intérieur de fonctions jamais appelées ici.
  const context = vm.createContext({
    localStorage: {
      getItem() { return null; },
      setItem() {}
    }
  });
  vm.runInContext(js.levels, context);
  vm.runInContext(js.engine, context);
  return context;
}

test("la coquille charge les modules découpés, dans l'ordre, sans script incorporé", () => {
  // Depuis l'étape 2 du suivi (18/12/2026) : l'entrée de l'élève (premier script du <head>),
  // puis le moteur du parcours et l'habillage du suivi AVANT les quatre modules ; un ?v= sur
  // les fichiers modifiés.
  assert.match(html, /<link rel="stylesheet" href="soley\/css\/soley\.css(\?v=[\w-]+)?">/);
  const ordre = [...html.matchAll(/<script src="soley\/js\/(\w+)\.js(?:\?v=[\w-]+)?"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(ordre, ["entree", "parcours", "suivi", "levels", "engine", "render", "ui"]);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<style>/);
  for (const [nom, texte] of Object.entries(js)) {
    assert.ok(texte.startsWith('"use strict";\n'), `${nom}.js doit rester en mode strict`);
  }
});

test("Solèy est publié une seule fois, dans Jeux et Fractions", () => {
  const catalogue = loadCatalogue();
  const resource = catalogue.resources.find(({ path }) => path === "outils/club_maths/soley.html");
  const classification = catalogue.resourceClassifications["outils/club_maths/soley.html"];

  assert.ok(resource);
  assert.equal(
    catalogue.resources.filter(({ path }) => path === resource.path).length,
    1
  );
  assert.deepEqual([...resource.domains], ["jeux-recherches", "nombres-calculs"]);
  assert.deepEqual([...resource.notions], ["strategie", "fractions"]);
  assert.equal(resource.status, "published");
  assert.equal(resource.recent, true);
  assert.equal(classification.primaryGroup, "jeux");
  assert.equal("primaryNotion" in classification, false);
  assert.equal(classification.thumbnail, "assets/img/thumbnails/jeux/soley.svg?v=4");
  assert.match(resource.description, /105 niveaux/);
  assert.match(resource.description, /neuf mondes/);
  assert.match(classification.cardDescription, /105 casse-têtes/);
});

test("les 105 solutions de référence gagnent et ramassent les 120 fruits", () => {
  const context = createGameContext();
  const worldCounts = vm.runInContext(
    "Object.fromEntries(WORLDS.map(({id})=>[id,LV.filter(level=>level.w===id).length]))",
    context
  );
  assert.deepEqual(
    { ...worldCounts },
    /* lot pitons-1 (17/08) : le monde s'étoffe — « Le sentier des écritures » et
       « La crête des passes » entrent, mesurés au solveur, avant le déménagement. */
    /* lot pitons-2 (17/08) : le monde déménage en position 3 et rend ses deux
       niveaux à lentille à la forêt (« La passe étroite », « Le tamis »). */
    /* 25/12/2026 : deux défis au lagon, trois plateaux aux tunnels, et la vieille usine, à côté du chemin */
    { lagon: 13, canne: 9, pitons: 11, foret: 11, volcan: 10, soleils: 11, marche: 10, tunnels: 13, mafate: 8, usine: 9 }
  );

  const structure = vm.runInContext(`(() => ({
    worlds: WORLDS.map(world => world.id),
    runs: LV.map(level => level.w).filter((world,index,all) => index === 0 || world !== all[index-1]),
    saveKeys: new Set(LV.map(level => level.w + ':' + level.name)).size,
    tunnels: LV.filter(level => level.w === 'tunnels').map(level => level.name)
  }))()`, context);
  assert.deepEqual(
    [...structure.worlds],
    ["lagon", "canne", "pitons", "foret", "volcan", "soleils", "marche", "tunnels", "mafate", "usine"]
  );
  assert.deepEqual([...structure.runs], [...structure.worlds]);
  assert.equal(structure.saveKeys, 105);
  assert.deepEqual([...structure.tunnels], [
    "Le tiers et le sixième", "Le tiers oublié", "Droit au but", "Trop gros pour passer", "Deux façons de faire 2/3", "La loupe au bon moment",
    "À chacun son soleil", "La virgule sous la roche", "La galerie des sixièmes", "L'escargot", "Le chat", "Le prisme pris dans la lave", "Il manque un prisme"
  ]);

  const summary = vm.runInContext(`(() => {
    let fruits = 0, declaredFruits = 0;
    const failures = [];
    const additions = new Set([
      "Le tiers et le sixième", "Le tiers oublié", "Trop gros pour passer", "Deux façons de faire 2/3", "La loupe au bon moment", "À chacun son soleil",
      "La virgule sous la roche", "La galerie des sixièmes", "Le prisme pris dans la lave", "Il manque un prisme", "Le rempart carré", "Aurère",
      "La Nouvelle", "Îlet à Bourse", "Les seizièmes", "Roche Plate", "Les deux versants", "Le tour du cirque",
      /* 25/12/2026 */
      "Le détour du corail", "Le cœur", "La passe étroite", "Cinq sixièmes", "Un et demi", "Écritures décimales", "Rendre la monnaie", "La balance",
      "Droit au but", "L'escargot", "Le chat", ...LV.filter(level => level.w === 'usine').map(level => level.name)
    ]);
    LV.forEach((level, index) => {
      cur = index;
      state.placed = {};
      const occupied = new Set([
        ...level.suns.map(({x,y}) => x + "," + y),
        ...level.rocks.map(([x,y]) => x + "," + y),
        ...level.targets.map(({x,y}) => x + "," + y),
        ...level.fruits.map(([x,y]) => x + "," + y),
        ...(level.gates || []).map(({x,y}) => x + "," + y),
        ...(level.fixed || []).map(([,x,y]) => x + "," + y)
      ]);
      const usedTools = new Set();
      const solutionCells = new Set();
      for (const [toolIndex, x, y] of level.sol) {
        const cell = x + "," + y;
        if (!level.tools[toolIndex] || occupied.has(cell) || usedTools.has(toolIndex) || solutionCells.has(cell)) {
          failures.push(level.name + ": placement de solution invalide");
          continue;
        }
        usedTools.add(toolIndex);
        solutionCells.add(cell);
        state.placed[cell] = { def: level.tools[toolIndex], ti: toolIndex };
      }
      const result = simulate();
      if (!result.win) failures.push(level.name + ": solution non gagnante");
      if (result.fruits.size !== level.fruits.length) {
        failures.push(level.name + ": fruit manquant");
      }
      fruits += result.fruits.size;
      declaredFruits += level.fruits.length;

      if (additions.has(level.name)) {
        /* chaque pièce de solMin sert à gagner, chaque pièce de sol sert à gagner ou à cueillir */
        [["solMin", 0], ["sol", level.fruits.length]].filter(([plan]) => level[plan]).forEach(([plan, voulus]) => level[plan].forEach((_, omitted) => {
          state.placed = {};
          level[plan].forEach(([toolIndex,x,y], placement) => {
            if (placement !== omitted) state.placed[x + "," + y] = { def: level.tools[toolIndex], ti: toolIndex };
          });
          const sans = simulate();
          if (sans.win && sans.fruits.size >= voulus) failures.push(level.name + ": placement déclaré non indispensable (" + plan + ")");
        }));
      }
    });
    return { levels: LV.length, fruits, declaredFruits, failures };
  })()`, context);

  assert.equal(summary.levels, 105);
  assert.equal(summary.fruits, 120);
  assert.equal(summary.declaredFruits, 120);
  assert.deepEqual([...summary.failures], []);
});

test("les pièces scellées sont valides, bloquées et intégrées à la célébration", () => {
  const context = createGameContext();
  const fixed = vm.runInContext(`(() => {
    const failures = [];
    const byLevel = {};
    LV.filter(level => level.fixed?.length).forEach(level => {
      const seen = new Set();
      byLevel[level.name] = level.fixed.map(([def,x,y]) => {
        const cell = x + ',' + y;
        if (x < 0 || y < 0 || x >= level.cols || y >= level.rows || seen.has(cell)) {
          failures.push(level.name + ': pièce scellée invalide');
        }
        seen.add(cell);
        const occupied = [
          ...level.suns.map(s => s.x + ',' + s.y),
          ...level.targets.map(t => t.x + ',' + t.y),
          ...level.rocks.map(r => r[0] + ',' + r[1]),
          ...level.fruits.map(f => f[0] + ',' + f[1]),
          ...(level.gates || []).map(g => g.x + ',' + g.y)
        ];
        if (occupied.includes(cell) || level.sol.some(([,sx,sy]) => sx === x && sy === y)) {
          failures.push(level.name + ': collision avec une pièce scellée');
        }
        return def.t + '@' + cell;
      });
    });
    return { byLevel, failures };
  })()`, context);

  assert.deepEqual(
    Object.fromEntries(Object.entries(fixed.byLevel).map(([name,values]) => [name,[...values]])),
    {
      "Le prisme pris dans la lave": ["s2@2,1"],
      /* la vieille usine (25/12/2026) : la machine est scellée, on ne fait qu'y ajouter des pièces */
      "Allume l'usine": ["s2@1,1", "s2@7,1"],
      "La première panne": ["s3@3,3", "s2@4,3", "s3@5,3", "b@3,5", "b@5,5"],
      "La case du fond": ["b@3,0", "b@5,0", "s3@3,2", "s2@4,2", "s3@5,2"],
      "Les fils croisés": ["b@3,2", "b@5,2", "s3@3,3", "s2@4,3", "s3@5,3"],
      "Le court-circuit": ["s2@1,1", "s2@7,1", "b@1,4", "s2@2,4", "s3@4,4", "s2@6,4", "b@7,4"],
      "Les quatre coins": ["s2@1,0", "s2@7,0", "s2@1,3", "s3@4,3", "s2@7,3", "b@1,6", "b@7,6"],
      "Deux pannes": ["s3@2,3", "s2@4,3", "s3@6,3", "s2@2,4", "s2@6,4", "b@2,6", "b@6,6"],
      "Le peigne": ["s2@1,2", "s2@3,2", "s2@4,2", "s2@5,2", "s2@7,2"],
      "La grande cheminée": ["b@2,2", "s2@3,2", "s2@4,2", "s2@5,2", "b@6,2", "s2@2,4", "s2@6,4"]
    }
  );
  assert.deepEqual([...fixed.failures], []);
  assert.match(js.ui, /\(L\.fixed\|\|\[\]\)\.some\(f=>f\[1\]===x&&f\[2\]===y\)/);
  assert.match(js.render, /class="placed fixed-piece" data-cell=/);
  assert.match(js.render, /Pièce scellée : elle ne peut pas être déplacée/);
  assert.match(js.engine, /\.placed\[data-cell="\$\{cell\}"\] \.beampath/);
});

test("le miroir réfléchit net, à angle droit, avec sa barre à 45°", () => {
  /* retouche du 13/08 (proposition de la collègue) : plus aucune courbe de rayon */
  assert.match(js.render, /function mirrorBar/);
  assert.match(js.render, /class="mirbar"/);
  assert.doesNotMatch(js.render, /data-part="through"/);
  assert.doesNotMatch(js.render, /Q \$\{c\} \$\{c\}/);
  assert.doesNotMatch(js.engine, /through/);

  const context = createGameContext();
  vm.runInContext(js.render, context); /* déclarations pures, sans DOM au chargement */
  const geom = vm.runInContext(`(() => {
    const premiereLigne = s => {
      const m = s.match(/x1="([-\\d.]+)" y1="([-\\d.]+)" x2="([-\\d.]+)" y2="([-\\d.]+)"/);
      return { x1:+m[1], y1:+m[2], x2:+m[3], y2:+m[4] };
    };
    const monte = premiereLigne(mirrorBar(1,0));   // rayon vers la droite réfléchi vers le haut : « / »
    const descend = premiereLigne(mirrorBar(1,2)); // réfléchi vers le bas : « \\ »
    const flux = pieceFlow({t:'b',in:1,out:0}, {ins:[{dir:1,val:[1,2]}], outs:[{dir:0,val:[1,2]}]});
    return {
      penteMonte:(monte.y2-monte.y1)/(monte.x2-monte.x1),
      penteDescend:(descend.y2-descend.y1)/(descend.x2-descend.x1),
      segments:(flux.match(/class="beampath"/g)||[]).length,
      barre:flux.includes('class="mirbar"'),
      epaisseurConservee:flux.split('data-part').length === 3 && flux.includes('stroke-width="12"'),
      ecretage:flux.includes('<clipPath'),
      auCentre:/data-part="in"[^>]*x2="50" y2="50"/.test(flux),
      peintureOrdonnee:flux.indexOf('#101a33')<flux.indexOf('data-part')&&flux.indexOf('data-part')<flux.lastIndexOf('#cfe4ff'),
    };
  })()`, context);
  assert.ok(Math.abs(geom.penteMonte + 1) < 1e-9, "barre « / » attendue (pente -1 en repère écran)");
  assert.ok(Math.abs(geom.penteDescend - 1) < 1e-9, "barre « \\ » attendue (pente +1)");
  assert.equal(geom.segments, 2);
  assert.equal(geom.barre, true);
  assert.equal(geom.epaisseurConservee, true, "un demi garde son épaisseur fwidth([1,2])=12");
  assert.equal(geom.ecretage, true, "le rayon est écrêté le long de la ligne du miroir");
  assert.equal(geom.auCentre, true, "le segment d'entrée va jusqu'au centre (pleine largeur sur la face)");
  assert.equal(geom.peintureOrdonnee, true, "ordre : dos sombre, puis rayon, puis face claire");
});

test("« Trop gros pour passer » : le quart bute sur les passes, le sixième les traverse", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    cur = LV.findIndex(level => level.name === 'Trop gros pour passer');
    const level = LV[cur];
    state.placed = {};
    level.sol.forEach(([toolIndex,x,y]) => {
      state.placed[x + ',' + y] = { def: level.tools[toolIndex], ti: toolIndex };
    });
    const voulu = simulate();
    /* les passes sont debout : ce qui les traverse de haut en bas ou de bas en haut */
    const passent = level.gates.flatMap(p => voulu.segs.filter(g => g.x1 === p.x && g.x2 === p.x
      && Math.min(g.y1, g.y2) < p.y && Math.max(g.y1, g.y2) > p.y).map(g => g.val.join('/')));
    return { voulu: voulu.win, fruits: voulu.fruits.size, passent, max: level.gates.map(p => p.max.join('/')) };
  })()`, context);
  assert.deepEqual([...r.max], ["1/5", "1/5"], "1/4 est trop gros, 1/6 passe");
  assert.equal(r.voulu, true);
  assert.equal(r.fruits, 1);
  assert.ok(r.passent.length >= 1 && [...r.passent].every(v => v === "1/6"), `passent : ${[...r.passent]}`);
});

test("la progression verrouillée et les étoiles se calculent juste", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    const seuils = WORLDS.map((w, i) => seuilMonde(i));
    const parOk = LV.every((l, i) => parNiveau(i) === l.sol.length && l.sol.length >= 1);
    const avant = WORLDS.map(w => mondeDeverrouille(w.id));
    const lagon = LV.map((l, i) => i).filter(i => LV[i].w === 'lagon');
    /* chantier « Comprendre » : le seuil ⌈5/8⌉ ET les 5 découvertes du monde précédent */
    lagon.slice(0, 5).forEach(i => save.done[LV[i].w + ':' + LV[i].name] = true);
    const canneA5 = mondeDeverrouille('canne'); /* 5 réussites < seuil 7 */
    save.done['lagon:La moitié de la moitié'] = true;
    save.done['lagon:Le tiers de la moitié'] = true;
    const canneSansDec = mondeDeverrouille('canne'); /* seuil atteint, 2 découvertes sur 5 */
    save.done['lagon:Partage en tiers'] = true;
    save.done['lagon:Les quatre quarts'] = true;
    save.done['lagon:Les six sixièmes'] = true;
    save.done['lagon:La moitié du quart'] = true;
    const canneComplete = mondeDeverrouille('canne'); /* 11 réussites dont les 5 découvertes */
    /* LE CHEMIN DE L'ÉCOLE (08/2026, réordonné au lot pitons-2) : le lagon fini
       ouvre le champ de canne ET les pitons (l'école suivante), sans qu'un seul
       niveau de la canne soit joué. La forêt, elle, attend désormais les pitons. */
    const pitonsParEcole = mondeDeverrouille('pitons');
    const foretFermee = !mondeDeverrouille('foret');
    const pitons = LV.map((l, i) => i).filter(i => LV[i].w === 'pitons');
    pitons.slice(0, 6).forEach(i => save.done[LV[i].w + ':' + LV[i].name] = true);
    const foretParPitons = mondeDeverrouille('foret'); /* 9 niveaux hors défis : ⌈5×9/8⌉ = 6, aucune découverte aux pitons */
    const volcanFerme = !mondeDeverrouille('volcan'); /* la forêt n'est pas contournable */
    const portes = { canne: portesDeMonde('canne'), pitons: portesDeMonde('pitons'),
      foret: portesDeMonde('foret'), volcan: portesDeMonde('volcan'), mafate: portesDeMonde('mafate'), usine: portesDeMonde('usine') };
    const apres = ['canne', 'mafate', 'usine'].map(w => (mondeSuivant(w) || { id: null }).id);
    const usineAvant = mondeDeverrouille('usine');
    const ecoles = WORLDS.filter(w => w.ecole).map(w => w.id);
    /* et l'autre chemin marche toujours : la canne seule ouvre les pitons */
    const ctx2 = { done: { ...save.done } };
    save.done = {};
    const canne = LV.map((l, i) => i).filter(i => LV[i].w === 'canne');
    /* LOT D : la canne compte 9 niveaux, son seuil passe à ⌈5×9/8⌉ = 6 */
    canne.slice(0, 6).forEach(i => save.done[LV[i].w + ':' + LV[i].name] = true);
    const pitonsParChamp = mondeDeverrouille('pitons'); /* aucune découverte dans la canne */
    const usineParCanne = mondeDeverrouille('usine');
    save.done = ctx2.done;
    const zi = LV.findIndex(l => l.name === 'Zigzag dans le corail');
    const k = 'lagon:Zigzag dans le corail';
    const fruitManquant = etoiles(zi);
    save.fruits[k] = 1; const fruitsComplets = etoiles(zi);
    save.pieces[k] = 3; const maitrise = etoiles(zi); /* sol de référence à 3 pièces depuis la refonte */
    save.pieces[k] = 4; const tropDePieces = etoiles(zi), noms = nomsSoleils(zi), nomsSans = nomsSoleils(0);
    const sansFruits = etoiles(0);
    return { seuils, parOk, avant, canneA5, canneSansDec, canneComplete,
      pitonsParEcole, foretFermee, foretParPitons, pitonsParChamp, volcanFerme, portes, ecoles, apres, usineAvant, usineParCanne,
      fruitManquant, fruitsComplets, maitrise, tropDePieces, sansFruits, noms, nomsSans };
  })()`, context);

  /* lot pitons-2 : l'ordre des mondes devient lagon 11 · canne 9 · pitons 7 ·
     forêt 10 · volcan 7 · soleils 8 · marché 6 · tunnels 8 · Mafate 7 */
  /* 17/12/2026 : les niveaux `defi` sortent du seuil — forêt 10 → 8 comptés (volcan à 5),
     tunnels 8 → 7 comptés (Mafate à 5, inchangé) */
  /* 25/12/2026 : un plateau ordinaire de plus aux tunnels (Mafate à 6) ; l'usine attend la canne (6) */
  assert.deepEqual([...r.seuils], [0, 7, 6, 6, 5, 5, 5, 5, 6, 6]);
  assert.equal(r.parOk, true);
  assert.deepEqual([...r.avant], [true, false, false, false, false, false, false, false, false, false]);
  assert.equal(r.canneA5, false);
  assert.equal(r.canneSansDec, false, "le seuil atteint sans les 5 découvertes : la canne reste fermée");
  assert.equal(r.canneComplete, true);
  /* les deux chemins vers les pitons, et un seul vers la forêt puis le volcan */
  assert.equal(r.pitonsParEcole, true, "le chemin de l'école : le lagon fini ouvre les pitons");
  assert.equal(r.foretFermee, true, "la forêt attend les pitons, elle ne se contourne pas");
  assert.equal(r.foretParPitons, true, "6 réussites aux pitons (⌈5×9/8⌉) ouvrent la forêt");
  assert.equal(r.pitonsParChamp, true, "l'autre chemin marche toujours : ⌈5/8⌉ de la canne ouvre les pitons");
  assert.equal(r.volcanFerme, true, "la forêt est une école : elle n'a qu'une porte, pas de contournement");
  assert.deepEqual([...r.ecoles], ["lagon", "pitons", "foret", "volcan", "soleils", "marche"]);
  assert.deepEqual([...r.portes.canne], ["lagon"]);
  assert.deepEqual([...r.portes.pitons], ["canne", "lagon"], "deux portes : le champ, ou l'école d'avant");
  assert.deepEqual([...r.portes.foret], ["pitons"], "une seule porte quand le monde d'avant est déjà une école");
  assert.deepEqual([...r.portes.volcan], ["foret"]);
  assert.deepEqual([...r.portes.mafate], ["tunnels", "marche"]);
  /* la vieille usine (25/12/2026) : à côté du chemin, ouverte par la canne seule, et rien ne l'attend */
  assert.deepEqual([...r.portes.usine], ["canne"]);
  assert.equal(r.usineAvant, false, "le lagon et les pitons ne l'ouvrent pas");
  assert.equal(r.usineParCanne, true);
  assert.deepEqual([...r.apres], ["pitons", null, null], "on ne passe jamais « au monde suivant » vers l'usine");
  assert.equal(r.fruitManquant, 1);
  assert.equal(r.fruitsComplets, 2);
  assert.equal(r.maitrise, 3);
  assert.equal(r.tropDePieces, 2);
  /* 25/12/2026 : chaque soleil porte son nom à la victoire, et le mot « minimum » n'existe plus */
  assert.deepEqual([...r.noms], ["Fini", "Le fruit", "Le fruit en\u00a03\u00a0pièces"]);
  assert.deepEqual([...r.nomsSans], ["Fini", "Pas de fruit", "Fini en\u00a01\u00a0pièce"]);
  assert.equal(r.sansFruits, 2);
  assert.match(js.engine, /if\(sim\.fruits\.size>=LV\[cur\]\.fruits\.length\)\s+save\.pieces\[lvId\(cur\)\]=Math\.min/);
  assert.match(js.ui, /classList\.contains\('locked'\)/);
  /* retouches du 13/08 : les étoiles sont dessinées en petits soleils, partout */
  assert.match(js.render, /function soleilIco/);
  assert.match(js.render, /function soleilRang/);
  assert.match(js.engine, /nomsSoleils\(cur\)\.map/);
  assert.match(js.ui, /petits soleils/);
  assert.match(js.ui, /stlegende/);
  assert.match(html, /id="stlegende"/);
  /* garde-fou étendu au lot 1 : zéro ★ où que ce soit (html, css, les 4 js) */
  assert.doesNotMatch(tout, /[★☆]/);
  assert.match(js.render, /VILLA SOLEDAD/);
  assert.match(js.ui, /etoiles,parNiveau,seuilMonde,mondeDeverrouille/);
  assert.match(html, /id="winstars"/);
  assert.match(html, /id="defiline"/);
  assert.match(css, /\.wrow\.locked\{/);
  assert.match(css, /\.classebadge\{/);
});

test("les rayons de victoire forment un graphe de propagation valide", () => {
  const context = createGameContext();
  const graph = vm.runInContext(`(() => {
    const failures = [];
    let mergeOutputs = 0;
    let branchedOutputs = 0;
    LV.forEach((level, index) => {
      cur = index;
      state.placed = {};
      level.sol.forEach(([toolIndex, x, y]) => {
        state.placed[x + "," + y] = { def: level.tools[toolIndex], ti: toolIndex };
      });
      const result = simulate();
      result.segs.forEach(segment => {
        if (segment.id < 0 || segment.parents.some(parent => parent >= segment.id)) {
          failures.push(level.name + ": dépendance non topologique");
        }
        if (!segment.viaType && segment.parents.length !== 0) {
          failures.push(level.name + ": un soleil possède un parent");
        }
        if (segment.viaType === "m") {
          mergeOutputs++;
          if (segment.parents.length !== 2) failures.push(level.name + ": addition sans deux entrées");
        } else if (segment.viaType && segment.parents.length !== 1) {
          failures.push(level.name + ": pièce simple sans parent unique");
        }
        if ((segment.viaType === "s2" || segment.viaType === "s3") && segment.parents.length === 1) {
          branchedOutputs++;
        }
      });
    });
    return { failures, mergeOutputs, branchedOutputs };
  })()`, context);

  assert.deepEqual([...graph.failures], []);
  assert.ok(graph.mergeOutputs > 0);
  assert.ok(graph.branchedOutputs > 0);
});

test("l’accueil masque réellement le plateau et reprend la charte du site", () => {
  assert.match(css, /#play\.screen\{display:none;\}/);
  assert.match(css, /#play\.screen\.active\{display:flex;\}/);
  assert.match(html, /class="brandmark" href="\/"/);
  assert.match(html, /assets\/img\/mathsgo-logo-soley\.png/);
  // ni script ni texte de la mention dans une appli (retirée des applis le 23/10/2026 : elle reste sur l'accueil, le catalogue et les pages légales)
  assert.doesNotMatch(html, /<script[^>]*mention-confidentialite\.js|Sans cookie ni traceur|data-mathsgo-confidentialite/);
  assert.match(html, /aria-label="Recommencer le niveau"/);
  assert.match(js.ui, /class="chip[^"]*"[^>]*aria-pressed=/);
  assert.match(html, /meta name="description" content="Un jeu de réflexion en 105 niveaux/);
  /* icône des tunnels : une grotte de lave NATURELLE, plus une arche de tunnel routier
     (Gwenael, 17/12/2026 : « un tunnel de lave, c'est un truc naturel, c'est pas construit par l'homme ») */
  assert.match(js.ui, /tunnels:`<path d="M3 43C2 28 6 15 14 9\.5/);
});

test("le cours illustré couvre les nouveaux partages et les pièces scellées", () => {
  const context = createGameContext();
  const course = vm.runInContext(`(() => {
    const lines = Object.values(CALC).flat();
    return {
      cards: Object.keys(CALC).length,
      lines: lines.length,
      missingLevels: Object.keys(CALC).filter(name => !LV.some(level => level.name === name)),
      rendered: lines.every(line => calcLineHTML(line).includes('class="heq"'))
    };
  })()`, context);

  assert.deepEqual(
    { ...course, missingLevels: [...course.missingLevels] },
    /* 63 cartes et 106 lignes depuis la refonte du volcan (23/12), 59 et 95 depuis celle de la forêt, 57 et 89 depuis celle des pitons. Avant : 55 cartes ; 82 lignes depuis le 23/12 (« Le grand marché » écrit 1 ÷ 2 = 1/2), 81 depuis le lot pitons-1 : « Le sentier des écritures »
       (2 lignes) et « La crête des passes » (3 lignes) entrent au coup de pouce. */
    /* 25/12/2026 : 90 cartes, avec les plateaux refaits et la vieille usine */
    { cards: 90, lines: 177, missingLevels: [], rendered: true }
  );
  const additions = vm.runInContext(`({
    prisme: CALC["Il manque un prisme"],
    seizieme: CALC["Les seizièmes"],
    cirque: CALC["Le tour du cirque"],
    quatre: CALC["Les quatre quarts"]
  })`, context);
  assert.deepEqual([...additions.prisme], ["1/2 + 1/4 = 2/4 + 1/4 = 3/4", "3/4 ÷ 3 = 1/4"]);
  assert.deepEqual([...additions.seizieme], ["1/8 ÷ 2 = 1/16", "1/8 + 1/16 = 2/16 + 1/16 = 3/16"]);
  assert.deepEqual([...additions.cirque], ["1/2 + 1/12 = 6/12 + 1/12 = 7/12", "1/12 + 1/12 = 2/12 = 1/6", "1/4 + 1/6 = 3/12 + 2/12 = 5/12"]);
  assert.deepEqual([...additions.quatre], ["1 ÷ 2 = 1/2", "1/2 ÷ 2 = 1/4"]);
  assert.match(html, /id="hintov" role="dialog" aria-modal="true"/);
  assert.match(js.engine, /class="frac"/);
});

test("le chantier « Comprendre » : découvertes, points de cours et règle R1", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    const lagon = LV.filter(l => l.w === 'lagon').map(l => l.name);
    const decs = LV.filter(l => l.dec).map(l => l.name + ':' + l.dec);
    const q = LV.find(l => l.name === 'Les quatre quarts');
    const s6 = LV.find(l => l.name === 'Les six sixièmes');
    const textes = id => COURS[id].etapes.map(e => (e.t || '') + ' ' + (e.eq || '')).join(' ');
    return {
      lagon, decs,
      coursIds: Object.keys(COURS),
      titres: Object.values(COURS).map(c => c.titre),
      grille: q.cols + 'x' + q.rows,
      pur: q.rocks.length === 0 && q.fruits.length === 0 && !q.gates && !q.fixed,
      outils: q.tools.map(t => t.t + ':' + t.in).join(','),
      /* la découverte du sixième obéit aux mêmes règles (08/2026) */
      grille6: s6.cols + 'x' + s6.rows,
      pur6: s6.rocks.length === 0 && s6.fruits.length === 0 && !s6.gates && !s6.fixed,
      outils6: s6.tools.map(t => t.t + ':' + t.in).join(','),
      cibles6: s6.targets.every(t => t.need[0] === 1 && t.need[1] === 6) && s6.targets.length,
      cartes: Object.values(COURS).every(c => c.carte && typeof c.carte.t === 'string' && c.carte.t.length > 20),
      /* R5 : l'écriture mathématique vit SÉPARÉE du texte — jamais d'égalité dans une phrase */
      separation: Object.values(COURS).every(c =>
        c.etapes.every(e => !(e.t && e.t.includes(' = '))) && !c.carte.t.includes(' = ')
          && !(c.predire && c.predire.reponse && c.predire.reponse.includes(' = '))),
      /* R3 + règle du 14/08 : un prédire révèle un NOM, jamais une STRATÉGIE que le
         niveau suivant demande de trouver — et on ne pose pas dans un cours une
         question que la consigne du niveau suivant pose déjà. Parmi les cours du
         lagon, seul le quart en garde un : il nomme le 1/8, que rien d'autre
         n'annonce (au marché, le cours des décimales nomme 0,75 : choix de Gwenael, 18/12). */
      predire: !COURS.demi.predire && !COURS.tiers.predire && !COURS.sixieme.predire
        && !!(COURS.quart.predire && COURS.quart.predire.question
              && COURS.quart.predire.reponse),
      /* R1 : aucun total non écrit dans les textes des cours */
      totaux: [textes('demi').includes('1/2 + 1/2 = 2/2 = 1'),
        textes('tiers').includes('1/3 + 1/3 + 1/3 = 3/3 = 1'),
        textes('quart').includes('1/4 + 1/4 + 1/4 + 1/4 = 4/4 = 1'),
        textes('sixieme').includes('1/6 + 1/6 + 1/6 + 1/6 + 1/6 + 1/6 = 6/6 = 1')],
      /* R2 (v8) : les DEUX registres se construisent — cases du mur ET rayons terminaux */
      terminaux: ['demi', 'tiers', 'quart', 'sixieme'].map(id => {
        const svg = sceneCours(COURS[id].scene, () => 0).svg;
        return {
          cases: (svg.match(/data-terminal/g) || []).length,
          rayons: (svg.match(/data-rayon="terminal"/g) || []).length,
        };
      }),
      /* v9 : le mur est un ZOOM — chaque rayon terminal tombe dans l'intervalle
         horizontal de SA case de la dernière rangée */
      alignes: ['demi', 'tiers', 'quart', 'sixieme'].every(id => {
        const svg = sceneCours(COURS[id].scene, () => 0).svg;
        const rayons = [...svg.matchAll(/<g data-rayon="terminal"><line [^>]*x2="([\\d.]+)"/g)].map(m => +m[1]);
        const cases = [...svg.matchAll(/<rect x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"[^>]*data-terminal/g)]
          .map(m => [+m[1], +m[1] + +m[2]]);
        return rayons.length > 0 && rayons.length === cases.length
          && rayons.every((x, i) => x >= cases[i][0] && x <= cases[i][1]);
      }),
      /* R3 dans le panneau : la réponse du prédire est ABSENTE du HTML construit */
      panneau: ['demi', 'tiers', 'quart', 'sixieme', 'somme', 'denominateur', 'demi-et-tiers',
        'avant-apres', 'depasse-un', 'quantite', 'quotient', 'pourcentages', 'pourcentage-tout', 'petit-soleil',
        'loupe', 'decimales', 'cent-pour-cent'].map(id => {
        const h = construireCours(id);
        return {
          id,
          carteSavoir: h.includes('Carte de savoir'),
          bouton: h.includes('cpredirebtn'),
          reponseCachee: !h.includes(COURS[id].predire && COURS[id].predire.reponse
            ? COURS[id].predire.reponse : '@jamais@'),
          scene: h.includes('class="cscene"') && h.includes('class="cfade"'),
          /* v9.1 : la scène seule porte le lien — plus de phrase-pont */
          sansPont: !h.includes('cpontphrase') && !h.includes('un zoom sur tes rayons'),
        };
      }),
      /* La forêt (08/2026) : deux découvertes de plus, et une scène d'un genre
         NOUVEAU — additionner remonte des morceaux vers leur somme, quand partager
         descendait de l'entier vers les morceaux. On contrôle les deux registres,
         et surtout, pour le cours du dénominateur, la ligne intermédiaire qui montre
         2/4 : c'est elle qui démontre, les rayons ne peuvent pas la donner. */
      foret: LV.filter(l => l.w === 'foret').map(l => l.name),
      sommes: ['somme', 'denominateur'].map(id => {
        const svg = sceneSomme(COURS[id].scene, () => 0).svg;
        const rects = [...svg.matchAll(/<rect class="bande" x="([\\d.]+)" y="(\\d+)" width="([\\d.]+)"([^>]*)/g)]
          .map(m => ({ x: +m[1], y: +m[2], w: +m[3], pale: m[4].includes('opacity') }));
        const lignes = [...new Set(rects.map(r => r.y))].sort((a, b) => a - b);
        /* longueur PEINTE de chaque ligne (hors cases pâles) : leur ÉGALITÉ est la
           démonstration. « totaux » compte tout, pâle compris — pas de guillemet
           oblique ici, on est dans un gabarit de chaîne. */
        const totaux = lignes.map(y =>
          Math.round(rects.filter(r => r.y === y).reduce((s, r) => s + r.w, 0)));
        const peints = lignes.map(y =>
          Math.round(rects.filter(r => r.y === y && !r.pale).reduce((s, r) => s + r.w, 0)));
        const cases = lignes.map(y => rects.filter(r => r.y === y).length);
        return { id, lignes: lignes.length, totaux, peints, cases };
      }),
    };
  })()`, context);
  /* « Le tour du lagon » est remonté en 4 (15/08 au soir) : il se gagnait en 518 essais
     là où le niveau qui le précédait en demandait 5 534 — le monde finissait en marche
     arrière. Il ne demande que des demis, sa place est dans le bloc des demis. */
  assert.deepEqual([...r.lagon], ["Premier rayon", "Zigzag dans le corail", "Moitié-moitié",
    "Le tour du lagon", "La part perdue", "Partage en tiers", "Les quatre quarts",
    "La moitié de la moitié", "Les six sixièmes", "Le tiers de la moitié",
    "La moitié du quart", "Le détour du corail", "Le cœur"]);
  assert.deepEqual([...r.decs], ["Moitié-moitié:demi", "Partage en tiers:tiers",
    "Les quatre quarts:quart", "Les six sixièmes:sixieme", "La moitié du quart:recouper",
    "Deux tiers:somme", "Trois quarts:denominateur"]);
  /* LOT B (16/08) : « neuvieme » et « douzieme » entrent, portés par deux niveaux des
     champs de canne via le champ `cours` — qui enseigne SANS jalonner. La liste des
     découvertes (r.decs) ne bouge pas d'une entrée juste au-dessus : c'est la preuve
     que ces deux cours ne peuvent verrouiller aucun monde. Ils sont rangés à leur
     place de JEU : 1/9 arrive au 18ᵉ niveau, 1/12 au 19ᵉ, tous deux avant la forêt. */
  /* LOT D : `porte` s'ouvre par `intro:` — à l'ARRIVÉE sur le niveau, pas après la
     victoire — et c'est la première explication du jeu qui ne parle pas de fractions. */
  /* LOT PITONS-1 : `ecritures` entre — le cours du niveau 1 des pitons ne montre
     plus que ce que SON niveau affiche (1/2 et 2/4), et les écritures 3/6 et 2/8
     s'enseignent au niveau qui les affiche, « Trois écritures ». */
  /* LOT CUEILLETTE (18/08) : `moities` entre — le cours à la cueillette de
     « Recoller les morceaux », déclenché par une victoire qui ramasse TOUT. */
  assert.deepEqual([...r.coursIds],
    ["demi", "tiers", "quart", "sixieme", "recouper", "porte", "neuvieme", "douzieme",
      "equivalence", "ecritures", "comparaison", "somme", "denominateur", "demi-et-tiers", "moities",
      /* LOT 2a (18/12/2026) : les cours des mondes 5 à 9 sans scène nouvelle */
      /* LOT 2b (19/12/2026) : la scène `echelle` et les cours qui manquaient (plus grand
         que 1, la moitié d'une quantité, le quotient, les pourcentages, le petit soleil) */
      /* 23/12/2026 : « Un pourcentage de quoi ? », avec le grand marché corrigé */
      /* 23/12/2026 : multiplier avant ou après avoir coupé (« Le grand labyrinthe ») */
      "avant-apres", "depasse-un", "quantite", "quotient", "pourcentages", "pourcentage-tout", "petit-soleil",
      "loupe", "decimales", "cent-pour-cent"]);
  /* LOT E : les pitons enseignent enfin ce que leur nom annonce. Les deux cours
     partagent la scène `parts` et disent l'inverse l'un de l'autre : à longueur
     peinte égale l'écriture change, à une seule part peinte la longueur diminue. */
  assert.deepEqual([...r.titres], ["Le demi", "Le tiers", "Le quart", "Le sixième",
    "Recouper une part", "Les cases à palissade", "Le neuvième", "Le douzième",
    "La même part, écrite autrement", "Qui se cache sous l'écriture ?",
    "Comparer deux parts", "Recoller deux parts", "Le même dénominateur", "Un demi et un tiers",
    "Recoller deux moitiés", "Multiplier avant ou après ?", "Plus grand qu'un rayon entier", "La moitié d'une quantité",
    "Une fraction, c'est une division", "Les pourcentages", "Un pourcentage de quoi ?",
    "Un soleil plus petit que 1", "Multiplier une part", "La même part, avec une virgule",
    "Cent pour cent, c'est le tout"]);
  /* Le QUATRIÈME déclencheur (lot cueillette) : `coursFruits` pointe vers un cours
     existant, sur un niveau à fruits qui n'a ni dec ni cours — et le moteur ne le
     montre qu'après une victoire qui ramasse TOUT (le test du source garde la
     condition, la batterie navigateur montre le panneau). */
  const cueilleurs = js.levels.match(/coursFruits:'(\w+)'/g) || [];
  assert.deepEqual(cueilleurs, ["coursFruits:'moities'"], "un seul cours à la cueillette pour l'instant");
  assert.match(js.engine, /L\.coursFruits&&L\.fruits\.length&&sim\.fruits\.size>=L\.fruits\.length/,
    "le déclencheur exige la cueillette COMPLÈTE");
  assert.match(js.ui, /coursFruits&&\(save\.cours\[/,
    "le bouton « Revoir » ne montre le cours qu'une fois mérité");
  /* la forêt (08/2026) : le cas SIMPLE (même dénominateur) passe devant le cas DUR.
     « Recoller les morceaux » reste l'accueil du monde mais n'est plus une
     découverte : sa case demande 1/1, que le rayon du soleil vaut déjà, donc aucun
     plateau ne pourrait l'obliger à passer par la lentille. */
  /* « Les sixièmes » est RETIRÉ (lot A, 16/08) : le lagon enseigne le sixième au
     9ᵉ niveau et la canne le fait chercher au 18ᵉ ; la forêt le servait une
     troisième fois, en deux pièces et une seule pose gagnante. */
  /* lot pitons-2 : « La passe étroite » (le premier niveau du jeu où la lentille
     est obligatoire) entre juste après « Recoller les morceaux », et « Le tamis »
     ferme le monde — la forêt finit enfin sur son plus dur. */
  /* Doctrine des additions (Gwenael, 18/08) : on ne force jamais une addition
     AVANT qu'elle soit apprise. « La passe étroite » (lentille obligatoire) passe
     donc APRÈS « Deux tiers » (dec:somme) — la contrainte devient un puzzle,
     plus une leçon sautée. « Le tamis » ferme toujours les niveaux
     ordinaires. 23/12 : « La clairière », facile, remonte ; trois défis à la fin. */
  assert.deepEqual([...r.foret], ["Recoller les morceaux", "Deux tiers", "La clairière",
    "La passe étroite", "Trois quarts", "Les huitièmes", "Le champ de fougères", "Le tamis",
    "La forêt de Bélouve", "Cinq sixièmes", "Les douzièmes"]);
  const [somme, deno] = [...r.sommes];
  /* DEUX lignes au plus (retour de Gwenael du 15/08). 1/3 + 1/3 : une seule —
     les deux tiers, plus le tiers qui manque en pâle ; recouper au dénominateur
     commun donnerait la copie de cette ligne, on ne l'écrit pas. */
  assert.equal(somme.lignes, 1, "1/3 + 1/3 : une seule ligne suffit");
  assert.deepEqual([...somme.cases], [3], "[1/3][1/3] et le tiers manquant en pâle");
  /* 1/2 + 1/4 : deux lignes, et c'est exactement le dessin de Gwenael — la
     comparaison des longueurs PEINTES est la démonstration */
  assert.equal(deno.lignes, 2, "1/2 + 1/4 : les parts, puis la mise au même dénominateur");
  assert.deepEqual([...deno.cases], [3, 3], "[1/2][1/4] + pâle · [1/4][1/4][1/4]");
  assert.equal(deno.peints[0], deno.peints[1],
    "les deux lignes ont la MÊME longueur peinte : 1/2 + 1/4 = 3 quarts");
  assert.ok(deno.totaux[0] > deno.peints[0], "la part qui manque pour l'entier est là, en pâle");
  assert.equal(r.grille, "9x7");
  assert.equal(r.pur, true, "une découverte est pure : sans roche, fruit, passe ni pièce scellée");
  assert.equal(r.outils, "s2:1,s2:0,s2:2", "trois prismes ÷2, orientations de la spec §4.3");
  assert.equal(r.grille6, "9x7");
  assert.equal(r.pur6, true, "la découverte du sixième est pure elle aussi");
  assert.equal(r.outils6, "s2:1,s3:0,s3:2", "un prisme ÷2 et deux ÷3, boîte exacte");
  assert.equal(r.cibles6, 6, "six cases, toutes à 1/6");
  assert.equal(r.cartes, true);
  assert.equal(r.separation, true, "R5 : les égalités vivent dans eq, jamais dans une phrase");
  assert.equal(r.predire, true);
  assert.deepEqual([...r.totaux], [true, true, true, true], "R1 : les 2/2, 3/3, 4/4 et 6/6 sont écrits");
  assert.deepEqual([...r.terminaux].map(t => t.cases), [2, 3, 4, 6], "R2 : la scène du sixième montre SIX cases 1/6");
  assert.deepEqual([...r.terminaux].map(t => t.rayons), [2, 3, 4, 6], "R2 (v8) : et SIX rayons 1/6 dans la cascade");
  assert.equal(r.alignes, true, "v9 : chaque rayon terminal tombe au-dessus de SA case (le zoom)");
  for (const p of r.panneau) {
    assert.equal(p.carteSavoir, true, `${p.id} : la phrase-carte est habillée en carte de savoir (R4)`);
    assert.equal(p.bouton, ["quart", "decimales", "depasse-un", "quotient", "pourcentages"].includes(p.id),
      `${p.id} : bouton « À ton avis… » seulement là où une réponse existe`);
    assert.equal(p.reponseCachee, true, `${p.id} : la réponse du prédire n'est pas dans la page avant le toucher (R3)`);
    assert.equal(p.scene, true, `${p.id} : scène à deux registres présente`);
    assert.equal(p.sansPont, true, `${p.id} : plus de phrase-pont, la scène seule porte le lien (v9.1)`);
  }
  /* le câblage : overlay dans la coquille, séquence de victoire, sauvegarde, écran des niveaux */
  assert.match(html, /id="coursov" role="dialog" aria-modal="true" aria-labelledby="courstitre"/);
  assert.match(html, /id="coursfleche"/);
  assert.match(html, /id="coursok"/);
  /* le cours ne se déroule plus au chronomètre : plus de bouton « Revoir » dans le panneau
     (la relecture passe par « Revoir le cours » sur la carte du niveau) */
  assert.ok(!/id="coursrevoir"/.test(html));
  /* la sauvegarde nettoyée a toujours un objet `cours` (anciennes sauvegardes comprises) */
  assert.match(js.engine, /for\(const k of \['done','cours'\]\)\{\n    out\[k\]=\{\};/);
  /* LOT B (16/08) : le déclencheur lit `dec` OU `cours`. Les deux lignes qui suivent
     sont le cœur de la séparation et doivent être lues ensemble — celle du haut
     ENSEIGNE (elle accepte les deux champs), celle du bas VERROUILLE (elle ne connaît
     que `decouvertesMonde`, qui ne filtre que sur `dec`). Tant que `cours` n'apparaît
     pas dans la seconde, un niveau à `cours` ne peut fermer aucun monde. */
  /* lot cueillette (18/08) : le déclencheur `coursFruits` s'ajoute à la chaîne */
  assert.match(js.engine, /const idCours=L\.dec\|\|L\.cours\n/);
  // (Relecture Codex n°5, point 2 : et jamais derrière une carte qui bloque le jeu.)
  assert.match(js.engine, /const coursANouveau=!bloque&&!!\(idCours&&COURS\[idCours\]&&!save\.cours\[idCours\]\);/);
  assert.match(js.engine, /const decouvertesMonde=wid=>idxMonde\(wid\)\.filter\(i=>LV\[i\]\.dec\);/);
  assert.match(js.engine, /decouvertesReussies\(wid\)>=decouvertesMonde\(wid\)\.length/);
  assert.match(js.ui, /dont ses \$\{nb\} découvertes/);
  /* les deux portes s'annoncent toutes les deux sur la carte du monde fermé */
  assert.match(js.ui, /portesDeMonde\(wid\)\.map\([\s\S]*?\.join\(' — ou '\)/);
  assert.match(js.ui, /Revoir le cours/);
  assert.match(js.render, /function coursIco/);
  assert.match(js.ui, /cours:construireCours,montrerCours,fermerCours/);
  assert.match(css, /#coursov\.show\{display:flex;\}/);
  assert.match(css, /\.csavoir\{/);
  assert.match(css, /\.lvcours\{/);
  /* écriture étagée SUR LE PLATEAU (décision du 14/08 sur maquette) : maisons et
     rayons en fractions empilées, les autres écritures inchangées */
  vm.runInContext(js.render, context);
  const plateau = vm.runInContext(`(() => ({
    maison: targetSVG({x:0, y:0, need:[1,4]}, null, '', ''),
    disp: targetSVG({x:0, y:0, need:[1,2], disp:"0,5"}, null, '', ''),
    douze: targetSVG({x:0, y:0, need:[1,12]}, null, '', ''),
    rayon: beamLblSVG(7, 100, 50, [3,4]),
    rayonEntier: beamLblSVG(8, 100, 50, [2,1]),
  }))()`, context);
  /* maison entière (17/12/2026) puis case rose « Villa Soledad » (18/12/2026, choix de
     Gwenael) : chiffres de 27 unités, barre à y = 74,5, haut plat à corniche, plus de
     toit en pointe */
  assert.ok(plateau.maison.includes('<g class="tneed">') && plateau.maison.includes('y1="74.5"')
    && plateau.maison.includes('font-size="27"') && plateau.maison.includes('<g class="caserose">') && plateau.maison.includes('class="plaque"')
    && !plateau.maison.includes('points="6,41 50,6 94,41"'),
    "la maison 1/4 est la case rose entière et s'écrit en fraction empilée (18/12)");
  /* une case par monde (18/12/2026, demande de Gwenael) : chaque monde a sa case, la
     forêt garde son kiosque, les pitons la maison rose ; partout la fraction s'écrit
     sur la MÊME plaque claire, au même endroit, et une écriture large efface les ouvertures */
  const cases = vm.runInContext(`(() => WORLDS.map(w => ({ id: w.id,
    f: targetSVG({x:0, y:0, need:[3,4]}, null, '', '', w.id),
    d: targetSVG({x:0, y:0, need:[1,4], disp:"0,25"}, null, '', '', w.id),
    p: targetSVG({x:0, y:0, need:[3,4], porte:1}, null, 'A', '', w.id) })))()`, context);
  const plaqueCentre = '<rect class="plaque" x="28.5" y="47.5" width="43" height="49"';
  const plaqueLarge = '<rect class="plaque" x="12" y="50" width="76" height="42"';
  for (const c of cases) {
    if (c.id === 'foret') { assert.ok(!c.f.includes('class="plaque"'), 'la forêt garde son kiosque'); continue; }
    if (c.id === 'pitons') assert.ok(c.f.includes('<g class="caserose">'), 'les pitons (Cilaos) gardent la maison rose');
    else assert.ok(c.f.includes(`<g class="casemonde cm-${c.id}">`), `le monde ${c.id} a sa propre case`);
    assert.ok(c.f.includes(plaqueCentre) && c.f.includes('y1="74.5"'), `${c.id} : la fraction est sur la plaque claire du centre`);
    assert.ok(c.d.includes(plaqueLarge), `${c.id} : 0,25 a toute la largeur de la plaque`);
    if (c.id !== 'foret') assert.ok(!c.d.includes('fill="#5f7480"') && !c.p.includes('fill="#5f7480"') && c.p.includes(plaqueLarge),
      `${c.id} : ni fenêtre ni porte de façade avec 0,25, ni sur une case à entrée orientée`);
    assert.ok(!c.f.includes('#24406b'), `${c.id} : pas de panneau solaire sur les maisons`);
  }
  /* le texte libre de l'atelier est échappé (un « & » ne casse plus le dessin) */
  assert.ok(vm.runInContext(`targetSVG({x:0,y:0,need:[1,2],disp:"a&b"},null,'','','lagon')`, context).includes('a&amp;b'));
  /* case sombre / claire, cercle rouge qui reste, cercle vert qui clignote (23 et 24/12/2026, choix de Gwenael) */
  const etats = vm.runInContext(`(() => WORLDS.map(w => { const t = {x:0, y:0, need:[1,2]}; return { id: w.id,
    sans: targetSVG(t, {st:'none'}, '', 0, w.id), refus: targetSVG(t, {st:'wrong', got:[1,1]}, '', 0, w.id, {ok:false, age:300}),
    refusApres: targetSVG(t, {st:'wrong', got:[1,1]}, '', 0, w.id),
    bon: targetSVG(t, {st:'ok'}, '', 0, w.id, {ok:true, age:5000}), fete: targetSVG(t, {st:'ok'}, '', 0, w.id) }; }))()`, context);
  for (const e of etats) {
    assert.ok(e.sans.includes('class="nuit"') && !e.sans.includes('class="jour"') && !e.sans.includes('class="cercle'), `${e.id} : sans rayon, sombre et sans cercle`);
    assert.ok(!e.refus.includes('class="jour"') && e.refus.includes('class="maison non"') && e.refus.includes('class="cercle-non"')
      && e.refus.includes('animation-delay:-300ms'), `${e.id} : mauvais rayon, sombre, cercle rouge, elle fait non`);
    assert.ok(e.refusApres.includes('class="cercle-non"') && !e.refusApres.includes('maison non'), `${e.id} : le cercle rouge reste, le mouvement s'arrête`);
    assert.ok(/class="tlit"/.test(e.bon) && e.bon.includes('class="jour"') && e.bon.includes('class="cercle-ok"') && e.bon.includes('animation-delay:-5000ms'), `${e.id} : bon rayon, claire, cercle vert`);
    assert.ok(e.fete.includes('class="jour"') && !e.fete.includes('class="cercle'), `${e.id} : à la victoire, claire et sans cercle`);
  }
  const signes = vm.runInContext(`(() => { signesVus = null; const f = {win:false, stats:[{st:'wrong',got:[1,1]},{st:'none'}]};
    const un = signesCases(f), deux = signesCases(f); signesVus.forEach(v => { v.t -= SIGNE_MS + 1; });
    const tard = signesCases(f), change = signesCases({win:false, stats:[{st:'wrong',got:[1,2]},{st:'ok'}]});
    signesVus.forEach(v => { v.t -= SIGNE_MS + 1; });
    const reste = signesCases({win:false, stats:[{st:'wrong',got:[1,2]},{st:'ok'}]}), deuxOk = signesCases({win:false, stats:[{st:'ok'},{st:'ok'}]});
    const gagne = signesCases({win:true, stats:[{st:'ok'},{st:'ok'}]}); signesVus = null;
    return JSON.stringify([un, deux, tard, change, reste, deuxOk, gagne].map(l => l.map(x => x && x.ok)).concat(deuxOk[0].age === deuxOk[1].age)); })()`, context);
  assert.equal(signes, JSON.stringify([[false,null],[false,null],[null,null],[false,true],[null,true],[true,true],[null,null],true]),
    'le « non » passe, le cercle vert reste, tous battent ensemble, rien à la victoire');
  assert.equal(new Set(cases.map(c => c.f.replace(/<g class="tneed">[\s\S]*$/, ''))).size, cases.length,
    'les neuf mondes ont neuf cases différentes');
  assert.match(plateau.disp, /<text class="tneed"[^>]*>0,5<\/text>/,
    "les écritures décimales et pourcentages restent telles quelles");
  assert.ok(plateau.douze.includes('x1="31"'), "barre élargie pour les douzièmes");
  /* plus aucun filtre sur les rayons : le halo est un second trait (lot « lisibilité ») */
  assert.doesNotMatch(js.render, /style="filter:drop-shadow/);
  assert.match(js.render, /class="beamhalo"/);
  assert.match(plateau.rayon, /^<g class="beamlbl" data-seg="7"/);
  assert.ok(plateau.rayon.includes("font-size:23px") && (plateau.rayon.match(/<text/g) || []).length === 2,
    "l'étiquette de rayon 3/4 est empilée, chiffres à 23 px");
  assert.match(plateau.rayonEntier, /<text class="beamlbl"[^>]*>2<\/text>/,
    "un rayon entier garde son étiquette simple");
  assert.match(js.engine, /function sceneCours/);
  assert.match(js.engine, /function bandeLbl/);
  assert.match(js.engine, /function cEtiq/);
  /* mention Refraction (14/08, textes exacts de Gwenael) : courte au pied de la
     page, complète dans le panneau « D'où vient Solèy ? » */
  assert.match(html, /Solèy est librement adapté de Refraction \(Center for Game Science, université de Washington, 2010\)\./);
  assert.match(html, /id="aproposov" role="dialog" aria-modal="true"/);
  assert.match(html, /L'idée de Solèy vient de Refraction/);
  assert.match(html, /Merci aux créateurs de Refraction\./);
  assert.match(js.ui, /aproposbtn/);
});

test("le paysage mobile et le plein écran utilisent réellement tout le viewport", () => {
  assert.match(css, /@media \(orientation:landscape\)\{/);
  assert.match(js.ui, /matchMedia\('\(orientation:landscape\)'\)/);
  assert.match(css, /height:100dvh/);
  assert.match(css, /env\(safe-area-inset-left\)/);
  assert.match(js.ui, /--board-ratio/);
  assert.match(css, /aspect-ratio:var\(--board-ratio/);
  assert.match(js.ui, /const boardW=Math\.max\(120,Math\.min\(availH\*ratio,availW-sidebarMin-gap\)\)/);
  assert.match(js.ui, /pl\.style\.flexBasis=`\$\{boardW\}px`/);
  assert.match(js.ui, /pl\.style\.height=`\$\{boardH\}px`/);
  assert.match(css, /min-width:44px;min-height:44px/);
  assert.match(css, /#topbar,#introline,#toolbox,#status\{flex-shrink:0;\}/);
  assert.match(js.ui, /fsbtn\.addEventListener\('click',async/);
  assert.match(js.ui, /requestFS\.call\(target\)/);
  assert.match(js.ui, /const nativeFullscreen=typeof requestFS==='function'&&typeof exitFS==='function'/);
  assert.match(js.ui, /const portrait=window\.matchMedia\('\(orientation:portrait\)'\)/);
  assert.match(js.ui, /const hide=standalone\|\|\(!nativeFullscreen&&mobileDevice&&portrait\.matches\)/);
  assert.match(js.ui, /fsbtn\.hidden=hide/);
  assert.match(js.ui, /portrait\.addEventListener\('change',syncAvailability\)/);
  assert.match(html, /id="fsbtn"[^>]*hidden/);
  assert.match(css, /#fsbtn\[hidden\]\{display:none !important;\}/);
  assert.match(js.ui, /Masquer la barre d’outils/);
  assert.match(js.ui, /window\.visualViewport/);
  assert.doesNotMatch(tout, /navigationUI:'hide'/);
  assert.doesNotMatch(tout, /orientation:landscape\) and \(min-width:640px\)/);
  assert.doesNotMatch(tout, /function fallback\(/);
});

test("la victoire propage chaque rayon jusqu’aux maisons avant les confettis", () => {
  assert.match(css, /\.beam\.win-draw,\.beampath\.win-draw/);
  assert.match(css, /animation:win-draw[^;]*both/);
  assert.match(css, /@keyframes win-draw\{from\{stroke-dashoffset:var\(--win-length\)/);
  assert.match(js.engine, /const pause=\.4,drawStart=\.1,SPEED=620/);
  assert.match(js.engine, /const arrival=sg\.parents\.length\?Math\.max/);
  assert.match(js.engine, /d\.ins\.map\(dir=>merges\[pk\]\[dir\]\.segId\)/);
  assert.match(js.engine, /path\.getTotalLength\(\)/);
  assert.match(js.engine, /p\.sg\.targetIndex>=0/);
  assert.match(js.engine, /const T=\(pause\+lastArrival\+\.3\)\*1000/);
  assert.match(js.render, /class="placed fixed-piece" data-cell=/);
  assert.doesNotMatch(tout, /drawStart\+i\*0\.2/);
  assert.doesNotMatch(tout, /@keyframes retractseg/);
});

test("le logo maths&go s’intègre au soleil sans plaque blanche", () => {
  assert.ok(fs.existsSync(logoPath));
  assert.match(html, /<img src="\/assets\/img\/mathsgo-logo-soley\.png" alt="maths&go"/);
  assert.match(css, /\.brandmark\{[\s\S]*?border:0;background:transparent/);
  assert.match(css, /html\{background:#241b4d;\}/);
  assert.match(html, /meta name="robots" content="index, follow, max-image-preview:large"/);
  assert.match(css, /filter:none/);
  assert.doesNotMatch(tout, /#fffdf8/);
  assert.doesNotMatch(tout, /#FFEEDA/);
  /* le logo lui-même ne doit jamais être re-filtré (le gris des mondes verrouillés, lui, est voulu) */
  assert.doesNotMatch(css, /\.brandmark[^{]*\{[^}]*grayscale/);
});

/* L'IMAGE D'UN COURS DIT-ELLE CE QUE SA PHRASE DIT ? (17/08)
   Le lot E a gravé la règle : « quand une image porte une démonstration, le
   vérificateur doit mesurer L'IMAGE, pas seulement les textes ». Son propre outil ne
   la tenait pas — il calculait `n / dénominateur` sur les DONNÉES de `scene.parts` et
   n'appelait jamais le dessinateur : un défaut de rendu serait passé au vert. Et il
   est daté, donc jamais lancé.
   Ce test-ci APPELLE `construireCours` et relève les rectangles réellement émis. Il
   tourne à chaque PR, et il vaut pour TOUT cours à scène `parts`, présents et à venir :
   on ne réécrit rien quand un cours s'ajoute. */
test("la scène `echelle` dessine ce qu'elle annonce : longueurs, égalités et graduation (lot 2b)", () => {
  /* Frère du test des bandes ci-dessous, pour la scène des longueurs plus grandes que 1
     (spec-pedagogie-lot2 §A0) : (1) autant de rectangles que de cases annoncées par
     ligne ; (2) chaque ligne mesure W × somme / unites ; (3) les paires `egales` ont la
     même longueur PEINTE ; (4) le trait de graduation de valeur v tombe à X0 + W·v/unites. */
  const context = createGameContext();
  const mesures = vm.runInContext(`(() => {
    const out = {};
    Object.keys(COURS).filter(id => COURS[id].scene && COURS[id].scene.echelle).forEach(id => {
      /* mesuré sur le PANNEAU réellement construit (contre-avis Codex : un panneau vide passait) */
      const E = COURS[id].scene.echelle, svg = construireCours(id);
      const rects = [...svg.matchAll(/<rect class="bande" x="([\\d.]+)" y="(\\d+)" width="([\\d.]+)"[^>]*?>/g)]
        .map(m => ({ x: +m[1], y: +m[2], w: +m[3], pale: /opacity="\\.2"/.test(m[0]) }));
      const parY = new Map();
      rects.forEach(r => { if (!parY.has(r.y)) parY.set(r.y, []); parY.get(r.y).push(r); });
      const lignes = [...parY.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      const grad = [...svg.matchAll(/class="grad" data-v="(\\d+)\\/(\\d+)" x1="([\\d.]+)"/g)].map(m => ({ v: +m[1] / +m[2], x: +m[3] }));
      out[id] = {
        unites: E.unites, parts: lignes.map(v => v.length),
        annonces: E.lignes.map(L => L.cases.length),
        totales: lignes.map(v => v.reduce((s, r) => s + r.w, 0)),
        sommes: E.lignes.map(L => L.cases.reduce((s, c) => { const f = Array.isArray(c) ? c : c.f; return s + f[0] / f[1]; }, 0)),
        peintes: lignes.map(v => v.filter(r => !r.pale).reduce((s, r) => s + r.w, 0)),
        egales: E.egales || [], grad,
        origines: lignes.map(v => v[0].x),
        continues: lignes.every(v => v.every((r, i) => i === 0 || Math.abs(v[i - 1].x + v[i - 1].w - r.x) < 0.2)),
        pales: lignes.map(v => v.filter(r => r.pale).length),
        etiquettes: [...svg.matchAll(/<text x="[\\d.]+" y="\\d+" text-anchor="middle" font-size="16" font-weight="800" fill="#e9e4ff">([^<]+)<\\/text>/g)].map(m => m[1]),
        fracGrad: [...svg.matchAll(/<g class="gradfrac">.*?>(\\d+)<\\/text>.*?>(\\d+)<\\/text><\\/g>/g)].map(m => m[1] + "/" + m[2])
      };
    });
    return out;
  })()`, context);
  assert.deepEqual(Object.keys(mesures), ["avant-apres", "depasse-un", "quantite", "quotient", "pourcentages", "pourcentage-tout", "petit-soleil"],
    "les cours à scène `echelle` connus ; en ajouter un ici est volontaire");
  /* les longueurs PEINTES attendues, écrites à la main (W = 300) : un dessin faux ne passe plus */
  const attendu = {
    "avant-apres": { peintes: [300, 150, 150], pales: [0, 1, 0], grad: [0, 1, 2, 3, 4, 5, 6].map(i => i / 2), etiq: ["0", "1", "2", "3"] },
    "depasse-un": { peintes: [225, 225], pales: [0, 0], grad: [0, 1, 2, 3, 4].map(i => i / 2), etiq: ["0", "1", "2"] },
    quantite: { peintes: [300, 300], pales: [0, 0], grad: [0, 1, 2], etiq: ["0", "1", "2"] },
    quotient: { peintes: [300, 100, 100], pales: [0, 2, 4], grad: [0, 1, 2, 3, 4, 5, 6].map(i => i / 3), etiq: ["0", "1", "2"] },
    pourcentages: { peintes: [300, 300, 300], pales: [0, 0, 0], grad: [0, 1, 2, 3, 4].map(i => i / 4),
      etiq: ["0\u202f%", "25\u202f%", "50\u202f%", "100\u202f%"] },
    "pourcentage-tout": { peintes: [300, 150, 75], pales: [0, 1, 3], grad: [0, 1, 2, 3, 4].map(i => i / 2),
      etiq: ["0", "1", "2"], frac: ["1/2"] },
    "petit-soleil": { peintes: [150, 150, 300, 300], pales: [1, 1, 0, 0], grad: [0, 1, 2].map(i => i / 2), etiq: ["0", "1"], frac: ["1/2"] }
  };
  for (const [id, a] of Object.entries(attendu)) {
    const m = mesures[id];
    m.peintes.forEach((p, k) => assert.ok(Math.abs(p - a.peintes[k]) < 0.5, `${id} ligne ${k} : peint ${p}, attendu ${a.peintes[k]}`));
    assert.equal(m.peintes.length, a.peintes.length, `${id} : nombre de lignes`);
    assert.deepEqual([...m.pales], a.pales, `${id} : parts pâles`);
    assert.ok(m.origines.every(x => Math.abs(x - 20) < 0.2), `${id} : toutes les lignes partent de x = 20`);
    assert.equal(m.continues, true, `${id} : les cases d'une ligne se touchent bout à bout`);
    assert.deepEqual([...m.grad.map(g => Math.round(g.v * 1000) / 1000)], a.grad.map(v => Math.round(v * 1000) / 1000), `${id} : graduation complète`);
    assert.deepEqual([...m.etiquettes].sort(), [...a.etiq].sort(), `${id} : étiquettes de la droite graduée`);
    assert.deepEqual([...m.fracGrad], a.frac || [], `${id} : fractions de la graduation, empilées (R5)`);
  }
  /* chaque cours arrive bien à l'élève : le niveau qui le déclenche, en toutes lettres */
  const lien = vm.runInContext(`["Le grand labyrinthe", "Trois demis", "Un soleil qui vaut 2", "Deux tiers d'un coup", "Les pourcentages", "Le grand marché", "Deux soleils"]
    .map(n => (LV.find(l => l.name === n) || {}).cours)`, context);
  assert.deepEqual([...lien], ["avant-apres", "depasse-un", "quantite", "quotient", "pourcentages", "pourcentage-tout", "petit-soleil"],
    "les sept niveaux déclenchent leur cours");
  /* « À ton avis… » : l'égalité de la réponse est une vraie égalité (eq), pas du texte ;
     et rien de la réponse n'est dans le panneau avant le toucher */
  const avis = vm.runInContext(`["depasse-un", "quotient", "pourcentages"].map(id => {
    const p = COURS[id].predire, h = construireCours(id);
    return { eq: !!p.eq && !/[=÷]/.test(p.reponse), cache: !h.includes(eqHTML(p.eq)) && !h.includes(p.reponse) };
  })`, context);
  avis.forEach((v, k) => { assert.equal(v.eq, true, `prédire ${k} : égalité dans eq`); assert.equal(v.cache, true, `prédire ${k} : réponse cachée`); });
  for (const [id, m] of Object.entries(mesures)) {
    assert.deepEqual([...m.parts], [...m.annonces], `${id} : autant de rectangles que de cases annoncées`);
    m.totales.forEach((t, k) => assert.ok(Math.abs(t - 300 * m.sommes[k] / m.unites) < 0.5,
      `${id} ligne ${k} : ${t} au lieu de ${300 * m.sommes[k] / m.unites}`));
    m.egales.forEach(([a, b]) => assert.ok(Math.abs(m.peintes[a] - m.peintes[b]) < 0.5,
      `${id} : les lignes ${a} et ${b} doivent avoir la même longueur peinte — ${m.peintes}`));
    assert.ok(m.grad.length > 0, `${id} : la graduation est dessinée`);
    m.grad.forEach(g => assert.ok(Math.abs(g.x - (20 + 300 * g.v / m.unites)) < 0.5,
      `${id} : le trait ${g.v} doit tomber à ${20 + 300 * g.v / m.unites}, il est à ${g.x}`));
  }
  /* le test mord : une bande faussée le fait échouer */
  const faux = vm.runInContext(`(() => { const sc = JSON.parse(JSON.stringify(COURS['depasse-un'].scene));
    sc.echelle.lignes[1].cases[1] = [1, 3];
    const svg = sceneEchelle(sc, () => 0).svg;
    const w = [...svg.matchAll(/<rect class="bande" x="[\\d.]+" y="(\\d+)" width="([\\d.]+)"/g)];
    const parY = {}; w.forEach(m => { parY[m[1]] = (parY[m[1]] || 0) + +m[2]; });
    return Object.values(parY); })()`, context);
  assert.ok(Math.abs(faux[0] - faux[1]) > 0.5, "une case faussée doit casser l'égalité des longueurs");
});

test("le cours des écritures décimales : deux droites alignées, puis un euro partagé en quatre", () => {
  const context = createGameContext();
  const m = vm.runInContext(`(() => {
    const h = construireCours('decimales'), num = t => t.split('/').reduce((a, b) => a / b);
    const traits = cl => [...h.matchAll(new RegExp('class="' + cl + '" data-v="([^"]+)" x1="([\\\\d.]+)"', 'g'))]
      .map(t => ({ v: num(t[1]), x: +t[2] }));
    return {
      haut: traits('gradf'), bas: traits('gradd'),
      liens: [...h.matchAll(/class="lien" data-dec="([^"]+)" x1="([\\d.]+)" y1="\\d+" x2="([\\d.]+)"/g)]
        .map(t => ({ dec: +t[1].replace(',', '.'), x1: +t[2], x2: +t[3] })),
      reperes: COURS.decimales.scene.images[0].droites.reperes.map(r => r.f[0] / r.f[1]),
      euro: [...h.matchAll(/<rect class="bande" x="[\\d.]+" y="(\\d+)" width="([\\d.]+)"/g)].map(t => [+t[1], +t[2]]),
      ordre: h.indexOf('class="gradd"') < h.indexOf('cinq dixièmes') && h.indexOf('cinq dixièmes') < h.indexOf('25 c<')
        && h.indexOf('25 c<') < h.indexOf('chaque part vaut 25')
    };
  })()`, context);
  assert.equal(m.bas.length, 11, "la droite du bas est graduée en dixièmes");
  const [x0, x1] = [m.bas[0].x, m.bas[10].x];
  for (const t of [...m.haut, ...m.bas])
    assert.ok(Math.abs(t.x - (x0 + (x1 - x0) * t.v)) < 0.1, `le trait ${t.v} est à sa place sur les deux droites`);
  /* chaque pointillé est vertical, et relie une fraction à SON écriture à virgule */
  assert.deepEqual([...m.liens.map(l => l.dec)], [...m.reperes]);
  for (const l of m.liens) {
    assert.equal(l.x1, l.x2, `${l.dec} : pointillé vertical`);
    assert.ok(Math.abs(l.x1 - (x0 + (x1 - x0) * l.dec)) < 0.1, `${l.dec} : à sa place`);
  }
  const lignes = {};
  m.euro.forEach(([y, w]) => (lignes[y] ??= []).push(w));
  assert.deepEqual(Object.values(lignes).map(l => [...l]), [[300], [75, 75, 75, 75], [75, 75, 75, 75]],
    "un euro, puis quatre parts égales de même longueur totale");
  assert.equal(m.ordre, true, "chaque image est suivie de ses phrases");
});

test("les cours en bandes démontrent vraiment ce qu'ils affirment", () => {
  const context = createGameContext();
  const mesures = vm.runInContext(`(() => {
    const out = {};
    /* une scène « parts » seule, ou plusieurs images dont des bandes (« Comparer deux
       parts », 23/12/2026) : chaque image est mesurée à part, « id#2 » pour la deuxième */
    Object.keys(COURS).filter(id => COURS[id].scene).flatMap(id => {
      const sc = COURS[id].scene;
      return (sc.images || [sc]).map((im, k) => [k ? id + "#" + (k + 1) : id, im]).filter(([, im]) => im.parts);
    }).forEach(([id, im]) => {
      const html = sceneParts(im, () => 0).svg;
      /* les parts pâles (opacity=".2") ne sont pas peintes ; on somme les autres */
      const rects = [...html.matchAll(/<rect class="bande" x="([\\d.]+)" y="(\\d+)" width="([\\d.]+)"[^>]*?>/g)]
        .map(m => ({ y: +m[2], w: +m[3], pale: /opacity="\\.2"/.test(m[0]) }));
      const parY = new Map();
      rects.forEach(r => { if (!parY.has(r.y)) parY.set(r.y, []); parY.get(r.y).push(r); });
      const lignes = [...parY.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      out[id] = {
        bandes: lignes.length,
        parts: lignes.map(v => v.length),
        totales: lignes.map(v => v.reduce((s, r) => s + r.w, 0)),
        peintes: lignes.map(v => v.filter(r => !r.pale).reduce((s, r) => s + r.w, 0)),
        annonces: im.parts.map(p => p.f[1])
      };
    });
    return out;
  })()`, context);

  const ids = Object.keys(mesures);
  assert.deepEqual(ids, ["equivalence", "ecritures", "comparaison", "comparaison#2", "loupe"],
    "les cours à scène `parts` connus ; en ajouter un ici est volontaire");

  for (const [id, m] of Object.entries(mesures)) {
    /* le SVG dessine-t-il le découpage que les données annoncent ? */
    assert.deepEqual([...m.parts], [...m.annonces],
      `${id} : le nombre de parts dessinées doit valoir le dénominateur annoncé`);
    /* comparer des longueurs n'a de sens que sur des bandes de même longueur */
    const [ref] = m.totales;
    assert.ok(m.totales.every(t => Math.abs(t - ref) < 0.5),
      `${id} : les bandes doivent avoir la même longueur totale — ${m.totales}`);
  }

  /* « La même part, écrite autrement » : trois écritures, UNE seule longueur peinte.
     La tolérance absorbe l'arrondi à la décimale des largeurs (248/6). */
  const eq = mesures.equivalence;
  assert.ok(eq.peintes.every(p => Math.abs(p - eq.peintes[0]) < 0.5),
    `équivalence : les longueurs peintes doivent être ÉGALES — ${eq.peintes}`);
  assert.equal(new Set(eq.parts).size, eq.parts.length,
    "équivalence : des découpages tous différents, sinon l'image ne montre rien");

  /* « Qui se cache sous l'écriture ? » (lot pitons-1) : DEUX paires — dans chaque
     paire la longueur peinte est identique (3/6 rejoint le demi, 2/8 rejoint le
     quart), et la paire du demi domine celle du quart. Le cours du niveau 1 ne
     montre plus que ce que SON niveau affiche ; celles-ci vivent au niveau 2. */
  const ec = mesures.ecritures;
  assert.equal(ec.bandes, 4, "écritures : deux paires de bandes");
  assert.ok(Math.abs(ec.peintes[0] - ec.peintes[1]) < 0.5,
    `écritures : 3/6 peint la longueur du demi — ${ec.peintes}`);
  assert.ok(Math.abs(ec.peintes[2] - ec.peintes[3]) < 0.5,
    `écritures : 2/8 peint la longueur du quart — ${ec.peintes}`);
  assert.ok(ec.peintes[0] > ec.peintes[2] + 0.5,
    "écritures : la paire du demi domine la paire du quart");

  /* « Comparer deux parts » : le dénominateur MONTE pendant que la part RÉTRÉCIT.
     C'est le contre-sens qui prend tous les élèves — l'image doit le démontrer. */
  /* LOT 2a : « Multiplier une part » — la longueur peinte DOUBLE (1/3 × 2), sur deux
     bandes de tiers. */
  const lo = mesures.loupe;
  assert.deepEqual([...lo.parts], [3, 3], "loupe : deux bandes coupées en tiers");
  assert.ok(Math.abs(lo.peintes[1] - 2 * lo.peintes[0]) < 0.5,
    `loupe : la longueur peinte double — ${lo.peintes}`);
  const cp = mesures.comparaison;
  assert.ok(cp.peintes.every((p, i) => i === 0 || p < cp.peintes[i - 1] - 0.5),
    `comparaison : les longueurs peintes doivent DÉCROÎTRE strictement — ${cp.peintes}`);
  assert.ok(cp.parts.every((n, i) => i === 0 || n > cp.parts[i - 1]),
    `comparaison : le dénominateur doit monter — ${cp.parts}`);
  /* la deuxième image compare 2/4 et 2/5 : le même nombre en haut, des parts plus courtes */
  const cd = mesures["comparaison#2"];
  assert.deepEqual([...cd.parts], [4, 5], "comparaison : des quarts puis des cinquièmes");
  assert.ok(cd.peintes[1] < cd.peintes[0] - 0.5, `comparaison : 2/5 est plus court que 2/4 — ${cd.peintes}`);
});

test("la miniature Solèy respecte le format du catalogue", () => {
  assert.match(thumbnail, /<svg[^>]*width="720"[^>]*height="320"[^>]*viewBox="0 0 720 320"/);
  assert.match(thumbnail, /Solèy — jeu de fractions/);
  // Refaite le 23/12/2026 avec les dessins du jeu : plus de compteur de niveaux
  // (il mentait à chaque lot), et trois tiers pour un rayon entier.
  assert.doesNotMatch(thumbnail, /niveaux/i);
  for (const monde of ["lagon", "pitons", "mafate"]) assert.match(thumbnail, new RegExp(`id="case-${monde}"`));
});

test("refonte : le fruit se mérite, les portes orientent, les fruits à valeur trient", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    const joue = (i, plan) => {
      cur = i; state.placed = {};
      for (const [ti,x,y] of plan) state.placed[x+","+y] = { def: LV[i].tools[ti], ti };
      return simulate();
    };
    /* P2 (AUDIT-33-IDEES.md, idée 11) : chaque niveau retouché ou nouveau porte un
       solMin — un plan gagnant qui ne ramasse PAS tous les fruits. Depuis l'essai
       du 15/08, la règle n'a PLUS d'exception : « La chambre close » et « Le tour
       close » a été redessinée au solveur et son fruit se mérite désormais comme
       les autres. La dernière, « Le tour du lagon », est tombée le 23/12 : le niveau se
       gagne en 3 pièces sans tout ramasser, son solMin le montre. */
    const EXCEPTIONS = new Set();
    const failures = [];
    let couverts = 0;
    LV.forEach((l, i) => {
      if (!l.solMin) return;
      couverts++;
      const min = joue(i, l.solMin);
      if (!min.win) failures.push(l.name + " : solMin ne gagne pas");
      if (!EXCEPTIONS.has(l.name) && l.fruits.length && min.fruits.size >= l.fruits.length)
        failures.push(l.name + " : solMin ramasse tout, le fruit ne se mérite pas");
      if (l.solB) {
        const b = joue(i, l.solB);
        if (!b.win) failures.push(l.name + " : la deuxième architecture (solB) ne gagne pas");
      }
    });
    /* Portes orientées : bon côté accepte, mauvais côté bloque, sans porte inchangé. */
    const mk = p => ({w:'test',name:'t-porte',sub:'',cols:5,rows:3,
      suns:[{x:0,y:1,dir:1}],targets:[{x:3,y:1,need:[1,1],porte:p}],
      rocks:[],fruits:[],tools:[],sol:[]});
    const portes = [3,1,undefined].map(p => {
      LV.push(mk(p)); cur = LV.length-1; state.placed = {};
      const w = simulate().win; LV.pop(); return w;
    });
    /* Fruit à valeur : un rayon entier ne cueille pas un fruit marqué 1/2. */
    LV.push({w:'test',name:'t-val',sub:'',cols:5,rows:3,
      suns:[{x:0,y:1,dir:1}],targets:[{x:4,y:1,need:[1,1]}],
      rocks:[],fruits:[[2,1,[1,2]]],tools:[],sol:[]});
    cur = LV.length-1; state.placed = {};
    const val = simulate(); LV.pop();
    return { failures, couverts, portes, valWin: val.win, valFruits: val.fruits.size };
  })()`, context);
  assert.deepEqual([...r.failures], []);
  /* 14 depuis le lot C (16/08) : « La moitié du quart » entre dans la couche P2. Une
     découverte n'avait jamais porté de fruit — « elle se gagne, elle ne se mérite pas ».
     Elle le peut sans rien casser, car le déverrouillage ne lit que `save.done` : le
     fruit n'ajoute qu'une couche d'étoiles. `solMin` gagne en 4 pièces sans le letchi,
     `sol` en prend 5 et ramasse tout — le contrôle ci-dessus le prouve.
     15 depuis le lot vérité (17/08) : « L'addition du marché », redessinée pour forcer
     l'addition qu'elle annonce, entre à son tour dans la couche P2 — premier solMin
     hors du lagon et de la canne. */
  /* 19 depuis le lot pitons-1 : les deux niveaux neufs entrent avec leur solMin, et
     les retouches fruits de « Égal ou pas ? » et du « Col des comparaisons » prouvent
     désormais leur couche ☀☀☀ — premiers solMin des pitons. */
  /* 23 depuis la refonte des pitons (23/12/2026) : 4 niveaux neufs, dont 2 défis, chacun avec sa solution sans le fruit */
  /* 29 depuis la refonte de la forêt (23/12) : 6 plateaux neufs, dont 3 défis */
  /* 34 depuis la refonte du volcan (23/12) : 5 plateaux, dont 3 défis */
  /* 67 depuis la refonte des tunnels et de Mafate (23/12) : 18 plateaux, dont 10 défis */
  /* 81 depuis le 25/12 : deux défis au lagon, trois plateaux aux tunnels, les neuf de l'usine */
  assert.equal(r.couverts, 81, "lagon 5 + canne 8 + « La moitié du quart » + « L'addition du marché » + les 8 des pitons + les 6 de la forêt + les 5 du volcan + ceux des soleils et du marché + les 21 des tunnels et de Mafate + les 9 de l'usine");
  assert.deepEqual([...r.portes], [true, false, true]);
  assert.equal(r.valWin, true);
  assert.equal(r.valFruits, 0, "le rayon entier ne cueille pas le fruit marqué 1/2");
});

test("la couleur neuve est vraiment neuve : aucun ÷3 en boîte avant sa découverte", () => {
  /* Lot vérité (17/08) : « Partage en tiers » promet « Regarde la nouvelle
     couleur ! » — mais deux boîtes du lagon (« Le tour du lagon », « La part
     perdue ») glissaient un ÷3 piège AVANT cette découverte. La couleur bleue
     était donc déjà vue, et la consigne de « La part perdue » (« le prisme, lui,
     coupe toujours en deux ») était contredite par sa propre boîte. Les pièges
     sont devenus des ÷2 d'orientation trompeuse, mesurés au solveur pour que la
     résistance survive (R : 518→371 et 1 907→1 091 — même ordre de grandeur).
     Ce test grave la règle pour tout niveau présent et futur : le ÷3 n'existe
     dans aucune boîte, ni en pièce scellée, avant le niveau `dec:'tiers'`.
     (Le ÷2 de « Zigzag dans le corail » précède lui aussi sa découverte — cas
     connu, décision en attente : sa consigne ne promet aucune couleur neuve.) */
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    const iTiers = LV.findIndex(l => l.dec === 'tiers');
    const fautifs = [];
    LV.slice(0, iTiers).forEach(l => {
      if (l.tools.some(t => t.t === 's3')) fautifs.push(l.name + ' (boîte)');
      if ((l.fixed || []).some(([p]) => p.t === 's3')) fautifs.push(l.name + ' (scellée)');
    });
    return { iTiers, fautifs };
  })()`, context);
  assert.ok(r.iTiers > 0, "la découverte du tiers existe");
  assert.deepEqual([...r.fautifs], [], "aucun ÷3 avant « Partage en tiers »");
});

test("deux onglets ne s'effacent plus la progression (audit Codex 18/12, B02)", () => {
  const disque = new Map();
  const stockage = { getItem: k => disque.has(k) ? disque.get(k) : null, setItem: (k, v) => disque.set(k, String(v)) };
  const ecouteurs = [];
  /* un onglet = levels + engine, avec un vrai écouteur « storage » */
  const onglet = (lecture = stockage) => {
    const fen = { addEventListener: (type, f) => { if (type === "storage") ecouteurs.push({ c, f }); } };
    const c = vm.createContext({ localStorage: lecture, window: fen });
    vm.runInContext(js.levels, c);
    vm.runInContext(js.engine, c);
    return c;
  };
  /* le navigateur prévient les AUTRES onglets après chaque écriture */
  const prevenir = (auteur, cle, ancienne, nouvelle) => {
    for (const { c, f } of ecouteurs) if (c !== auteur) f({ key: cle, oldValue: ancienne, newValue: nouvelle, storageArea: stockage });
  };
  const CLE = "soley-save-v5";
  const A = onglet(), B = onglet();
  const id = i => vm.runInContext(`lvId(${i})`, A);
  const premier = id(0), zigzag = id(1);   // Premier rayon : 0 fruit ; Zigzag : 1 fruit
  /* ÉCRITURES CROISÉES : A et B lisent tous les deux un appareil vide, B écrit Zigzag,
     puis A écrit Premier rayon par-dessus sans avoir vu Zigzag. */
  const lectureVide = { getItem: () => null, setItem: (k, v) => disque.set(k, String(v)) };
  A.localStorage = lectureVide;
  vm.runInContext("save.done[lvId(1)]=true;save.fruits[lvId(1)]=1;save.pieces[lvId(1)]=2;persist();", B);
  const apresB = disque.get(CLE);
  vm.runInContext("save.done[lvId(0)]=true;save.pieces[lvId(0)]=1;persist();", A);
  A.localStorage = stockage;
  const apresA = disque.get(CLE);
  assert.equal(JSON.parse(apresA).done[zigzag], undefined, "la course existe bien : A a écrasé Zigzag");
  prevenir(B, CLE, null, apresB);         // A apprend l'écriture de B
  prevenir(A, CLE, apresB, apresA);       // B apprend celle de A : il voit Zigzag perdu et répare
  /* un 3e onglet, ouvert ensuite, relit l'appareil */
  const C = onglet();
  const lu = vm.runInContext("JSON.parse(JSON.stringify(save))", C);
  assert.equal(lu.done[premier], true);
  assert.equal(lu.done[zigzag], true, "Zigzag survit aux écritures croisées");
  assert.equal(lu.fruits[zigzag], 1);
  assert.equal(lu.pieces[zigzag], 2);
  /* données abîmées venues d'un autre onglet : ni soleil inventé, ni soleil perdu */
  const garde = disque.get(CLE);
  disque.set(CLE, JSON.stringify({ done: { [zigzag]: true }, fruits: { [zigzag]: true, [premier]: 5 }, pieces: { [zigzag]: null } }));
  prevenir(C, CLE, null, disque.get(CLE));
  disque.set(CLE, garde);
  assert.equal(vm.runInContext(`save.pieces[${JSON.stringify(zigzag)}]`, B), 2, "pieces=null ne remplace pas le meilleur score");
  assert.equal(vm.runInContext(`save.fruits[${JSON.stringify(premier)}]`, B), undefined, "pas plus de fruits que le niveau n'en a");
  /* sauvegarde effacée ailleurs : l'onglet oublie, sa prochaine victoire ne ressuscite rien */
  disque.delete(CLE);
  prevenir(C, CLE, apresA, null);
  vm.runInContext("save.done[lvId(2)]=true;persist();", A);
  assert.deepEqual(Object.keys(JSON.parse(disque.get(CLE)).done), [id(2)]);
});

test("sauvegarde entre onglets : fusion, meilleurs scores, effacement définitif (2e contre-avis Codex)", () => {
  const disque = new Map();
  let ecritures = 0;
  const stockage = { getItem: k => disque.has(k) ? disque.get(k) : null, setItem: (k, v) => { ecritures++; disque.set(k, String(v)); }, removeItem: k => disque.delete(k) };
  const ecouteurs = [];
  const onglet = () => {
    const fen = { addEventListener: (t, f) => { if (t === "storage") ecouteurs.push({ c, f }); } };
    const c = vm.createContext({ localStorage: stockage, window: fen });
    vm.runInContext(js.levels, c); vm.runInContext(js.engine, c);
    return c;
  };
  const prevenir = (auteur, ev) => { for (const { c, f } of ecouteurs) if (c !== auteur) f({ storageArea: stockage, ...ev }); };
  const CLE = "soley-save-v5";
  const A = onglet(), B = onglet();
  const ix = nom => vm.runInContext(`LV.findIndex(l=>l.name===${JSON.stringify(nom)})`, A);
  const id = i => vm.runInContext(`lvId(${i})`, A);
  const zig = ix("Zigzag dans le corail");
  /* sans aucun événement, la fusion AVANT écriture suffit pour deux écritures successives */
  vm.runInContext(`save.done[lvId(${zig})]=true;save.fruits[lvId(${zig})]=0;persist();`, A);
  vm.runInContext(`save.done[lvId(0)]=true;save.pieces[lvId(0)]=1;save.done[lvId(${zig})]=true;save.fruits[lvId(${zig})]=1;save.pieces[lvId(${zig})]=12;persist();`, B);
  let d = JSON.parse(disque.get(CLE));
  assert.equal(d.done[id(0)], true);
  assert.equal(d.fruits[id(zig)], 1, "le plus de fruits");
  assert.equal(d.pieces[id(zig)], 12, "le moins de pièces");
  /* un événement qui n'apprend rien ne provoque aucune écriture (pas de boucle) */
  ecritures = 0;
  prevenir(B, { key: CLE, newValue: disque.get(CLE) });
  assert.equal(ecritures, 0);
  /* événement d'un autre stockage (sessionStorage) : ignoré */
  const vraie = disque.get(CLE);
  disque.set(CLE, JSON.stringify({ done: { "x:y": true } }));
  prevenir(B, { key: CLE, newValue: disque.get(CLE), storageArea: {} });
  disque.set(CLE, vraie);
  assert.equal(vm.runInContext("save.done['x:y']", A), undefined);
  /* les cours vus se fusionnent aussi */
  vm.runInContext("save.cours.demi=true;persist();", A);
  vm.runInContext("save.cours.tiers=true;persist();", B);
  assert.deepEqual(Object.keys(JSON.parse(disque.get(CLE)).cours).sort(), ["demi", "tiers"]);
  /* effacement exprès, puis événement EN RETARD d'avant l'effacement : rien ne revient */
  const avant = disque.get(CLE);
  disque.delete(CLE);
  prevenir(null, { key: CLE, oldValue: avant, newValue: null });
  prevenir(null, { key: CLE, newValue: avant });
  assert.equal(disque.has(CLE), false, "on ne répare jamais une sauvegarde absente");
  assert.equal(vm.runInContext("Object.keys(save.done).length", A), 0);
  vm.runInContext("save.done[lvId(2)]=true;persist();", A);
  d = JSON.parse(disque.get(CLE));
  assert.deepEqual(Object.keys(d.done), [id(2)]);
  /* clear() (clé null) : même règle */
  prevenir(null, { key: null, newValue: null });
  assert.equal(vm.runInContext("Object.keys(save.done).length", B), 0);
});

test("un onglet en retard ne fait pas revenir une progression effacée (4e contre-avis Codex, B2.5)", () => {
  const disque = new Map();
  const stockage = { getItem: k => disque.has(k) ? disque.get(k) : null, setItem: (k, v) => disque.set(k, String(v)) };
  const ecouteurs = new Map();
  const onglet = () => {
    const c = vm.createContext({ localStorage: stockage, window: { addEventListener: (t, f) => { if (t === "storage") ecouteurs.set(c, f); } } });
    vm.runInContext(js.levels, c); vm.runInContext(js.engine, c);
    return c;
  };
  const CLE = "soley-save-v5";
  const A = onglet(), B = onglet();
  vm.runInContext("save.done[lvId(0)]=true;save.pieces[lvId(0)]=1;persist();", A);
  const e1 = { key: CLE, newValue: disque.get(CLE), storageArea: stockage };   // B ne l'a pas encore traité
  disque.delete(CLE);
  const e2 = { key: CLE, newValue: null, storageArea: stockage };
  const C = onglet();
  vm.runInContext("save.done[lvId(1)]=true;save.fruits[lvId(1)]=1;save.pieces[lvId(1)]=2;persist();", C);
  const e3 = { key: CLE, newValue: disque.get(CLE), storageArea: stockage };
  const f = ecouteurs.get(B);
  f(e1); f(e2); f(e3);   // B traite enfin ses événements, dans l'ordre
  const d = JSON.parse(disque.get(CLE));
  assert.deepEqual(Object.keys(d.done), [vm.runInContext("lvId(1)", A)], "Premier rayon, effacé, ne revient pas");
});

test("niveau refondu avec moins de fruits : l'ancien score est ramené, aucun soleil perdu", () => {
  const ctx = (brut) => {
    const c = vm.createContext({ localStorage: { getItem: () => JSON.stringify(brut), setItem() {} } });
    vm.runInContext(js.levels, c); vm.runInContext(js.engine, c);
    return c;
  };
  for (const nom of ["La chambre close", "Les deux chemins du sixième"]) {
    const sonde = ctx({});
    const i = vm.runInContext(`LV.findIndex(l=>l.name===${JSON.stringify(nom)})`, sonde);
    assert.ok(i >= 0, nom);
    const k = vm.runInContext(`lvId(${i})`, sonde);
    const max = vm.runInContext(`LV[${i}].fruits.length`, sonde);
    const sol = vm.runInContext(`LV[${i}].sol.length`, sonde);
    const c = ctx({ done: { [k]: true }, fruits: { [k]: max + 1 }, pieces: { [k]: sol } });
    assert.equal(vm.runInContext(`save.fruits[${JSON.stringify(k)}]`, c), max);
    assert.equal(vm.runInContext(`etoiles(${i})`, c), 3, `${nom} garde ses 3 soleils`);

  }
});

test("3e soleil : tous les fruits ET le minimum, dans la même partie (Gwenael, 25/12/2026)", () => {
  const k = "canne:Premier coup de sabre";   /* 5 pièces avec le fruit, 3 sans */
  const ctx = donnees => {
    const c = vm.createContext({ localStorage: { getItem: () => JSON.stringify(donnees), setItem() {} } });
    vm.runInContext(js.levels, c); vm.runInContext(js.engine, c);
    return c;
  };
  const lire = (f, p) => {
    const c = ctx({ done: { [k]: true }, fruits: { [k]: f }, pieces: p ? { [k]: p } : {} });
    return JSON.parse(vm.runInContext(`(()=>{const i=LV.findIndex(l=>lvId(LV.indexOf(l))===${JSON.stringify(k)});
      return JSON.stringify([etoiles(i),save.pieces[lvId(i)]??null]);})()`, c));
  };
  /* ancienne sauvegarde : 3 pièces sans le fruit → oubliées, sinon le fruit pris plus tard donnerait le 3e soleil */
  assert.deepEqual(lire(0, 3), [1, null]);
  assert.deepEqual(lire(1, 6), [2, 6]);
  assert.deepEqual(lire(1, 5), [3, 5]);
  assert.deepEqual(lire(1, 3), [3, 3], "un 3e soleil déjà gagné n'est pas repris");
});

test("l'atelier du professeur n'entend pas la progression des autres onglets (contre-avis Codex)", () => {
  const ecouteurs = [];
  const fen = { ATELIER_RIDEAU: "soley-save-v5", addEventListener: (t, f) => ecouteurs.push(f) };
  /* lecture permise ici : seul le garde ATELIER_RIDEAU doit arrêter l'événement */
  const stockage = { getItem: () => JSON.stringify({ done: {} }), setItem() { throw new Error("bloqué"); } };
  const c = vm.createContext({ localStorage: stockage, window: fen });
  vm.runInContext(js.levels, c);
  vm.runInContext(js.engine, c);
  for (const f of ecouteurs) f({ key: "soley-save-v5", newValue: JSON.stringify({ done: { "lagon:Premier rayon": true } }), storageArea: stockage });
  assert.equal(vm.runInContext("Object.keys(save.done).length", c), 0);
});

test("en plein écran, seule la partie est figée : la carte et la liste défilent (B01)", () => {
  assert.match(css, /body\.immersive:not\(\.horsjeu\)\{overflow:hidden;\}/);
  assert.doesNotMatch(css, /body\.immersive\{overflow:hidden;\}/);
});

test("saisie : une pièce ne se pose qu'une fois, un geste interrompu ne la perd pas (audit Codex G12-G13)", () => {
  assert.match(js.ui, /if\(Object\.values\(state\.placed\)\.some\(p=>p\.ti===ti\)\)\{state\.sel=null;redraw\(\);return false;\}/);
  assert.match(js.ui, /data-i="\$\{i\}" aria-pressed="\$\{state\.sel===i\}"\$\{usedIdx\.has\(i\)\?' disabled':''\}>/);
  assert.match(js.ui, /document\.addEventListener\('pointercancel',ev=>\{if\(tirage&&ev\.pointerId===tirage\.id\)abandonnerTirage\(\);\}\);/);
  assert.match(js.ui, /function abandonnerTirage\(\)\{[\s\S]{0,60}finTirage\(\);\n  if\(t&&t\.actif&&t\.depuis\)\{\n    state\.placed\[t\.depuis\.x\+','\+t\.depuis\.y\]=/);
});

test("une seule pièce à la fois : un second doigt ne prend rien, chaque geste suit son doigt, et rien ne suit hors du niveau (bug d'un élève, 26/12/2026)", () => {
  assert.match(js.ui, /function dejaUnePiece\(ev\)\{\n  if\(!tirage\)return false;\n  if\(!ev\.isPrimary\)return true;\n  abandonnerTirage\(\);/);
  assert.equal(js.ui.match(/dejaUnePiece\(ev\)\)return;/g).length, 2);
  assert.equal(js.ui.match(/if\(!tirage\|\|ev\.pointerId!==tirage\.id\)return;/g).length, 2);
  assert.match(js.ui, /if\(id==='play'\)pageATaille\(\);\n  else if\(tirage\)finTirage\(\);/);
});

test("pas de victoire pendant qu'une pièce est soulevée ; un glisser ne survit ni à Recommencer ni au changement de niveau (contre-avis Codex)", () => {
  assert.match(js.render, /const enTirage=typeof tirage!=='undefined'&&tirage&&tirage\.actif;\n  if\(sim\.win&&!celebrating&&!enTirage&&/);
  assert.match(js.ui, /function openLevel\(i\)\{\n  if\(jeuBloque\(\)\)return;\n  clearCeleb\(\);\n  if\(tirage\)finTirage\(\);/);
  assert.match(js.ui, /getElementById\('resetbtn'\)\.addEventListener\('click',\(\)=>\{\n  if\(tirage\)finTirage\(\);/);
});

test("numéros et « Niveau suivant » suivent l'ordre vu par l'élève : ordinaires puis défis (audit Codex G07-G08)", () => {
  const c = createGameContext();
  const r = vm.runInContext(`(() => {
    const pb = [];
    for (const w of WORLDS) {
      const o = ordreMonde(w.id);
      o.forEach((i, k) => { if (numeroDansMonde(i) !== k + 1) pb.push('numéro ' + LV[i].name); });
      const ord = o.filter(i => !LV[i].defi), def = o.filter(i => LV[i].defi);
      if (ord.length && niveauSuivant(ord[ord.length - 1]) !== null) pb.push('glisse vers un défi : ' + w.id);
      ord.slice(0, -1).forEach((i, k) => { if (niveauSuivant(i) !== ord[k + 1]) pb.push('suivant ' + LV[i].name); });
      def.slice(0, -1).forEach((i, k) => { if (niveauSuivant(i) !== def[k + 1]) pb.push('défi suivant ' + LV[i].name); });
    }
    return pb;
  })()`, c);
  assert.deepEqual([...r], []);
  /* la forêt a bien des défis, sinon ce test ne prouve rien */
  assert.ok(vm.runInContext("ordreMonde('foret').some(i=>LV[i].defi)", c));
});

test("fin d'un monde : les défis pas encore réussis sont proposés, à côté du monde suivant (nièce de Gwenael, 26/12/2026)", () => {
  const c = createGameContext();
  const r = vm.runInContext(`(() => {
    const pb = [];
    save.done = {};
    for (const w of WORLDS) {
      const ord = idxSeuil(w.id), def = idxMonde(w.id).filter(i => LV[i].defi);
      if (!ord.length) continue;
      const der = ord[ord.length - 1];
      if (defisAProposer(der).join() !== def.join()) pb.push('défis oubliés : ' + w.id);
      if ([...ord.slice(0, -1), ...def].some(i => defisAProposer(i).length)) pb.push('proposés trop tôt ou deux fois : ' + w.id);
      def.forEach(i => { save.done[lvId(i)] = true; });
      if (defisAProposer(der).length) pb.push('proposés alors que tout est réussi : ' + w.id);
    }
    return pb;
  })()`, c);
  assert.deepEqual([...r], []);
  assert.match(html, /<button id="defibtn" hidden>Essayer les défis<\/button>\s*<button id="nextbtn">/);
});

test("lot 2a : la loupe, les nombres à virgule et 100 % — flèches, réponse cachée, bandes", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => {
    const h = id => construireCours(id);
    const loupe = h('loupe'), dec = h('decimales'), cent = h('cent-pour-cent');
    const reponse = COURS.decimales.predire.reponse;
    return {
      /* loupe : UNE flèche ×2 (en haut), le trait plat « ne change pas », pas de « = » entre les deux fractions */
      loupeX2: loupe.split('>×2</text>').length - 1,
      loupePlat: loupe.includes('class="cmultplat"') && loupe.includes('ne change pas'),
      loupeSansEgal: loupe.includes('cmulteq') && !loupe.split('cmulteq')[1].split('</div>')[0].includes('>=<'),
      loupeAria: loupe.includes('aria-label="1/3 × 2 = 2/3 : on multiplie seulement le numérateur par 2'),
      /* R3 : 0,75 n'est nulle part avant le toucher, et la réponse le contient bien */
      cache: !dec.includes('0,75') && !dec.includes('75/100') && !dec.includes('<span class="fn">75</span>'),
      revele: (texteMath(reponse) + eqHTML(COURS.decimales.predire.eq)).includes('0,75'),
      bouton: dec.includes('cpredirebtn'),
      /* 100 % : la somme 2/3 + 1/3 remplit tout le rayon, et son dessin le dit */
      centAlt: cent.includes('exactement la longueur du rayon entier'),
      calc: [CALC["Écritures décimales"], CALC["Les pourcentages"], CALC["La loupe"], CALC["L'addition du marché"]],
      jeton: eqHTML(CALC["Les pourcentages"][0]).includes('<span class="op">50\u202f%</span>'),
      dixiemes: fcol([1, 10]) !== fcol([1, 1]) && fcol([1, 10]) === '#b6ef5a',
      cours: ['La loupe', 'Écritures décimales', "L'addition du marché"].map(n => LV.find(l => l.name === n).cours)
    };
  })()`, context);
  assert.equal(r.loupeX2, 1, "loupe : une seule flèche ×2, en haut");
  assert.equal(r.loupePlat, true, "loupe : en bas, un trait plat « ne change pas »");
  assert.equal(r.loupeSansEgal, true, "loupe : 1/3 et 2/3 ne sont pas égales, pas de « = » entre elles");
  assert.equal(r.loupeAria, true, "loupe : le schéma se lit au lecteur d'écran");
  assert.equal(r.cache, true, "R3 : 0,75 absent du panneau avant le toucher");
  assert.equal(r.revele, true, "R3 : la réponse révélée contient 0,75");
  assert.equal(r.bouton, true);
  assert.equal(r.centAlt, true);
  assert.deepEqual(JSON.parse(JSON.stringify(r.calc)), [
    ["1/2 = 5/10 = 0,5", "1/4 = 25/100 = 0,25"],
    ["1/2 = 50/100 = 50\u202f%", "1/4 = 25/100 = 25\u202f%"],
    ["1/3 × 2 = 2/3"],
    ["1/3 × 2 = 2/3", "2/3 + 1/3 = 3/3 = 1"]]);
  assert.equal(r.jeton, true, "« 50 % » reste un seul jeton (espace fine insécable)");
  assert.equal(r.dixiemes, true, "les dixièmes ont leur couleur, vert citron");
  assert.deepEqual([...r.cours], ["loupe", "decimales", "cent-pour-cent"], "champ cours : ils expliquent, ils ne jalonnent pas");
});

test("essai « recherche » en forêt : le leurre ÷3 est dans la boîte, hors de la solution, jamais en dernier", () => {
  const context = createGameContext();
  const r = vm.runInContext(`(() => ["Les huitièmes"].map(n => {
    const l = LV.find(x => x.name === n);
    const leurres = l.tools.map((t, i) => t.t === 's3' ? i : -1).filter(i => i >= 0);
    return { n, leurres, dernier: l.tools.length - 1, utilises: l.sol.map(s => s[0]), dec: !!l.dec };
  }))()`, context);
  for (const x of r) {
    /* un seul ÷3, et c'est le leurre : la solution de référence n'en a pas besoin */
    assert.equal(x.leurres.length, 1, `${x.n} : un prisme ÷3 leurre`);
    assert.ok(!x.utilises.includes(x.leurres[0]), `${x.n} : la solution n'utilise pas le leurre`);
    /* en dernier, il se reconnaîtrait à sa place (contre-avis Codex, 18/12) */
    assert.notEqual(x.leurres[0], x.dernier, `${x.n} : le leurre n'est pas la dernière pièce de la boîte`);
    assert.equal(x.dec, false, `${x.n} : un niveau qui apprend une notion reste sans leurre`);
  }
});


/* Gwenael, 23/12/2026 : « Tu traverses les rochers, toi ? » — une passe ne se traverse
   que dans le sens de son dessin. */
test("une passe ne se traverse que dans son sens, jamais par ses roches", () => {
  const context = createGameContext();
  vm.runInContext(js.render.match(/const CS\s*=[^;]*;/)?.[0] ?? "", context);
  vm.runInContext(js.render.slice(js.render.indexOf("function gateSVG(")).match(/^[\s\S]*?\n}\n/)[0], context);
  const r = vm.runInContext(`(() => {
    const joue = (dir, sens, val) => {
      const g = { x: 2, y: 2, max: [1, 2] }; if (sens) g.sens = sens;
      const L = { w: 'test', name: 't-passe', sub: '', cols: 5, rows: 5,
        suns: [{ x: [2, 0, 2, 4][dir], y: [4, 2, 0, 2][dir], dir, val }],
        targets: [{ x: [2, 4, 2, 0][dir], y: [0, 2, 4, 2][dir], need: val }],
        rocks: [], fruits: [], gates: [g], tools: [], sol: [] };
      LV.push(L); cur = LV.length - 1; state.placed = {};
      const s = simulate(); LV.pop();
      return [s.win, s.segs[0].x2, s.segs[0].y2].join(' ');
    };
    return {
      couchee: [0, 1, 2, 3].map(d => joue(d, null, [1, 2])),
      debout: [0, 1, 2, 3].map(d => joue(d, 'v', [1, 2])),
      tropGros: [joue(1, null, [1, 1]), joue(2, 'v', [1, 1])],
      dessins: [gateSVG({ x: 0, y: 0, max: [1, 4] }), gateSVG({ x: 0, y: 0, max: [1, 4], sens: 'v' })]
    };
  })()`, context);
  assert.deepEqual([...r.couchee], ["false 2 2.5", "true 4 2", "false 2 1.5", "true 0 2"]);
  assert.deepEqual([...r.debout], ["true 2 0", "false 1.5 2", "true 2 4", "false 2.5 2"]);
  assert.deepEqual([...r.tropGros], ["false 1.5 2", "false 2 1.5"], "le sens ne dispense pas de la taille");
  /* depuis le 25/12/2026 une passe est une mâchoire dessinée en haut (y de 1 à h), puis tournée : h < 50
     laisse l'ouverture au milieu, et les rotations disent de quels côtés sont les roches */
  const [couchee, debout] = [...r.dessins];
  const hauteurs = (svg) => [...svg.matchAll(/<path d="M3 1 H97 L94 [\d.]+ L84 ([\d.]+) H16/g)].map((m) => Number(m[1]));
  for (const svg of [couchee, debout]) { assert.equal(hauteurs(svg).length, 2); assert.ok(hauteurs(svg).every((h) => h >= 12 && h < 50)); }
  assert.match(couchee, /^<g transform="translate\(0,0\)"><path d="M3 1 H97/, "couchée : une roche en haut");
  assert.match(couchee, /translate\(100,100\) rotate\(180\)/, "et une en bas");
  assert.match(debout, /translate\(0,100\) rotate\(-90\)/, "debout : une roche à gauche");
  assert.match(debout, /translate\(100,0\) rotate\(90\)/, "et une à droite");
});

test("aucune solution du jeu ne traverse une passe par ses roches", () => {
  const context = createGameContext();
  const fautes = vm.runInContext(`(() => { const out = [];
    LV.forEach((L, i) => { if (!L.gates) return;
      ['sol', 'solMin', 'solB'].forEach(k => { if (!L[k]) return;
        cur = i; state.placed = {}; L[k].forEach(([t, x, y]) => { state.placed[x + ',' + y] = { def: L.tools[t], ti: t }; });
        if (!simulate().win) out.push(L.name + ' ' + k); }); });
    return out; })()`, context);
  assert.deepEqual([...fautes], []);
});

test("l'étiquette « Défi » du lagon et de la canne n'est qu'une étiquette (23/12/2026)", () => {
  const ui = fs.readFileSync(new URL("../outils/club_maths/soley/js/ui.js", import.meta.url), "utf8");
  const marques = JSON.parse("[" + /MARQUES_DEFI=new Set\(\[([\s\S]*?)\]\)/.exec(ui)[1] + "]");
  const context = createGameContext();
  const niveaux = vm.runInContext("LV.map(l => ({ cle: l.w + ':' + l.name, defi: !!l.defi }))", context);
  assert.equal(marques.length, 5);
  for (const m of marques) {
    const n = niveaux.find(({ cle }) => cle === m);
    assert.ok(n, m + " existe");
    assert.equal(n.defi, false, m + " compte toujours dans le seuil de son monde");
  }
});
