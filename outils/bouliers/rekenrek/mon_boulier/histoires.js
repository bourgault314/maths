/*
 * Mon boulier — les petits problèmes, en français et en anglais. Pour chaque sorte, d'abord les histoires
 * qui vont avec tous les nombres, puis celles qui s'arrêtent à 20 (combien de chaque : HISTOIRES dans core.js).
 * Dans « deplus » et « piste », une histoire sur deux va dans l'autre sens. Chaque phrase est aussi lue par la voix :
 * « une bille », jamais « 1 bille ». Testé par tests/mon-boulier.test.mjs.
 */
(function (global) {
  "use strict";

  const bille = (n) => (n === 1 ? "une bille" : `${n} billes`);
  const carte = (n) => (n === 1 ? "une carte" : `${n} cartes`);
  const image = (n) => (n === 1 ? "une image" : `${n} images`);
  const page = (n) => (n === 1 ? "une page" : `${n} pages`);
  const perle = (n, couleur) => (n === 1 ? `une perle ${couleur}` : `${n} perles ${couleur}s`);
  const personne = (n) => (n === 1 ? "une personne" : `${n} personnes`);
  const oiseau = (n) => (n === 1 ? "un oiseau" : `${n} oiseaux`);
  const gateau = (n) => (n === 1 ? "un gâteau" : `${n} gâteaux`);
  const mangue = (n) => (n === 1 ? "une mangue" : `${n} mangues`);
  const banane = (n) => (n === 1 ? "une banane" : `${n} bananes`);
  const une = (n) => (n === 1 ? "une" : n);

  const s = (n, un, plusieurs = `${un}s`) => (n === 1 ? `one ${un}` : `${n} ${plusieurs}`);
  const one = (n) => (n === 1 ? "one" : n);
  const there = (n) => (n === 1 ? "is" : "are");

  const HISTOIRES = {
    fr: {
      ajoute: [
        (a, b) => `Tu as ${bille(a)}. On t’en donne ${une(b)}. Combien en as-tu maintenant ?`,
        (a, b) => `Tu as ${carte(a)}. Tu en gagnes ${une(b)}. Combien en as-tu maintenant ?`,
        (a, b) => `Tu as lu ${page(a)} hier et ${page(b)} aujourd’hui. Combien de pages as-tu lues en tout ?`,
        (a, b) => `Dans un collier, il y a ${perle(a, "rouge")} et ${perle(b, "bleue")}. Combien de perles en tout ?`,
        (a, b) => `Il y a ${oiseau(a)} sur la branche. ${b === 1 ? "Un autre arrive" : `${b} autres arrivent`}. Combien y en a-t-il maintenant ?`,
        (a, b) => `Dans le panier, il y a ${mangue(a)} et ${banane(b)}. Combien de fruits en tout ?`],
      enleve: [
        (t, b) => `Tu as ${bille(t)}. Tu en perds ${une(b)}. Combien t’en reste-t-il ?`,
        (t, b) => `Tu as ${carte(t)}. Tu en donnes ${une(b)}. Combien t’en reste-t-il ?`,
        (t, b) => `Ton livre a ${page(t)}. Tu en as déjà lu ${une(b)}. Combien de pages te reste-t-il à lire ?`,
        (t, b) => `Dans le train, il y a ${personne(t)}. ${b === 1 ? "Une personne descend" : `${b} personnes descendent`}. Combien en reste-t-il ?`,
        (t, b) => `Il y a ${oiseau(t)} sur la branche. ${b === 1 ? "Un oiseau s’envole" : `${b} oiseaux s’envolent`}. Combien en reste-t-il ?`,
        (t, b) => `Il y a ${gateau(t)}. On en mange ${b === 1 ? "un" : b}. Combien en reste-t-il ?`],
      partage: [
        (t) => `Deux enfants se partagent ${bille(t)}. Ils en ont autant l’un que l’autre. Combien chacun en a-t-il ?`,
        (t) => `Deux équipes se partagent ${carte(t)}, autant chacune. Combien de cartes a chaque équipe ?`,
        (t) => `On range ${t} livres sur deux étagères, autant sur chacune. Combien de livres par étagère ?`,
        (t) => `On met ${gateau(t)} dans deux assiettes, autant dans chacune. Combien de gâteaux par assiette ?`,
        (t) => `${t} oiseaux se posent sur deux branches, autant sur chacune. Combien d’oiseaux par branche ?`],
      cherche: [
        (a, n) => `Tu avais ${bille(a)}. On t’en donne encore. Maintenant, tu en as ${n}. Combien t’en a-t-on donné ?`,
        (a, n) => `Tu as ${image(a)}. Tu en veux ${n}. Combien t’en manque-t-il ?`,
        (a, n) => `Ce matin, tu avais ${carte(a)}. Tu en as gagné. Ce soir, tu en as ${n}. Combien en as-tu gagné ?`,
        (a, n) => `Il y avait ${personne(a)} dans le train. Il en monte encore. Il y en a maintenant ${n}. Combien sont montées ?`,
        (a, n) => `Il y avait ${oiseau(a)} sur la branche. Il en arrive encore. Il y en a maintenant ${n}. Combien sont arrivés ?`],
      ecart: [
        (a, n) => `Léo a ${bille(n)}. Mina a ${bille(a)}. Combien de billes Léo a-t-il de plus que Mina ?`,
        (a, n) => `Dans un collier, il y a ${perle(n, "rouge")} et ${perle(a, "bleue")}. Combien de perles rouges de plus que de perles bleues ?`,
        (a, n) => `Il y a ${mangue(n)} et ${banane(a)}. Combien de mangues de plus que de bananes ?`,
        (a, n) => `Il y a ${n} enfants et ${a === 1 ? "une chaise" : `${a} chaises`}. Combien d’enfants n’auront pas de chaise ?`],
      deplus: [
        (a, b) => `Léo a ${bille(a)}. Mina en a ${une(b)} de plus que Léo. Combien de billes a Mina ?`,
        (a, b) => `Léo a ${bille(a)}. Il en a ${une(b)} de moins que Mina. Combien de billes a Mina ?`,
        (a, b) => `Tu as ${image(a)}. Ta sœur en a ${une(b)} de plus que toi. Combien d’images a ta sœur ?`,
        (a, b) => `Tu as lu ${page(a)}. Tu en as lu ${une(b)} de moins que Noé. Combien de pages Noé a-t-il lues ?`],
      piste: [
        (a, b) => `Ton pion est sur la case ${a}. Tu avances de ${b}. Sur quelle case arrives-tu ?`,
        (a, b) => `Ton pion est sur la case ${a}. Tu recules de ${b}. Sur quelle case arrives-tu ?`,
        (a, b) => `Tu es sur la case ${a}. Tu tires la carte ${b} : tu avances de ${b}. Où arrives-tu ?`,
        (a, b) => `Tu es sur la case ${a}. Tu tires la carte ${b} : tu recules de ${b}. Où arrives-tu ?`],
      fois: [
        (a, b) => `Il y a ${a} sacs. Dans chaque sac, il y a ${bille(b)}. Combien de billes en tout ?`,
        (a, b) => `Tu achètes ${a} paquets de ${gateau(b)}. Combien de gâteaux as-tu ?`,
        (a, b) => `On plante ${a} rangées de ${b} fleurs. Combien de fleurs en tout ?`,
        (a, b) => `Il y a ${a} enfants. Chaque enfant a ${image(b)}. Combien d’images en tout ?`],
      etapes: [
        (a, b, c) => `Dans le bus, il y a ${a} personnes. ${b} personnes descendent, puis ${c} personnes montent. Combien y en a-t-il maintenant ?`,
        (a, b, c) => `Tu as ${a} billes. Tu en gagnes ${b}, puis tu en perds ${c}. Combien en as-tu maintenant ?`,
        (a, b, c) => `Il y a ${a} oiseaux sur la branche. ${b} oiseaux s’envolent, puis ${c} oiseaux arrivent. Combien y en a-t-il maintenant ?`,
        (a, b, c) => `Tu as ${a} cartes. Ce matin, tu en gagnes ${b}. Ce soir, tu en donnes ${c}. Combien en as-tu maintenant ?`,
        (a, b, c) => `Sur l’étagère, il y a ${a} livres : ${b} livres rouges, ${c} livres bleus, et les autres sont verts. Combien y a-t-il de livres verts ?`,
        (a, b, c) => `Tu as ${a} perles. Tu en mets ${b} dans un collier et ${c} dans un bracelet. Combien t’en reste-t-il ?`,
        (a, b, c) => `Dans le panier, il y a ${a} fruits : ${b} mangues, ${c} bananes, et les autres sont des letchis. Combien y a-t-il de letchis ?`,
        (a, b, c) => `Ton pion est sur la case ${a}. Tu avances de ${b}, puis tu recules de ${c}. Sur quelle case arrives-tu ?`],
    },
    en: {
      ajoute: [
        (a, b) => `You have ${s(a, "marble")}. You are given ${one(b)} more. How many do you have now?`,
        (a, b) => `You have ${s(a, "card")}. You win ${one(b)} more. How many do you have now?`,
        (a, b) => `You read ${s(a, "page")} yesterday and ${s(b, "page")} today. How many pages did you read in all?`,
        (a, b) => `On a necklace, there ${there(a)} ${s(a, "red bead")} and ${s(b, "blue bead")}. How many beads in all?`,
        (a, b) => `There ${there(a)} ${s(a, "bird")} on the branch. ${b === 1 ? "One more arrives" : `${b} more arrive`}. How many are there now?`,
        (a, b) => `In the basket, there ${there(a)} ${s(a, "mango", "mangoes")} and ${s(b, "banana")}. How many fruits in all?`],
      enleve: [
        (t, b) => `You have ${s(t, "marble")}. You lose ${one(b)}. How many are left?`,
        (t, b) => `You have ${s(t, "card")}. You give away ${one(b)}. How many are left?`,
        (t, b) => `Your book has ${s(t, "page")}. You have already read ${one(b)}. How many pages are left to read?`,
        (t, b) => `There are ${t} people on the train. ${b === 1 ? "One person gets off" : `${b} people get off`}. How many are left?`,
        (t, b) => `There are ${t} birds on the branch. ${b === 1 ? "One bird flies away" : `${b} birds fly away`}. How many are left?`,
        (t, b) => `There are ${t} cakes. We eat ${one(b)}. How many are left?`],
      partage: [
        (t) => `Two children share ${t} marbles equally. How many does each one get?`,
        (t) => `Two teams share ${t} cards equally. How many cards does each team get?`,
        (t) => `We put ${t} books on two shelves, the same number on each. How many books on each shelf?`,
        (t) => `We put ${t} cakes on two plates, the same number on each. How many cakes on each plate?`,
        (t) => `${t} birds land on two branches, the same number on each. How many birds on each branch?`],
      cherche: [
        (a, n) => `You had ${s(a, "marble")}. You are given some more. Now you have ${n}. How many were you given?`,
        (a, n) => `You have ${s(a, "sticker")}. You want ${n}. How many are missing?`,
        (a, n) => `This morning you had ${s(a, "card")}. You won some more. Tonight you have ${n}. How many did you win?`,
        (a, n) => `There ${a === 1 ? "was one person" : `were ${a} people`} on the train. Some more get on. Now there are ${n}. How many people got on?`,
        (a, n) => `There ${a === 1 ? "was one bird" : `were ${a} birds`} on the branch. Some more arrive. Now there are ${n}. How many birds arrived?`],
      ecart: [
        (a, n) => `Leo has ${s(n, "marble")}. Mina has ${s(a, "marble")}. How many more marbles does Leo have than Mina?`,
        (a, n) => `On a necklace, there ${there(n)} ${s(n, "red bead")} and ${s(a, "blue bead")}. How many more red beads than blue beads?`,
        (a, n) => `There ${there(n)} ${s(n, "mango", "mangoes")} and ${s(a, "banana")}. How many more mangoes than bananas?`,
        (a, n) => `There are ${n} children and ${s(a, "chair")}. How many children will have no chair?`],
      deplus: [
        (a, b) => `Leo has ${s(a, "marble")}. Mina has ${one(b)} more than Leo. How many marbles does Mina have?`,
        (a, b) => `Leo has ${s(a, "marble")}. He has ${one(b)} fewer than Mina. How many marbles does Mina have?`,
        (a, b) => `You have ${s(a, "sticker")}. Your sister has ${one(b)} more than you. How many stickers does she have?`,
        (a, b) => `You read ${s(a, "page")}. You read ${one(b)} fewer than Noah. How many pages did Noah read?`],
      piste: [
        (a, b) => `Your counter is on square ${a}. You move forward ${b}. Which square do you land on?`,
        (a, b) => `Your counter is on square ${a}. You move back ${b}. Which square do you land on?`,
        (a, b) => `You are on square ${a}. You draw card ${b}: move forward ${b}. Where do you land?`,
        (a, b) => `You are on square ${a}. You draw card ${b}: move back ${b}. Where do you land?`],
      fois: [
        (a, b) => `There are ${a} bags. Each bag has ${b} marbles. How many marbles in all?`,
        (a, b) => `You buy ${a} packs of ${b} cakes. How many cakes do you have?`,
        (a, b) => `We plant ${a} rows of ${b} flowers. How many flowers in all?`,
        (a, b) => `There are ${a} children. Each child has ${b} stickers. How many stickers in all?`],
      etapes: [
        (a, b, c) => `There are ${a} people on the bus. ${b} people get off, then ${c} people get on. How many are there now?`,
        (a, b, c) => `You have ${a} marbles. You win ${b}, then you lose ${c}. How many do you have now?`,
        (a, b, c) => `There are ${a} birds on the branch. ${b} birds fly away, then ${c} birds arrive. How many are there now?`,
        (a, b, c) => `You have ${a} cards. This morning you win ${b}. Tonight you give away ${c}. How many do you have now?`,
        (a, b, c) => `There are ${a} books on the shelf: ${b} red books, ${c} blue books, and the others are green. How many green books are there?`,
        (a, b, c) => `You have ${a} beads. You put ${b} on a necklace and ${c} on a bracelet. How many are left?`,
        (a, b, c) => `There are ${a} fruits in the basket: ${b} mangoes, ${c} bananas, and the others are lychees. How many lychees are there?`,
        (a, b, c) => `Your counter is on square ${a}. You move forward ${b}, then you move back ${c}. Which square do you land on?`],
    },
  };

  if (typeof module === "object" && module.exports) module.exports = HISTOIRES;
  else global.MonBoulierHistoires = HISTOIRES;
})(typeof globalThis === "object" ? globalThis : this);
