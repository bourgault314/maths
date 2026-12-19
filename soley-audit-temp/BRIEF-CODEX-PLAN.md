# Contre-avis demandé à Codex : le plan de difficulté de Solèy (2e passe)

Tu as déjà relu l'audit des 73 niveaux (RAPPORT-CODEX.md, même dossier). Claude a tenu compte de ton rapport et a écrit un PLAN pour tout le jeu : `plan-difficulte.md` (même dossier). Gwenael veut : garder des niveaux faciles pour apprendre, puis de la vraie recherche (mathématique ou de parcours), des fruits durs qui ne montrent plus le chemin, et des mondes mélangés ; il trouve que les fruits « indiquent le chemin » dans les mondes après le lagon.

Dépôt : C:\Users\gwena\Developer\MathsGo-Code\maths ; lis origin/main avec `git show origin/main:<chemin>`, ne change ni branche ni fichier.

Demande, sans complaisance, en français, dans `RAPPORT-CODEX-PLAN.md` (liste bloquant / à corriger / d'accord) :
1. Les 15 types de recherche (13-15 = idées de Gwenael : passes qui font comparer, combinaison unique de sommes, économie de briques ; à examiner en priorité) (§ « Nos propres difficultés ») : lesquels sont faisables avec le moteur actuel (engine.js, levels.js : soleils `val`, passes, portes, fruits à valeur, lentille, loupes) et lesquels demandent du code ? Lesquels sont faux ou sans intérêt pédagogique en 6e ?
2. Les règles des fruits (§ trois couches) : tiennent-elles ? Peut-on les vérifier automatiquement (solveur) ?
3. Les tunnels « monde des mélanges » : bonne idée ? risques (seuils, sauvegardes, cours `coursSiAbsent`, ordre des notions) ?
4. Le tableau monde par monde et l'ordre des lots : erreurs factuelles (noms de niveaux, ce qui est déjà fait), oublis, meilleur ordre ?
5. Pour 3 types nouveaux (14 combinaison unique, 13 passes qui font comparer, 15 économie de briques), propose un plateau concret vérifié dans le moteur (cols, rows, suns, targets, rocks, fruits, tools, sol), avec R du solveur-etalon.
