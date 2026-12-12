/* ==========================================================================
   Utilitaires partagés par /api/auth et /api/callback.
   (Le préfixe "_" empêche Vercel d'en faire une route publique.)
   ========================================================================== */

/** Nom du cookie qui protège le flux OAuth contre les attaques CSRF. */
const STATE_COOKIE = "sparta_oauth_state";

/** Origine du site (ex. https://sparta.vercel.app), déduite de la requête. */
function getOrigin(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host).split(",")[0].trim();
  return `${proto}://${host}`;
}

/** Lit un cookie dans l'en-tête de la requête. */
function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** Envoie une page HTML simple. */
function sendHtml(res, status, html) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(html);
}

module.exports = { STATE_COOKIE, getOrigin, readCookie, sendHtml };
