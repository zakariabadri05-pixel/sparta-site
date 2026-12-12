/* ==========================================================================
   GET /api/auth
   Étape 1 de la connexion à l'admin : Decap CMS ouvre cette URL dans une
   popup. On redirige vers GitHub pour que l'utilisateur autorise l'accès.

   Variables d'environnement (à définir dans Vercel, jamais dans le code) :
     - GITHUB_CLIENT_ID
   ========================================================================== */

const crypto = require("crypto");
const { STATE_COOKIE, getOrigin, sendHtml } = require("./_utils");

// Permissions GitHub acceptées : "repo" (repo privé ou public) ou "public_repo" (repo public seulement)
const ALLOWED_SCOPES = ["repo", "public_repo"];

module.exports = (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return sendHtml(res, 500, "<p>Configuration manquante : la variable GITHUB_CLIENT_ID n'est pas définie dans Vercel.</p>");
  }

  const origin = getOrigin(req);
  const query = new URL(req.url, origin).searchParams;
  const requested = query.get("scope");
  const scope = ALLOWED_SCOPES.includes(requested) ? requested : "repo";

  // Valeur aléatoire vérifiée au retour (/api/callback) pour bloquer les attaques CSRF
  const state = crypto.randomBytes(16).toString("hex");
  const secure = origin.startsWith("https://") ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${STATE_COOKIE}=${state}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=600${secure}`
  );

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/api/callback`,
    scope,
    state,
  });

  res.statusCode = 302;
  res.setHeader("Location", `https://github.com/login/oauth/authorize?${params}`);
  res.setHeader("Cache-Control", "no-store");
  res.end();
};
