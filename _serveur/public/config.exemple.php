<?php
// Configuration du serveur de suivi — À RECOPIER SOUS LE NOM config.php
//
// Ce fichier reste UNIQUEMENT sur l'hébergement OVH.
// Il n'est jamais publié sur GitHub et ne doit jamais être envoyé par message.

return [
    'bd' => [
        // Les trois premières valeurs sont affichées par OVH quand tu crées la base.
        'hote' => 'mathsgoXXXX.mysql.db',
        'base' => 'mathsgoXXXX',
        'utilisateur' => 'mathsgoXXXX',
        // Le mot de passe que TU as choisi en créant la base.
        'motdepasse' => 'à-remplacer',
    ],

    // Les sites autorisés à parler au serveur. Ne rien ajouter d'autre.
    'origines' => [
        'https://mathsgo.re',
        'https://suivi.mathsgo.re',
    ],

    // Mot de passe des pages d'installation, de mise à niveau, de
    // vérification et de secours (installer.php, migrer.php, verifier.php,
    // sauvegarde.php, secours.php).
    // 20 caractères AU MOINS, sinon aucune de ces pages ne s'ouvre : une
    // phrase de quatre ou cinq mots au hasard, que tu ne sers nulle part
    // ailleurs (« girafe-tonnerre-cerise-lundi-violon »).
    'jeton_installation' => 'à-remplacer',

    // RECOMMANDÉ : secret servant à brouiller les compteurs de limitation
    // (aucune adresse IP ni aucun code élève n'est rangé en clair dans la base).
    // S'il manque, le serveur en fabrique un À PARTIR de jeton_installation :
    // c'est déjà distinct du mot de passe d'installation, mais un secret à lui
    // vaut mieux. Invente une longue suite de caractères au hasard, différente
    // de tout le reste de ce fichier, et ne la change plus ensuite (les
    // compteurs en cours repartiraient de zéro — sans conséquence).
    // 'secret' => 'une-longue-suite-de-caractères-au-hasard',
];
