# Sparta — Site du serveur Minecraft

Site vitrine du serveur Minecraft **Sparta** (Java + Bedrock). C'est un site statique en HTML, CSS et JavaScript vanilla : il n'y a rien à compiler ni à installer.

## Structure

```
sparta-site/
├── index.html        # Structure de la page (toutes les sections)
├── config.js         # ⭐ TOUTES les données modifiables (IP, ports, liens, staff, règles, rangs, votes)
├── css/style.css     # Thème pixel / Minecraft, responsive
├── js/main.js        # Rendu du contenu, statut live, copie d'IP, menu mobile, animations
└── assets/logo.png   # Logo (placeholder, à remplacer), utilisé aussi comme favicon
```

## Modifier le contenu

Tout se passe dans **`config.js`** :

| Je veux changer…                   | Clé dans `config.js`                        |
|------------------------------------|---------------------------------------------|
| L'IP / le domaine                  | `server.ip`                                 |
| Les ports                          | `server.javaPort`, `server.bedrockPort`     |
| Le slogan / la description         | `server.slogan`, `server.description`       |
| Le lien Discord / boutique Tebex   | `links.discord`, `links.store`              |
| Les modes de jeu                   | `gameModes`                                 |
| Les règles                         | `rules`                                     |
| Le staff                           | `staff` (pseudo Minecraft + rôle)           |
| Les rangs / VIP                    | `ranks` (nom, prix, couleur, avantages, url)|
| Les sites de vote et récompenses   | `voteSites`, `voteRewards`                  |

**Logo :** remplace `assets/logo.png` par ton logo en gardant le même nom (de préférence un PNG carré, 256×256 ou plus, fond transparent).

## Lancer le site en local

**Option 1, la plus simple :** double-clique sur `index.html` pour l'ouvrir dans ton navigateur.

**Option 2, avec un petit serveur local** (plus proche de la mise en ligne) :

```bash
# Avec Python
python -m http.server 8000

# ou avec Node.js
npx serve .
```

Ouvre ensuite http://localhost:8000 (ou l'adresse affichée par `serve`).

## Mise en ligne sur Vercel (gratuit)

### Méthode A : via GitHub (recommandée, mise à jour automatique)

1. Crée un compte sur https://github.com puis un nouveau dépôt (ex. `sparta-site`).
2. Envoie-y le contenu du dossier :
   ```bash
   cd sparta-site
   git init
   git add .
   git commit -m "Site Sparta"
   git branch -M main
   git remote add origin https://github.com/<ton-pseudo>/sparta-site.git
   git push -u origin main
   ```
   (Sans `git`, tu peux aussi glisser-déposer les fichiers sur la page du dépôt via **Add file → Upload files**.)
3. Connecte-toi sur https://vercel.com avec ton compte GitHub.
4. Clique sur **Add New… → Project**, puis importe le dépôt `sparta-site`.
5. Laisse les réglages par défaut (Framework Preset : **Other**, pas de commande de build, Output Directory vide), puis clique sur **Deploy**.
6. Ton site est en ligne sur `https://sparta-site.vercel.app` (ou une adresse proche).

À chaque `git push`, Vercel redéploie automatiquement.

### Méthode B : via la CLI Vercel (Node.js requis)

```bash
npm i -g vercel
cd sparta-site
vercel          # première fois : connexion + création du projet (aperçu)
vercel --prod   # mise en production
```

### Ajouter ton propre domaine (optionnel)

Dans Vercel, va dans **Project → Settings → Domains**, ajoute ton domaine (ex. `sparta.fr`) et suis les instructions DNS. Tu peux garder `play.sparta.fr` pointé vers ton serveur Minecraft et `sparta.fr` / `www.sparta.fr` vers le site.

## Notes

- Le statut en ligne et le nombre de joueurs viennent de l'API publique https://api.mcsrvstat.us, qui garde les résultats en cache quelques minutes : un léger décalage est donc normal.
- Les têtes du staff sont affichées via https://mc-heads.net (pseudo Java).
- Sparta n'est pas affilié à Mojang Studios ni à Microsoft.
