/* ==========================================================================
   CONFIGURATION DU SITE SPARTA
   --------------------------------------------------------------------------
   👉 C'est le SEUL fichier à modifier pour changer le contenu du site :
      IP, ports, liens, staff, règles, rangs, sites de vote...
   Le reste (HTML / CSS / JS) lit automatiquement ces valeurs.
   ========================================================================== */

window.SPARTA_CONFIG = {
  /* ---------- Serveur ---------- */
  server: {
    name: "Sparta",
    slogan: "Forge ta légende. Conquiers ton royaume.",
    description:
      "Sparta est un serveur Minecraft crossplay Java & Bedrock : survie entre amis, guerres de factions, îles célestes et mini-jeux. Rejoins la phalange !",
    ip: "play.sparta.fr",   // ← Remplace par ta vraie IP / domaine
    javaPort: 25565,        // Port Java (25565 = port par défaut, pas besoin de le taper)
    bedrockPort: 19132,     // Port Bedrock
    versionLabel: "Java & Bedrock (crossplay)",
    statusRefreshSeconds: 60, // Fréquence de rafraîchissement du statut live
  },

  /* ---------- Liens ---------- */
  links: {
    discord: "https://discord.gg/537a8pznY",
    store: "https://sparta.tebex.io", // ← Lien placeholder de ta boutique Tebex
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

  /* ---------- Règles (contenu placeholder) ---------- */
  rules: [
    { title: "Respect", text: "Aucune insulte, discrimination ou harcèlement envers les joueurs et le staff." },
    { title: "Pas de triche", text: "Clients modifiés, x-ray, auto-clic et macros sont interdits." },
    { title: "Pas de grief", text: "Ne détruis pas et ne vole pas les constructions des autres (hors zones PvP/Factions)." },
    { title: "Pas de spam ni de pub", text: "Le spam, le flood et la publicité pour d'autres serveurs sont interdits." },
    { title: "Exploits", text: "Tout bug ou duplication doit être signalé au staff, pas exploité." },
    { title: "Pseudo et skin corrects", text: "Pas de pseudo ou de skin inapproprié." },
    { title: "Décisions du staff", text: "Les décisions du staff doivent être respectées. Contestation possible sur le Discord." },
  ],

  /* ---------- Staff ---------- */
  // "pseudo" = pseudo Minecraft Java (utilisé pour afficher la tête du skin)
  staff: [
    { pseudo: "Notch", role: "Fondateur" },
    { pseudo: "jeb_", role: "Administrateur" },
    { pseudo: "Dinnerbone", role: "Développeur" },
    { pseudo: "Grumm", role: "Modérateur" },
    { pseudo: "Steve", role: "Helper" },
  ],

  /* ---------- Boutique : rangs / VIP ---------- */
  // "url" : lien direct vers le produit Tebex (sinon le lien "store" est utilisé)
  ranks: [
    {
      name: "Hoplite",
      price: "4,99 €",
      color: "#55ff55",
      perks: ["Préfixe [Hoplite] dans le chat", "2 homes supplémentaires", "Kit Hoplite chaque semaine", "/hat"],
      url: "",
    },
    {
      name: "Spartiate",
      price: "9,99 €",
      color: "#55ffff",
      featured: true, // Met la carte en avant
      perks: ["Tous les avantages Hoplite", "5 homes supplémentaires", "/craft et /ec", "Couleurs dans le chat", "Kit Spartiate chaque semaine"],
      url: "",
    },
    {
      name: "Roi de Sparte",
      price: "19,99 €",
      color: "#ffaa00",
      perks: ["Tous les avantages Spartiate", "Homes illimités", "/fly au spawn et sur ton île", "Particules exclusives", "Kit Royal chaque semaine"],
      url: "",
    },
  ],

  /* ---------- Vote ---------- */
  voteSites: [
    { name: "Serveurs-Minecraft.org", url: "https://www.serveurs-minecraft.org/" },
    { name: "Serveur-Prive.net", url: "https://serveur-prive.net/" },
    { name: "Top-Serveurs.net", url: "https://top-serveurs.net/" },
    { name: "Serveurs-MC.net", url: "https://serveurs-mc.net/" },
  ],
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
