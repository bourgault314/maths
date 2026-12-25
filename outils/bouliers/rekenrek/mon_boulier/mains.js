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
  const LEVES = [
    '<rect x="-8" y="-46" width="16" height="56" rx="8" transform="translate(33 100) rotate(-52)"/>',
    '<rect x="25" y="17" width="14.500" height="64" rx="7.200" transform="rotate(-7 32 80)"/>',
    '<rect x="41" y="9" width="14.500" height="72" rx="7.200" transform="rotate(-1 48 80)"/>',
    '<rect x="57" y="15" width="14.500" height="66" rx="7.200" transform="rotate(5 64 80)"/>',
    '<rect x="72" y="29" width="13" height="54" rx="6.500" transform="rotate(13 78 82)"/>',
  ];
  // Un doigt plié revient sur la paume : on en voit le bout.
  const PLIES = [
    '<rect x="26" y="95" width="36" height="14.500" rx="7.200" transform="rotate(-14 30 102)"/>',
    ...[25, 40.5, 56, 71].map((x, i) => `<rect x="${x}" y="${i === 3 ? 66 : 63}" width="14.500" height="${i === 3 ? 21 : 25}" rx="7.200"/>`),
  ];
  const PAUME = '<path d="M25 78c0-9 6-13 14-13h34c8 0 13 5 13 13v27c0 13-8 21-20 21H46c-13 0-21-9-21-22z"/>';
  function main({ doigts, miroir }) {
    const formes = PAUME + doigts.map((d) => LEVES[d]).join("");
    // Le même contour pour la paume et les doigts levés, puis les doigts pliés par-dessus.
    return `<svg viewBox="-10 0 110 132" aria-hidden="true"${miroir ? ' style="transform:scaleX(-1)"' : ""}><g fill="${TRAIT}" stroke="${TRAIT}" stroke-width="6" stroke-linejoin="round">${formes}</g><g fill="#d79a6b">${formes}</g><g fill="#e3ae83" stroke="${TRAIT}" stroke-width="2.6">${[1, 2, 3, 4, 0].filter((d) => !doigts.includes(d)).map((d) => PLIES[d]).join("")}</g></svg>`;
  }

  global.MonBoulierMains = { de, main };
})(globalThis);
