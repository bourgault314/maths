// Chargé en dernier. L'exemple d'une aide ne donne jamais la réponse de la question : si, par hasard, il tombe dessus,
// cette aide laisse sa place aux autres pour cette question-là. (Les aides les plus souvent touchées ont un deuxième exemple, écrit dans leur scène.)
(function (root) {
  "use strict";
  const A = root.AUTO, nom = a => A.nu(a.nom).replace(/\s+/g, " "), rep = q => (q.cases || []).map(c => String(c).replace(".", ",").replace("−", "-")).join("/");
  // ÉTOILE/cas : { nom de l'aide : les réponses que montre son exemple }
  const L = {
    "GRA16d/0": { "Le compteur tourne": ["12"] }, "PRB03a/0": { "Cent tickets en lots": ["5", "1/20"], "Une part de la bande": ["20", "1/5"] }, "FON02b/0": { "Empiler des couches": ["20"], "Le tour en deux moitiés": ["20"] },
    "FRA03a/0": { "Partager la partie bleue": ["6", "6/20"] }, "GEO11a/2": { "Un centimètre de moins ou de plus": ["4"] }, "FRA01c/0": { "Faire des euros": ["3,5", "1,75"] }, "FRA01c/1": { "Couper chaque disque": ["5", "10"] },
    "GEO13d/0": { "Relever l’échelle": ["2", "1,6"] }, "GRA12c/0": { "Glisser le coin": ["5"] }, "STA08b/0": { "Atteindre le quart": ["12"], "Atteindre les trois quarts": ["30"] }, "STA01e/0": { "Monter, puis aller à gauche": ["25"] },
    "ESP04c/0": { "Étage par étage, vu de dessus": ["6"] }, "FON01c/1": { "Mesurer l’écart": ["2"] }, "GRA17b/0": { "Recouvrir le grand": ["3"], "Ranger les cubes": ["3"] }, "GEO13b/0": { "Retirer des carreaux": ["4", "16"] },
    "ESP07c/0": { "Retirer un carré": ["3"] }, "TRA05e/0": { "Le calque piqué": ["90"] }, "PRO03c/1": { "Des paquets de pièces": ["7"] }, "GRA11a/1": { "Des mètres carrés coupés en dix": ["3,2"] },
    "GRA17a/1": { "Des copies": ["20", "40"], "Couper dans les trois sens": ["5"] }, "STA03a/2": { "Un pour cent, une petite case": ["22", "28", "15"] }, "STA06a/1": { "Plier la bande": ["11"] }, "PRB02a/0": { "Ranger dans une bande": ["2/5"] }, "PRB02a/3": { "Ranger dans une bande": ["2/5"] }, "STA09a/0": { "Égaliser deux piles": ["5,5"], "Aller chercher les nombres": ["36"], "De A1 à B1": ["8"] }, "PRB07c/0": { "La roue du programme": ["2/5"] }, "ALG04b/1": { "Un seul score": ["22"] }, "STA08c/0": { "Rassembler les élèves": ["9"] },
    "GEO06b/0": { "L’angle plat coupé en deux": ["60"] }, "GEO06c/0": { "Plier, puis compléter": ["50"] }, "GRA13b/0": { "Un demi-tour": ["14"] }, "STA10b/0": { "Enrouler la barre": ["150"] }, "ALG02a/0": { "Un jeton par « Oui »": ["12"] }, "ALG01a/0": { "L’ancienne valeur, puis la nouvelle": ["15"] },
    "GRA09a/1": { "Trois diamètres et un petit bout": ["30"] }, "STA04b/1": { "Égaliser les barres": ["36"] }, "PRB02a/2": { "Couper en secteurs égaux": ["2/4", "1/2"] }, "GRA16a/0": { "Heure par heure": ["15", "45"] }, "FON09a/0": { "Le carré qui grandit": ["9"] },
    "FON04a/0": { "La machine et le point": ["5"] }, "FON04a/1": { "Un autre tableau": ["7"], "La machine et le point": ["5"] }, "FON05a/0": { "La machine et le point": ["5"] }, "FON09c/1": { "Un autre point": ["4"] }, "STA03c/0": { "Couper en 10": ["60"] }
  };
  const FIN = " (C’était l’exemple.)";
  Object.keys(L).forEach(cle => { const [id, k] = cle.split("/"), s = A.parId(id) && A.parId(id).sortes[+k]; if (!s) throw new Error("exemple sans type : " + cle);
    const avant = s.tirer; s.tirer = function (r) { const q = avant.call(this, r), t = rep(q), l = q.aides.filter(a => !(L[cle][nom(a)] || []).includes(t)); if (l.length > 1) q.aides = l; else if (l.length < q.aides.length) q.aides = q.aides.map(a => l.includes(a) ? a : a.dire ? { ...a, dire: p => a.dire(p) + (p > .97 ? FIN : "") } : { ...a, t: (a.t || "") + FIN }); return q; }; });
})(typeof globalThis !== "undefined" ? globalThis : this);
