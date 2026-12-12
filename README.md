# Sparta — Site du serveur Minecraft

Site vitrine du serveur Minecraft **Sparta** (Java + Bedrock). C'est un site statique en HTML, CSS et JavaScript vanilla, avec une **page d'administration** sur `/admin` (Decap CMS) pour modifier le contenu sans toucher au code.

## Structure

```
sparta-site/
├── index.html          # Structure de la page
├── config.js           # Textes fixes : nom, slogan, modes de jeu, récompenses de vote
├── data/               # ⭐ Données modifiables depuis /admin
│   ├── serveur.json    #   IP/ports Java & Bedrock, Discord, Tebex, sites de vote
│   ├── regles.json     #   Règles
│   ├── staff.json      #   Staff
│   └── boutique.json   #   Rangs / VIP
├── admin/
│   ├── index.html      # Interface Decap CMS (/admin)
│   └── config.yml      # Champs de l'admin (en français)
├── api/
│   ├── auth.js         # Connexion GitHub, étape 1 (fonction serverless Vercel)
│   ├── callback.js     # Connexion GitHub, étape 2
│   └── _utils.js       # Fonctions partagées (pas une route)
├── css/style.css
├── js/main.js          # Charge config.js + data/*.json et affiche le site
└── assets/logo.png     # Logo + favicon
```

## Fonctionnement de l'admin

1. Un membre du staff ouvre `https://<ton-site>.vercel.app/admin` et se connecte avec GitHub.
2. Il modifie les règles, le staff, les rangs ou l'IP, puis clique sur **Publier**.
3. Decap CMS crée un **commit** dans le repo `zakariabadri05-pixel/sparta-site`.
4. Vercel détecte ce commit et **redéploie** le site en environ 1 minute.

Seuls les comptes GitHub qui ont le droit d'écrire dans le repo (toi + les collaborateurs) peuvent publier. Aucun mot de passe ni secret n'est stocké dans le code : la clé secrète reste dans les variables d'environnement de Vercel.

## Configuration (à faire une seule fois)

### 1. Créer l'OAuth App sur GitHub

1. Va sur https://github.com/settings/developers, puis **OAuth Apps → New OAuth App**.
2. Remplis le formulaire :
   - **Application name :** `Sparta Admin`
   - **Homepage URL :** `https://<ton-site>.vercel.app`
   - **Authorization callback URL :** `https://<ton-site>.vercel.app/api/callback`
3. Clique sur **Register application**.
4. Copie le **Client ID**.
5. Clique sur **Generate a new client secret** et copie le secret tout de suite : GitHub ne l'affiche qu'une fois.

### 2. Ajouter les variables dans Vercel

1. Va sur https://vercel.com, ouvre ton projet, puis **Settings → Environment Variables**.
2. Ajoute `GITHUB_CLIENT_ID` avec le Client ID.
3. Ajoute `GITHUB_CLIENT_SECRET` avec le Client Secret.
4. Redéploie le site : onglet **Deployments**, `⋯` sur le dernier déploiement, puis **Redeploy**.

### 3. Ajouter un membre du staff

1. Le membre crée un compte GitHub gratuit.
2. Sur la page du repo GitHub, va dans **Settings → Collaborators → Add people** et entre son pseudo GitHub.
3. Il accepte l'invitation, reçue par e-mail ou sur https://github.com/notifications.
4. Il peut alors se connecter sur `/admin`.

Pour retirer l'accès d'un membre, retire-le de la liste **Collaborators**.

## Lancer le site en local

Le site charge maintenant `data/*.json` avec `fetch()`. Un double-clic sur `index.html` ne suffit donc plus : il faut un petit serveur local.

```bash
python -m http.server 8000
# ou
npx serve .
```

Ouvre ensuite http://localhost:8000. L'admin, elle, fonctionne uniquement sur le site en ligne, car elle a besoin des fonctions `/api`.

## Mise en ligne sur Vercel

1. Envoie le dossier sur le repo GitHub `zakariabadri05-pixel/sparta-site`.
2. Sur Vercel : **Add New… → Project**, importe le repo, garde les réglages par défaut (preset **Other**, pas de build), puis **Deploy**.
3. Fais la configuration ci-dessus (OAuth App + variables).

Ensuite, chaque commit, qu'il vienne de toi ou de l'admin, redéploie automatiquement le site.

## Notes

- La branche utilisée par l'admin est `main` (dans `admin/config.yml`). Si ta branche s'appelle `master`, modifie la ligne `branch:`.
- Si tu ajoutes un domaine perso (ex. `sparta.fr`), mets ce domaine dans les URLs de l'OAuth App GitHub et connecte-toi à l'admin depuis ce domaine.
- Le statut en ligne vient de https://api.mcsrvstat.us (cache de quelques minutes). Les têtes du staff viennent de https://mc-heads.net.
- Sparta n'est pas affilié à Mojang Studios ni à Microsoft.
