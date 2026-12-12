/* ==========================================================================
   GET /api/callback
   Étape 2 de la connexion : GitHub renvoie ici avec un "code" temporaire.
   On l'échange contre un jeton d'accès, puis on transmet ce jeton à
   Decap CMS (fenêtre parente) via postMessage, uniquement vers l'origine
   du site.

   Variables d'environnement (à définir dans Vercel, jamais dans le code) :
     - GITHUB_CLIENT_ID
     - GITHUB_CLIENT_SECRET
   ========================================================================== */

const { STATE_COOKIE, getOrigin, readCookie, sendHtml } = require("./_utils");

/**
 * Page renvoyée dans la popup : protocole attendu par Decap CMS.
 * 1. la popup annonce "authorizing:github" à la fenêtre parente ;
 * 2. la parente répond ; on vérifie que la réponse vient bien du site ;
 * 3. la popup envoie "authorization:github:success:{token}" (ou error).
 */
function renderResult(res, origin, status, payload) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  // Échappe "<" pour qu'aucune valeur ne puisse fermer la balise <script>
  const js = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

  sendHtml(
    res,
    200,
    `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Connexion — Sparta</title></head>
<body style="font-family:sans-serif;background:#1b1b1b;color:#eee;text-align:center;padding:2rem">
  <p>${status === "success" ? "Connexion réussie, cette fenêtre va se fermer…" : "Échec de la connexion. Tu peux fermer cette fenêtre et réessayer."}</p>
  <script>
    (function () {
      var origin = ${js(origin)};
      var message = ${js(message)};
      if (!window.opener) return;
      function receive(e) {
        if (e.origin !== origin) return; // Ignore tout message d'un autre site
        window.removeEventListener("message", receive);
        window.opener.postMessage(message, origin);
      }
      window.addEventListener("message", receive, false);
      window.opener.postMessage("authorizing:github", origin);
    })();
  </script>
</body>
</html>`
  );
}

module.exports = async (req, res) => {
  const origin = getOrigin(req);
  const query = new URL(req.url, origin).searchParams;
  const code = query.get("code");
  const state = query.get("state");
  const expectedState = readCookie(req, STATE_COOKIE);

  // Le cookie "state" n'est utilisable qu'une fois : on le supprime
  res.setHeader("Set-Cookie", `${STATE_COOKIE}=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0`);

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return renderResult(res, origin, "error", {
      message: "GITHUB_CLIENT_ID ou GITHUB_CLIENT_SECRET manquant dans les variables d'environnement Vercel.",
    });
  }

  if (query.get("error")) {
    return renderResult(res, origin, "error", { message: query.get("error_description") || "Accès refusé." });
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return renderResult(res, origin, "error", { message: "Requête invalide ou expirée. Réessaie de te connecter." });
  }

  try {
    // Échange du code temporaire contre un jeton d'accès GitHub
    const ghRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${origin}/api/callback`,
      }),
    });
    const data = await ghRes.json();

    if (!ghRes.ok || data.error || !data.access_token) {
      return renderResult(res, origin, "error", {
        message: data.error_description || data.error || "GitHub n'a pas renvoyé de jeton.",
      });
    }

    return renderResult(res, origin, "success", { token: data.access_token, provider: "github" });
  } catch (err) {
    console.error("Erreur OAuth GitHub :", err);
    return renderResult(res, origin, "error", { message: "Impossible de contacter GitHub. Réessaie." });
  }
};
