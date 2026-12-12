/* ==========================================================================
   CONFIGURATION FIXE DU SITE SPARTA
   --------------------------------------------------------------------------
   Les données modifiables depuis /admin sont dans le dossier data/ :
     - data/serveur.json  : IP, ports, Discord, Tebex, sites de vote
     - data/regles.json   : règles
     - data/staff.json    : staff
     - data/boutique.json : rangs / VIP
   Ce fichier ne contient plus que les textes "fixes" du site
   (nom, slogan, modes de jeu, récompenses de vote).
   ========================================================================== */

window.SPARTA_CONFIG = {
  /* ---------- Textes du serveur ---------- */
  server: {
    name: "Sparta",
    slogan: "Forge ta légende. Conquiers ton royaume.",
    description:
      "Sparta est un serveur Minecraft crossplay Java & Bedrock : survie entre amis, guerres de factions, îles célestes et mini-jeux. Rejoins la phalange !",
    versionLabel: "Java & Bedrock (crossplay)",
    statusRefreshSeconds: 60, // Fréquence de rafraîchissement du statut live
  },

  /* ---------- Modes de jeu (cartes de l'accueil) ---------- */
  gameModes: [
    {
      icon: "🌲",
      name: "Survie / SMP",
      description:
        "Construis, explore et survis dans un monde partagé avec une économie entre joueurs et des claims protégés.",
    },
    {
      icon: "⚔️",
      name: "Factions / PvP",
      description:
        "Fonde ta faction, bâtis ta base, forge des alliances… et lance l'assaut sur tes ennemis.",
    },
    {
      icon: "🏝️",
      name: "Skyblock",
      description:
        "Pars d'une petite île dans le vide et développe-la jusqu'à devenir la plus riche du classement.",
    },
    {
      icon: "🎮",
      name: "Mini-jeux",
      description:
        "Bedwars, Skywars, parkours et événements : des parties rapides pour s'amuser entre deux sessions.",
    },
  ],

  /* ---------- Récompenses de vote ---------- */
  voteRewards: {
    intro: "Chaque vote aide Sparta à grandir et te rapporte des récompenses en jeu, directement à ta prochaine connexion !",
    rewards: [
      "1 clé de vote par site (soit jusqu'à 4 clés par jour)",
      "250 pièces d'or",
      "Bonus de 5 votes consécutifs : clé Légendaire",
      "Le meilleur voteur du mois gagne le rang Spartiate pendant 30 jours",
    ],
  },
};
