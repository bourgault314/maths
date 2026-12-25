/*
 * Mon boulier — les images de « Doigts et dés » : les points d'un dé, et des doigts levés.
 * Ce qui est montré (quels doigts, quels dés, tournés ou non) est tiré dans core.js. Testé par tests/mon-boulier.test.mjs.
 */
(function (global) {
  "use strict";

  const POINTS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const TRAIT = "#16304f";

  // Un dé vu de face ; tourné d'un quart, le deux, le trois et le six changent d'allure.
  const de = ({ points, tourne }) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="${TRAIT}" stroke-width="5"/><g fill="${TRAIT}"${tourne ? ' transform="rotate(90 50 50)"' : ""}>${POINTS[points].map((p) => `<circle cx="${25 + 25 * (p % 3)}" cy="${25 + 25 * Math.floor(p / 3)}" r="9.5"/>`).join("")}</g></svg>`;

  // Une main, paume vers nous. Doigts : 0 le pouce, puis l'index, le majeur, l'annulaire et l'auriculaire (4).
  // Un doigt est une suite de ronds [x, y, rayon] reliés entre eux : il s'affine vers le bout et se plie sans angle.
  const LEVES = [
    [[45, 116, 15], [23, 95, 9.6], [9, 76, 7.4]],
    [[38, 76, 8.6], [33, 48, 8], [29, 25, 6.8]],
    [[54, 72, 8.8], [53, 41, 8.2], [52, 15, 7]],
    [[70, 74, 8.6], [73, 46, 8], [76, 22, 6.8]],
    [[85, 82, 8], [92, 60, 7], [97, 42, 6]],
  ];
  // Un doigt plié revient sur la paume : on voit son dos, et l'ongle au bout. Le pouce se replie par-dessus les autres.
  const PLIES = [
    [[34, 111, 10.5], [50, 103, 8.8], [65, 99, 7.8]],
    [[38, 72, 8.6], [39.5, 93, 7.6]],
    [[54, 68, 8.8], [54, 93, 7.8]],
    [[70, 70, 8.6], [69, 93, 7.6]],
    [[85, 78, 8], [83, 95, 6.9]],
  ];
  const rond = (n) => Number(n.toFixed(2));
  // Le contour commun à deux ronds de tailles différentes.
  function segment([x1, y1, r1], [x2, y2, r2]) {
    const axe = Math.atan2(y2 - y1, x2 - x1);
    const ecart = Math.acos((r1 - r2) / Math.hypot(x2 - x1, y2 - y1));
    const point = (x, y, r, a) => `${rond(x + r * Math.cos(a))} ${rond(y + r * Math.sin(a))}`;
    return `M${point(x1, y1, r1, axe + ecart)}A${r1} ${r1} 0 1 1 ${point(x1, y1, r1, axe - ecart)}L${point(x2, y2, r2, axe - ecart)}A${r2} ${r2} 0 0 1 ${point(x2, y2, r2, axe + ecart)}Z`;
  }
  const doigt = (ronds) => ronds.slice(1).map((r, i) => `<path d="${segment(ronds[i], r)}"/>`).join("");
  const PAUME = '<path d="M30 76C28 98 33 116 41 130L42 150H80L82 130C91 117 95 100 93 82L70 68H45Z"/>';
  const MANCHE = `<rect x="33" y="140" width="56" height="19" rx="7" fill="#1f8fc4" stroke="${TRAIT}" stroke-width="3.4"/>`;
  function ongle(ronds) {
    const [[x1, y1], [x2, y2, r]] = ronds.slice(-2);
    const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return `<rect x="-3.6" y="${rond(-r * 0.62)}" width="${rond(r + 1.4)}" height="${rond(r * 1.24)}" rx="3.2" fill="#fbe3cf" stroke="none" transform="translate(${x2} ${y2}) rotate(${rond(angle)})"/>`;
  }
  function main({ doigts, miroir }) {
    const plies = [1, 2, 3, 4, 0].filter((d) => !doigts.includes(d));
    const formes = PAUME + doigts.map((d) => doigt(LEVES[d])).join("");
    // Les plis : au milieu des doigts levés, et dans la paume quand elle est ouverte.
    const plis = doigts.filter((d) => d > 0).map((d) => { const [, [x, y, r]] = LEVES[d]; return `<path d="M${rond(x - r * 0.5)} ${y}q${rond(r * 0.5)} 1.8 ${r} 0"/>`; }).join("")
      + (plies.length ? "" : '<path d="M48 124C58 114 58 103 46 96M50 92C62 98 76 97 87 90"/>');
    // Le même contour pour la paume et les doigts levés, puis chaque doigt plié par-dessus.
    return `<svg viewBox="-4 2 114 160" aria-hidden="true"${miroir ? ' style="transform:scaleX(-1)"' : ""}><g fill="${TRAIT}" stroke="${TRAIT}" stroke-width="6.8" stroke-linejoin="round">${formes}</g><g fill="#dda274">${formes}</g><g fill="none" stroke="#b97a4d" stroke-width="2" stroke-linecap="round">${plis}</g>${plies.map((d) => `<g fill="${TRAIT}" stroke="${TRAIT}" stroke-width="5">${doigt(PLIES[d])}</g><g data-plie="${d}" fill="#e7b48a">${doigt(PLIES[d])}${ongle(PLIES[d])}</g>`).join("")}${MANCHE}</svg>`;
  }

  global.MonBoulierMains = { de, main };
})(globalThis);
