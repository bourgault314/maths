// Icônes des sept titres : un dessin par jour, le même pour toute la classe, tiré au hasard à partir de la date.
// ICONES_TITRES(date) rend { nombres, litteral, fonctions, grandeurs, geometrie, donnees, programmes }.
// Dans une même semaine (lundi à dimanche), un titre n'a jamais deux fois le même dessin.
// Nombres, géométrie, programmes et barres : code de mathsgo.re/auto (scripts/00-setup-icons.js).
// Lettres : celles du Splat de mathsgo.re, une par jour de la semaine.
(function (root) {
  'use strict';
  let numero = 0;
  const GRAINES = { numbers: 0x243F6A88, geometry: 0x85A308D3, data: 0x13198A2E, algorithm: 0x03707344, litteral: 0x299F31D0, fonctions: 0x082EFA98, grandeurs: 0x452821E6 };
  function seededRandom(seed){
    let state = seed;
    return () => {
      state += 0x6D2B79F5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(values, random){
    const result = values.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }

  const LETTRES = ['𝑥', '𝑎', '𝑏', '𝑛', '𝑦', '𝑡', '𝑘'];
  const SPLAT = 'M21.45 12c.529.493 1.283 1.157 1.472 1.73.189.573-.034 1.225-.337 1.709-.303.485-.991.847-1.481 1.2-.49.352-.965.666-1.459.916-.494.25-.993.462-1.506.584-.513.122-1.142.006-1.572.147-.43.141-.732.251-1.007.701-.274.451-.335 1.345-.64 2-.305.656-.703 1.578-1.19 1.935-.487.357-1.175.346-1.73.208-.555-.138-1.112-.681-1.598-1.038-.487-.357-.932-.712-1.322-1.105-.391-.392-.747-.801-1.022-1.251-.274-.45-.358-1.085-.625-1.45-.267-.365-.465-.619-.978-.741-.513-.122-1.382.097-2.1.01-.718-.088-1.718-.182-2.208-.535-.49-.352-.692-1.01-.732-1.581-.04-.57.304-1.267.493-1.841.189-.573.389-1.105.642-1.598.253-.493.531-.958.875-1.358.343-.4.921-.676 1.185-1.043.265-.367.445-.634.403-1.159-.043-.526-.52-1.285-.658-1.995-.139-.709-.358-1.689-.174-2.264.184-.575.747-.971 1.277-1.185.53-.215 1.3-.103 1.903-.1.604.003 1.172.028 1.719.117.547.088 1.075.209 1.562.412.487.203.927.667 1.358.805.431.138.74.227 1.227.024.486-.202 1.061-.89 1.693-1.241.632-.352 1.497-.863 2.1-.866.604-.003 1.155.411 1.522.849.368.438.499 1.204.683 1.779.184.575.335 1.123.42 1.67.085.548.133 1.088.091 1.613-.043.526-.348 1.088-.346 1.541.001.452.012.774.356 1.174.343.4 1.175.734 1.704 1.227Z';
  const cadre = (fond, dedans) => `<svg viewBox="0 0 36 36" focusable="false"><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="${fond}" stroke="#173a5e" stroke-width="1.3"/>${dedans}</svg>`;

  function dessins(graine, jour) {
    const alea = theme => seededRandom((graine ^ GRAINES[theme]) >>> 0);
    const parmi = (l, r) => l[Math.floor(r() * l.length)];

  function numbersIcon(){
    const random = alea('numbers');
    const slots = [9.5, 15, 20.5, 26];
    const rows = [
      { y: 11.5, colors: ['#08aaa5', '#08aaa5', '#0b67b2'] },
      { y: 18, colors: ['#f58220', '#f58220', '#f58220'] },
      { y: 24.5, colors: ['#0b67b2', '#08aaa5', '#08aaa5'] }
    ];
    // Trois trous différents évitent que les trois lignes aient le même poids.
    const emptySlots = shuffled([0, 1, 2, 3], random).slice(0, rows.length);
    const beads = rows.flatMap((row, rowIndex) => {
      const occupied = slots.filter((unused, slotIndex) => slotIndex !== emptySlots[rowIndex]);
      return occupied.map((x, beadIndex) =>
        `<circle cx="${x}" cy="${row.y}" r="2.55" fill="${row.colors[beadIndex]}"/>`
      );
    }).join('');
    return `<svg viewBox="0 0 36 36" focusable="false"><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="#fffaf3" stroke="#173a5e" stroke-width="1.3"/><g fill="none" stroke="#aebfd1" stroke-width="1.2" stroke-linecap="round"><path d="M7.5 11.5h21M7.5 18h21M7.5 24.5h21"/></g><g stroke="#fffdf8" stroke-width=".72">${beads}</g></svg>`;
  }

  function monotoneRoutes(right, up, prefix = '', routes = []){
    if (right === 0 && up === 0) {
      routes.push(prefix);
      return routes;
    }
    if (right > 0) monotoneRoutes(right - 1, up, `${prefix}R`, routes);
    if (up > 0) monotoneRoutes(right, up - 1, `${prefix}U`, routes);
    return routes;
  }

  function algorithmIcon(){
    const random = alea('algorithm');
    const routes = monotoneRoutes(3, 3);
    const route = routes[Math.floor(random() * routes.length)];
    const path = `M9 27${[...route].map(move => move === 'R' ? 'h6' : 'v-6').join('')}`;
    return `<svg viewBox="0 0 36 36" focusable="false"><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="#f5f4ff" stroke="#4f5fb3" stroke-width="1.3"/><g fill="none" stroke="#c7ccee" stroke-width=".72"><path d="M12 4v28M18 4v28M24 4v28M4 12h28M4 18h28M4 24h28"/></g><circle cx="8.8" cy="27" r="2.4" fill="#08aaa5" stroke="#087f78" stroke-width=".8"/><path d="${path}" fill="none" stroke="#6553b8" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 9V4.8" fill="none" stroke="#b95016" stroke-width="1.35" stroke-linecap="round"/><path d="M27 4.8h5.6L27 8.4Z" fill="#f58220" stroke="#b95016" stroke-width=".7" stroke-linejoin="round"/></svg>`;
  }

  function geometryIcon(){
    const random = alea('geometry');
    const size = 4; numero += 1; const clip = `truchet-${numero}`;
    const cell = 7;
    const origin = 4;
    const radius = cell / 2;
    const orientations = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => (random() < 0.5 ? 'a' : 'b'))
    );

    const pairFor = (orientation, edge) => {
      const pairs = orientation === 'a'
        ? { T: 'L', L: 'T', R: 'B', B: 'R' }
        : { T: 'R', R: 'T', L: 'B', B: 'L' };
      return pairs[edge];
    };

    const pathFor = (row, column, orientation, edge) => {
      const x = origin + column * cell;
      const y = origin + row * cell;
      return orientation === 'a'
        ? (edge === 'T' || edge === 'L'
          ? `M${x + radius} ${y}A${radius} ${radius} 0 0 1 ${x} ${y + radius}`
          : `M${x + cell} ${y + radius}A${radius} ${radius} 0 0 0 ${x + radius} ${y + cell}`)
        : (edge === 'T' || edge === 'R'
          ? `M${x + radius} ${y}A${radius} ${radius} 0 0 0 ${x + cell} ${y + radius}`
          : `M${x} ${y + radius}A${radius} ${radius} 0 0 1 ${x + radius} ${y + cell}`);
    };

    const basePaths = [];
    orientations.forEach((row, rowIndex) => row.forEach((orientation, columnIndex) => {
      basePaths.push(pathFor(rowIndex, columnIndex, orientation, 'T'));
      basePaths.push(pathFor(rowIndex, columnIndex, orientation, orientation === 'a' ? 'R' : 'L'));
    }));

    const boundaryStarts = [];
    for (let index = 0; index < size; index += 1) {
      boundaryStarts.push(
        { row: 0, column: index, edge: 'T' },
        { row: index, column: size - 1, edge: 'R' },
        { row: size - 1, column: index, edge: 'B' },
        { row: index, column: 0, edge: 'L' }
      );
    }

    const follow = start => {
      const route = [];
      const visited = new Set();
      let current = { ...start };
      while (current.row >= 0 && current.row < size && current.column >= 0 && current.column < size) {
        const orientation = orientations[current.row][current.column];
        const exit = pairFor(orientation, current.edge);
        const arcKey = `${current.row}:${current.column}:${[current.edge, exit].sort().join('')}`;
        if (visited.has(arcKey)) break;
        visited.add(arcKey);
        route.push(pathFor(current.row, current.column, orientation, current.edge));
        if (exit === 'T') current = { row: current.row - 1, column: current.column, edge: 'B' };
        if (exit === 'R') current = { row: current.row, column: current.column + 1, edge: 'L' };
        if (exit === 'B') current = { row: current.row + 1, column: current.column, edge: 'T' };
        if (exit === 'L') current = { row: current.row, column: current.column - 1, edge: 'R' };
      }
      return route;
    };

    const offset = Math.floor(random() * boundaryStarts.length);
    const orderedStarts = boundaryStarts.slice(offset).concat(boundaryStarts.slice(0, offset));
    const routePaths = orderedStarts
      .map(follow)
      .reduce((longest, route) => route.length > longest.length ? route : longest, []);
    const baseMarkup = basePaths.map(d => `<path d="${d}"/>`).join('');
    const routeMarkup = routePaths.map(d => `<path d="${d}"/>`).join('');
    return `<svg viewBox="0 0 36 36" focusable="false"><defs><clipPath id="${clip}"><rect x="4" y="4" width="28" height="28" rx="4"/></clipPath></defs><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="#f4fbfa"/><g clip-path="url(#${clip})"><g fill="none" stroke="#167f7b" stroke-width="1.2" stroke-linecap="round">${baseMarkup}</g><g fill="none" stroke="#f58220" stroke-width="2" stroke-linecap="round">${routeMarkup}</g></g><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="none" stroke="#173a5e" stroke-width="1.3"/></svg>`;
  }


  function dataIcon(){
    const random = alea('data');
    const heights = shuffled([8.5, 11, 14.5, 19], random);
    const colors = shuffled(['#08aaa5', '#0b67b2', '#6553b8', '#f58220'], random);
    const xPositions = [8.5, 13.55, 18.6, 23.65];
    const bars = xPositions.map((x, index) => {
      const height = heights[index];
      return `<rect x="${x}" y="${28 - height}" width="4.25" height="${height}" rx=".8" fill="${colors[index]}"/>`;
    }).join('');
    return `<svg viewBox="0 0 36 36" focusable="false"><rect x="3.5" y="3.5" width="29" height="29" rx="4.5" fill="#fffaf5" stroke="#173a5e" stroke-width="1.3"/><path d="M8 28h20" fill="none" stroke="#9eb0c2" stroke-width="1.1" stroke-linecap="round"/><g stroke="#fffdf8" stroke-width=".55">${bars}</g></svg>`;
  }

  // La lettre change ; la tache est celle du Splat.
  function litteral(){
    const r = alea('litteral'), l = LETTRES[jour], tour = Math.floor(r() * 5) * 72;
    return cadre('#fbf8ff', `<g transform="translate(18 18) rotate(${tour}) scale(1.1) translate(-12 -12.2)"><path d="${SPLAT}" fill="#e2d6f6"/></g><text x="18" y="${'𝑦'.includes(l) ? 21.6 : '𝑏𝑡𝑘'.includes(l) ? 25 : 23.4}" text-anchor="middle" font-family="SplatLettres" font-weight="800" font-size="${'𝑏𝑡𝑘'.includes(l) ? 19 : 22}" fill="#6553b8">${l}</text>`);
  }

  const AXES = '<path d="M8.800 7.300V27.300H28.800" fill="none" stroke="#8fa3b8" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>';
  const rd = (x, y, c = '#08aaa5') => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.050" fill="${c}"/>`;
  const trait = d => `<path d="${d}" fill="none" stroke="#f58220" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Une fonction par jour : proportionnalité, affine, carré, inverse, température, tarif par paliers, ballon.
  function fonctions(){
    const r = alea('fonctions'), F = [
      () => { const p = parmi([.65, .82, 1], r); return trait(`M8.800 27.300L26.800 ${27.3 - 18 * p}`) + [5, 10.5, 16].map(x => rd(8.8 + x, 27.3 - p * x)).join(''); },
      () => { const b = parmi([5, 7, 9], r), p = parmi([.45, .6], r); return trait(`M8.800 ${27.3 - b}L27 ${27.3 - b - 18.2 * p}`) + rd(8.8, 27.3 - b) + rd(18, 27.3 - b - 9.2 * p); },
      () => trait('M10.800 9C14 30.500 24 30.500 27.200 9') + rd(19, 25.1),
      () => trait('M11.500 8.500C12.300 19.500 16 23.300 28 24.200') + rd(14.6, 19.3),
      () => trait('M8.800 21C12 21 12.500 11 16 11C19.500 11 19.500 22 23 22C25.500 22 26 17 27.500 14.500') + rd(16, 11) + rd(23, 22),
      () => trait('M9.500 23H14.500M14.500 18H19.500M19.500 13H24.500M24.500 8.500H28') + rd(14.5, 23) + rd(19.5, 18) + rd(24.5, 13),
      () => trait('M8.800 27.300C13 3.500 23.500 3.500 27.500 27.300') + rd(18.1, 9.45)];
    return cadre('#fffaf3', AXES + F[jour]());
  }
  // Volume, durée, longueur, aire.
  const eau = r => { const y = parmi([11.5, 14.5, 17.5, 20.5, 23.5], r); return `<path d="M11.200 ${y}H24.800V25.500A2.500 2.500 0 0 1 22.300 28H13.700A2.500 2.500 0 0 1 11.200 25.500Z" fill="#5cc9c4"/><path d="M11.200 ${y}H24.800" stroke="#08827e" stroke-width="1.300"/><path d="M24 11.500H19.800M24 14.500H21.500M24 17.500H19.800M24 20.500H21.500M24 23.500H19.800" stroke="#e06c0a" stroke-width="1.300" stroke-linecap="round"/><path d="M9.300 7.800H26.700M11.200 7.800V25.500A2.500 2.500 0 0 0 13.700 28H22.300A2.500 2.500 0 0 0 24.800 25.500V7.800" fill="none" stroke="#0b67b2" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const heure = r => { const H = 1 + Math.floor(r() * 12), M = parmi([0, 10, 15, 20, 30, 40, 45, 50], r), a = (d, l) => { const t = d * Math.PI / 180; return `${(18 + l * Math.sin(t)).toFixed(2)} ${(18 - l * Math.cos(t)).toFixed(2)}`; }; return `<circle cx="18" cy="18" r="11" fill="#fff" stroke="#0b67b2" stroke-width="1.900"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${a(30 * i, i % 3 ? 8.8 : 7.8)}L${a(30 * i, 9.5)}" stroke="#8fa3b8" stroke-width="1.100" stroke-linecap="round"/>`).join('')}<path d="M18 18L${a(30 * H + M / 2, 4.6)}" stroke="#173a5e" stroke-width="2.200" stroke-linecap="round"/><path d="M18 18L${a(6 * M, 7.4)}" stroke="#f58220" stroke-width="1.700" stroke-linecap="round"/><circle cx="18" cy="18" r="1.400" fill="#173a5e"/>`; };
  const regle = r => { const n = parmi([3, 4, 5, 6], r), x = 7.5 + 3 * n; return `<path d="M7.500 12H${x}" stroke="#08aaa5" stroke-width="3.200"/><rect x="5.900" y="16.500" width="24.200" height="10" rx="1.500" fill="#ffe3c4" stroke="#e06c0a" stroke-width="1.500"/><path d="${Array.from({ length: 8 }, (_, i) => `M${7.5 + 3 * i} 17V${i % 2 ? 20 : 22}`).join('')}" stroke="#173a5e" stroke-width="1.200" stroke-linecap="round"/>`; };
  const aire = r => { const L = parmi([3, 4], r), l = parmi([2, 3], r), c = 4.6, x0 = 18 - c * 2.5, y0 = 18 - c * 2.5, i = Math.floor(r() * (6 - L)), k = Math.floor(r() * (6 - l)); return `<rect x="${x0 + i * c}" y="${y0 + k * c}" width="${L * c}" height="${l * c}" fill="#5cc9c4"/><path d="${Array.from({ length: 6 }, (_, z) => `M${(x0 + z * c).toFixed(1)} ${y0}v${5 * c}M${x0} ${(y0 + z * c).toFixed(1)}h${5 * c}`).join('')}" stroke="#a9bccd" stroke-width=".900"/><rect x="${x0 + i * c}" y="${y0 + k * c}" width="${L * c}" height="${l * c}" fill="none" stroke="#08827e" stroke-width="2" stroke-linejoin="round"/>`; };
  function grandeurs(){ return cadre('#f4fbfa', [eau, heure, regle, aire, eau, heure, aire][jour](alea('grandeurs'))); }
  // Un diagramme, une expérience de hasard : un seul grand dessin par jour.
  const FACES = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const de = (cx, cy, c, n, t = 0) => `<g transform="rotate(${t} ${cx} ${cy})"><rect x="${cx - c / 2}" y="${cy - c / 2}" width="${c}" height="${c}" rx="${c * .22}" fill="#fff" stroke="#be3e68" stroke-width="1.700"/>${FACES[n].map(([a, b]) => `<circle cx="${cx + a * c * .26}" cy="${cy + b * c * .26}" r="${c * .092}" fill="#be3e68"/>`).join('')}</g>`;
  const part = (a, b, c, R = 11) => { const p = t => `${(18 + R * Math.sin(t * Math.PI / 180)).toFixed(2)} ${(18 - R * Math.cos(t * Math.PI / 180)).toFixed(2)}`; return `<path d="M18 18L${p(a)}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}Z" fill="${c}" stroke="#fffdf8" stroke-width="1" stroke-linejoin="round"/>`; };
  function donnees(){
    const r = alea('data'), C = shuffled(['#08aaa5', '#0b67b2', '#6553b8', '#f58220'], r), n = () => 1 + Math.floor(r() * 6);
    const D = [
      () => dataIcon(),
      () => cadre('#fffaf5', de(18, 18, 18, n(), parmi([-12, -8, 8, 12], r))),
      () => { const a = parmi([90, 120, 150, 180], r), b = a + parmi([60, 90, 120], r); return cadre('#fffaf5', part(0, a, C[0]) + part(a, b, C[1]) + part(b, 360, C[2])); },
      () => { const t = r() * 360; return cadre('#fffaf5', [0, 1, 2, 3, 4, 5].map(i => part(60 * i, 60 * i + 60, [C[0], C[1], C[2]][i % 3])).join('') + `<g transform="rotate(${t.toFixed(0)} 18 18)"><path d="M18 10.200L20.300 18H15.700Z" fill="#173a5e" stroke="#fff" stroke-width=".900" stroke-linejoin="round"/></g><circle cx="18" cy="18" r="2.700" fill="#173a5e" stroke="#fff" stroke-width=".900"/>`); },
      () => { const h = shuffled([1, 2, 3, 4], r); return cadre('#fffaf5', `<path d="M7.500 28H28.500" stroke="#9eb0c2" stroke-width="1.300" stroke-linecap="round"/>` + h.map((k, i) => Array.from({ length: k }, (_, j) => `<circle cx="${10 + 5.33 * i}" cy="${24.9 - 4.9 * j}" r="2.050" fill="${C[i]}"/>`).join('')).join('')); },
      () => cadre('#fffaf5', de(13.2, 13.6, 11.500, n(), -10) + de(23, 22.6, 11.500, n(), 9)),
      () => { const h = shuffled([8, 12, 16, 20], r); return cadre('#fffaf5', `<path d="M8 7.500V28.500" stroke="#9eb0c2" stroke-width="1.300" stroke-linecap="round"/>` + h.map((k, i) => `<rect x="8.600" y="${8.2 + 5.1 * i}" width="${k}" height="4.200" rx=".8" fill="${C[i]}"/>`).join('')); }];
    return D[jour]();
  }
    return { nombres: numbersIcon, litteral, fonctions, grandeurs, geometrie: geometryIcon, donnees, programmes: algorithmIcon };
  }
  const melange = n => { let x = Math.imul(n ^ (n >>> 16), 0x45d9f3b); x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return (x ^ (x >>> 16)) >>> 0; };
  root.ICONES_TITRES = function (date) {
    const d = date || new Date(), J = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000), jour = (d.getDay() + 6) % 7, res = {};
    Object.keys(dessins(0, 0)).forEach(k => {
      const vus = new Set(); let s = '';
      for (let i = 0; i <= jour; i += 1) { for (let e = 0; e < 40; e += 1) { s = dessins(melange((J - jour + i) * 64 + e), i)[k](); if (!vus.has(s.replace(/truchet-\d+/g, ''))) break; } vus.add(s.replace(/truchet-\d+/g, '')); }
      res[k] = s;
    });
    return res;
  };
})(typeof window === 'object' ? window : globalThis);
