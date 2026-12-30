// Automatismes du collège — où l'on range. Aujourd'hui : cet appareil. Demain :
// le serveur, en remplaçant ce seul fichier (voir DOSSIER-SERVEUR.md).
(function (root) {
  "use strict";
  const K = "mathsgo.automatismes.college.", mem = {}, rate = {};     // rate : ce que l’appareil a refusé d’écrire
  const get = k => { if (rate[k]) return mem[k]; try { const t = localStorage.getItem(K + k); if (!t) return null; try { return JSON.parse(t); } catch (e) { localStorage.setItem(K + "abime." + k, t); return null; } /* illisible : une copie reste de côté, rien n'est jeté */ } catch (e) { return mem[k] || null; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem(K + k, JSON.stringify(v)); delete rate[k]; return true; } catch (e) { rate[k] = 1; return false; } };
  const del = k => { delete mem[k]; delete rate[k]; try { localStorage.removeItem(K + k); } catch (e) { /* rien */ } };
  const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const code = () => { let c = ""; const a = new Uint32Array(6); (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.random() * 1e9; }); a.forEach(x => { c += ALPHA[x % ALPHA.length]; }); return c; };
  root.STOCK = {
    progression: qui => get("eleve." + (qui || "appareil")), enregistrer: (qui, p) => set("eleve." + (qui || "appareil"), p), effacer: qui => del("eleve." + qui),
    ecole: () => get("ecole") || { classes: [], evaluations: [], series: [] }, enregistrerEcole: o => set("ecole", o), code,
    eleve(c) { const o = this.ecole(); for (const cl of o.classes) { const e = cl.eleves.find(x => x.code === c); if (e) return { eleve: e, classe: cl, ecole: o }; } return null; },
    creerClasse: async function (nom, niveau) { const o = this.ecole(), c = { id: code(), nom, niveau, eleves: [] }; o.classes.push(c); this.enregistrerEcole(o); return c; },
    ecouter(f) { root.addEventListener("storage", e => { if (e.key && e.key.startsWith(K)) f(e.key.slice(K.length)); }); }, brut: { get, set, del, cles: d => { try { return Object.keys(localStorage).filter(k => k.startsWith(K + d)).map(k => k.slice(K.length)); } catch (e) { return Object.keys(mem).filter(k => k.startsWith(d)); } }, garde: k => !rate[k] }
  };
})(window);
