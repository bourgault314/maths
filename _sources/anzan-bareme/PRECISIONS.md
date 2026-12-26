# Barème révisé d'Anzan — précisions du lot 1

Le barème (`Anzan-bareme-revise.md`, 22/11/2026) laisse quelques points ouverts.
Voici comment le moteur (`outils/calcul_mental/flash_anzan_core.js`) les tranche,
après la relecture du tirage par Codex le 22/11/2026. Les codes sont ceux du
moteur : F23 est l'étape ajoutée pour la double retenue au 10e kyu, les codes
du Flash sont donc décalés d'un rang, à partir de là, par rapport au barème écrit.

- **Sous-totaux (toute la Colonne).** Le boulier n'est jamais vide en cours de
  calcul : chaque sous-total vaut au moins 1, le résultat aussi.
- **C06.** Deux groupes qui ne se recouvrent pas : 5 calculs avec une seule
  retenue avec complément à 5 et aucun emprunt de cette sorte — les additions
  seules en font partie (1 + 7 + 6) ; 5 autres avec un emprunt avec complément
  à 5 et aucune retenue de cette sorte.
- **C12.** Le geste annoncé (passage à la centaine, double retenue, retenue en
  cascade) est celui d'un seul nombre, le 2e ou le 3e ; l'autre entre sans
  aucune retenue.
- **C13, C15, C16.** L'emprunt en cascade (116 − 18 : la dizaine vide fait
  prendre sur la centaine) a son étape, C18. Avant elle, aucune étape n'en pose :
  les 4 emprunts « sur la centaine » de C13 sont directs (64 + 52 − 38), et le
  tirage libre de C15 et C16 écarte les calculs qui en contiennent.
- **C18.** Ses 3 calculs « sans cascade » sont ceux de C17 (une ou deux
  retenues, ou un ou deux emprunts), une addition ou une soustraction à chances
  égales.
- **C25, C26.** Les colonnes à 4 nombres enlevés sont tirées comme les autres
  profils : des nombres au hasard, gardés si aucun sous-total ne tombe sous 1.
  Aucun nombre n'est retouché, et une colonne mixte a toujours ses 4 nombres
  enlevés (du 3e au 9e).
- **Deux calculs « pareils ».** Un passage ne pose jamais deux fois le même
  calcul, dans le même ordre. 2 + 5 et 5 + 2 peuvent se suivre : sur le boulier,
  ce ne sont pas les mêmes gestes.
- **Le même résultat (23/11/2026).** Un passage n'a jamais assez de calculs au
  même résultat pour réussir en répondant toujours pareil : 6 au plus au Flash,
  7 en Colonne (3 et 4 sur les 5 calculs d'un entraînement). La règle ne joue
  vraiment qu'à F02 : 14 de ses 23 calculs possibles valent 9, et « 9 » dix
  fois suffisait dans un passage sur trois. Le 9 y reste le résultat le plus
  fréquent ; rien d'autre ne change.
- **Un nombre ajouté puis retranché (23/11/2026, choix de Gwenaël).** Avec des
  nombres d'un chiffre, un nombre n'est jamais ajouté et retranché dans le même
  calcul : en Colonne tout est écrit d'un coup, et « 9 + 8 + 7 − 9 − 8 + 4 − 1 »
  se lisait « 7 + 4 − 1 » (68 % des calculs de C08 et C09, 41 % de C03 et C07).
  Dès deux chiffres, le hasard n'en donne presque plus (0 à 4 %) : rien n'y est
  imposé.
- **Un Flash interrompu (23/11/2026).** Quand l'onglet est caché pendant un
  Flash, le calcul est remplacé au retour par un autre calcul du même profil,
  jamais par un calcul du passage ; aux deux étapes « les dix », il change de
  place avec un calcul pas encore montré. (Avant, c'était un tirage libre, qui
  pouvait sortir de ce que l'étape promet.)
- **À regarder à l'essai avec un élève** (rien n'est changé) : la marche
  F40 → F41 au 2e dan, de 3 à 4 nombres de 3 chiffres dans les mêmes
  4 secondes ; et la marche du 15e au 14e kyu (de 7 à 10 nombres, de 2 à 4
  retenues possibles à 4 ou 5 imposées). Y glisser une étape demande une
  conversion des rangs enregistrés (voir AGENTS.md). *Fait le 28/11/2026 :
  voir « Les marches du Flash » ci-dessous.*
- **Les marches du Flash (28/11/2026).** À partir du 9e kyu, chaque grade
  n'avait qu'une étape, l'épreuve japonaise, qui changeait deux choses d'un
  coup : un nombre de plus ET moins de temps par nombre. Choix de Gwenaël :
  une étape AVANT l'épreuve, « partout où ça saute », qui donne le nouveau
  nombre de nombres avec plus de temps ; l'épreuve reste la dernière étape du
  grade, inchangée (format, temps, tirage). Quatorze étapes (65 → 79) :
  14e kyu (8 nombres d'un chiffre en 16 s, avant les 10 en 20 s) ; du 9e au
  4e kyu, l'épreuve avec une seconde de plus (3 en 7 s … 8 en 12 s) ; au
  3e kyu, 9 en 13 s puis 10 en 14 s ; au 2e dan, 4 nombres de 3 chiffres en
  5 s avant l'épreuve en 4 s ; du 3e au 6e dan, l'épreuve avec une seconde de
  plus (une demi-seconde au 6e dan : 12 en 8,5 s). Deux formats libres
  nouveaux, leurs fourchettes lues sur 200 000 tirages naturels : 8 nombres
  d'un chiffre, 3 ou 4 retenues (87 % des séries naturelles) ; 9 nombres de
  2 chiffres, 6 à 10 retenues (95 %, la largeur de leurs voisins d8 et d10).
  Les codes F13 et suivants sont décalés par rapport à l'ancienne grille ; les
  parcours déjà enregistrés sont convertis (RANGS_VERSION_1 de
  `flash_anzan_parcours.js`).
- **Les dan de la Colonne (26/12/2026).** 40 étapes de plus (26 → 66).
  *Quatre chez les kyu* : au 6e et au 5e kyu, cinq nombres de largeurs mêlées
  (un de 2 chiffres et quatre d'un chiffre ; trois et deux) — la fédération y
  demande 5 nombres et 6 puis 8 chiffres en tout, que nos étapes à 2 et
  3 nombres ne travaillaient pas ; au 3e et au 2e kyu, le chrono de 4 minutes
  qui n'existait qu'au 1er kyu. *Les dan* : la dernière étape de chacun est la
  feuille de l'épreuve japonaise, 30 colonnes de 10 nombres en 4 minutes
  (10 à 4 chiffres, 10 à 6, 10 à 8). Le barème révisé demandait 24 sur 30 à
  partir d'un format qui changeait ; on a gardé la vraie feuille et ses scores
  (10, 12, 14, 16, 18, 20, 22, 24, 26, 29 justes). La feuille et ses 4 minutes
  ont été lues sur shuzan.jp ; la table des scores par dan vient de Kani Math,
  qui cite la fédération : nous ne l'avons pas retrouvée sur le site japonais.
  Avant la feuille, des étapes de 10 calculs montent en largeur puis en
  vitesse, jamais plus vite (à 8 % près) que ce que demande la feuille du même
  dan. Dans chaque dizaine : 6 additions, 4 calculs avec 4 nombres enlevés.
