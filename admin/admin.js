/* ==========================================================================
   SPARTA — Page d'administration
   --------------------------------------------------------------------------
   1. Connexion GitHub dans une popup (/api/auth → GitHub → /api/callback)
   2. Vérification du droit d'écriture sur le repo
   3. Édition des 4 fichiers data/*.json
   4. Enregistrement = un commit via l'API GitHub, puis Vercel redéploie

   Aucun secret ici : le jeton de l'utilisateur reste dans sessionStorage (effacé
   à la fermeture de l'onglet). C'est GitHub qui refuse les écritures
   non autorisées ; les contrôles de cette page servent seulement à l'affichage.
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- Réglages ---------- */
  const REPO = "zakariabadri05-pixel/sparta-site";
  const BRANCH = "main";
  // Suffisant pour un repo public. Si le repo devient privé, mets "repo".
  const SCOPE = "public_repo";
  const TOKEN_KEY = "sparta_admin_token";
  const API = "https://api.github.com";

  /** Les 4 onglets : un onglet = un fichier JSON. "lists" = listes attendues dans le fichier. */
  const TABS = [
    { id: "serveur", label: "Serveur", commit: "du serveur", lists: ["sitesVote"], render: renderServeur, validate: validateServeur },
    { id: "regles", label: "Règles", commit: "des règles", lists: ["regles"], render: renderRegles, validate: validateRegles },
    { id: "staff", label: "Staff", commit: "du staff", lists: ["staff"], render: renderStaff, validate: validateStaff },
    { id: "boutique", label: "Boutique", commit: "de la boutique", lists: ["rangs"], render: renderBoutique, validate: validateBoutique },
  ];

  /* ---------- État ---------- */
  let token = sessionStorage.getItem(TOKEN_KEY);
  let user = null;      // Pseudo GitHub
  let files = {};       // { serveur: { data, sha, saved } } ; saved = JSON de la version en ligne
  let current = TABS[0];
  let errors = {};      // Erreurs de saisie de l'onglet affiché : { "regles.0.titre": "message" }
  let busy = false;     // Vrai pendant un enregistrement
  let popup = null;     // Fenêtre de connexion GitHub

  const byId = (id) => document.getElementById(id);
  const isDirty = (tab) => Boolean(files[tab.id]) && JSON.stringify(files[tab.id].data) !== files[tab.id].saved;
  const anyDirty = () => TABS.some(isDirty);

  /** Crée un élément. Le texte passe toujours par textContent : aucun HTML n'est interprété. */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "class") el.className = value;
      else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
      else el.setAttribute(key, value === true ? "" : value);
    }
    el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return el;
  }

  /* ==========================================================================
     API GitHub
     ========================================================================== */

  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status; // 0 = réseau injoignable
    }
  }

  async function gh(path, options = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        ...options,
        cache: "no-store", // Toujours lire la dernière version (et le dernier sha)
        headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` },
      });
    } catch {
      throw new ApiError(0, "Impossible de contacter GitHub. Vérifie ta connexion Internet.");
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, body.message || `Erreur GitHub ${res.status}`);
    return body;
  }

  // L'API GitHub échange les fichiers en base64 ; ces conversions gardent les accents et emojis (UTF-8)
  const decodeBase64 = (b64) =>
    new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const encodeBase64 = (text) =>
    btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));

  async function loadFile(tab) {
    const file = await gh(`/repos/${REPO}/contents/data/${tab.id}.json?ref=${BRANCH}`);
    let data;
    try {
      data = JSON.parse(decodeBase64(file.content));
    } catch {
      throw new ApiError(-1, `Le fichier data/${tab.id}.json contient une erreur de format. Corrige-le sur GitHub.`);
    }
    tab.lists.forEach((key) => { if (!Array.isArray(data[key])) data[key] = []; });
    files[tab.id] = { data, sha: file.sha, saved: JSON.stringify(data) };
  }

  /** Message compréhensible pour une erreur de l'API. */
  function explain(err) {
    if (!(err instanceof ApiError)) {
      console.error(err);
      return "Une erreur inattendue est survenue. Réessaie.";
    }
    if (err.status === 403 && /rate limit/i.test(err.message)) return "Trop de requêtes vers GitHub. Réessaie dans quelques minutes.";
    if (err.status === 403 || err.status === 404) return "GitHub refuse l'accès à ce fichier. Vérifie que tu es toujours collaborateur du repo.";
    if (err.status >= 500) return "GitHub a un problème temporaire. Réessaie dans un instant.";
    return err.message;
  }

  /* ==========================================================================
     Connexion
     ========================================================================== */

  /** Affiche un écran de message (connexion, chargement, refus, erreur). */
  function showGate(title, text, actions = []) {
    byId("view-dashboard").hidden = true;
    byId("save-bar").hidden = true;
    byId("view-gate").hidden = false;
    byId("gate-title").textContent = title;
    byId("gate-text").textContent = text;
    byId("gate-actions").replaceChildren(
      ...actions.map(([label, onclick, variant]) =>
        h("button", { type: "button", class: `mc-btn ${variant || ""}`, onclick }, label))
    );
  }

  function showLogin(message) {
    byId("user-box").hidden = true;
    showGate(
      "Administration",
      message || "Connecte-toi avec ton compte GitHub pour modifier le contenu du site. Réservé au staff.",
      [["Se connecter avec GitHub", login, "mc-btn--green"]]
    );
  }

  function login() {
    popup = window.open(`/api/auth?provider=github&scope=${SCOPE}`, "sparta-auth", "width=600,height=720");
    if (!popup) showLogin("La fenêtre de connexion a été bloquée. Autorise les popups pour ce site, puis réessaie.");
  }

  /*
   * Dialogue avec la popup (/api/callback) :
   *   popup → "authorizing:github" ; on répond ; popup → "authorization:github:success:{token}"
   * On n'accepte que les messages de notre popup et de notre propre site.
   */
  window.addEventListener("message", (e) => {
    if (!popup || e.origin !== window.location.origin || e.source !== popup || typeof e.data !== "string") return;

    if (e.data === "authorizing:github") {
      popup.postMessage("authorizing:github", window.location.origin);
      return;
    }
    const match = e.data.match(/^authorization:github:(success|error):([\s\S]*)$/);
    if (!match) return;
    popup.close();
    popup = null;

    let payload = {};
    try { payload = JSON.parse(match[2]); } catch { /* traité comme un échec ci-dessous */ }
    if (match[1] !== "success" || !payload.token) {
      showLogin(`La connexion a échoué : ${payload.message || "réponse invalide"}`);
      return;
    }
    token = payload.token;
    sessionStorage.setItem(TOKEN_KEY, token);
    start();
  });

  function forgetToken() {
    token = null;
    user = null;
    sessionStorage.removeItem(TOKEN_KEY);
  }

  async function logout() {
    if (anyDirty() && !(await ask("Se déconnecter ?", "Tes modifications non enregistrées seront perdues.", "Se déconnecter"))) return;
    forgetToken();
    files = {};
    showLogin("Tu es déconnecté.");
  }

  /** Jeton expiré ou révoqué : on garde les modifications en mémoire pendant la reconnexion. */
  function sessionExpired() {
    forgetToken();
    showLogin(
      anyDirty()
        ? "Ta session a expiré. Reconnecte-toi : tes modifications sont conservées tant que cette page reste ouverte."
        : "Ta session a expiré. Reconnecte-toi pour continuer."
    );
  }

  /** Vérifie l'utilisateur et ses droits, puis charge les données. */
  async function start() {
    showGate("Chargement…", "Vérification de ton accès.");
    try {
      const me = await gh("/user");
      user = me.login;
      byId("user-name").textContent = user;
      byId("user-box").hidden = false;

      let repo = null;
      try {
        repo = await gh(`/repos/${REPO}`);
      } catch (err) {
        // 404 = repo invisible pour ce compte, donc pas collaborateur
        if (err.status !== 404) throw err;
      }
      if (!repo || !repo.permissions || !repo.permissions.push) {
        files = {};
        showGate(
          "Accès refusé",
          `Le compte GitHub « ${user} » n'a pas le droit de modifier ce site. Demande au propriétaire de t'ajouter comme collaborateur, puis accepte l'invitation.`,
          [["Réessayer", start], ["Changer de compte", logout]]
        );
        return;
      }

      // Après une reconnexion, on ne recharge pas les onglets en cours de modification
      await Promise.all(TABS.filter((tab) => !isDirty(tab)).map(loadFile));
      byId("view-gate").hidden = true;
      byId("view-dashboard").hidden = false;
      byId("save-bar").hidden = false;
      showTab(current);
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      showGate("Erreur", explain(err), [["Réessayer", start, "mc-btn--green"], ["Déconnexion", logout]]);
    }
  }

  /* ==========================================================================
     Tableau de bord
     ========================================================================== */

  function showTab(tab) {
    if (tab !== current) errors = {};
    current = tab;
    byId("tabs").replaceChildren(
      ...TABS.map((t) =>
        h("button", { type: "button", class: "mc-btn", "data-tab": t.id, "aria-current": t === tab ? "page" : null, onclick: () => showTab(t) }, t.label))
    );
    renderEditor();
  }

  /** Redessine l'onglet courant. focusPath = champ à sélectionner ensuite. */
  function renderEditor(focusPath) {
    byId("editor").replaceChildren(...current.render(files[current.id].data));
    updateState();
    if (focusPath) {
      const el = byId("editor").querySelector(`[data-path="${focusPath}"]`);
      if (el) el.focus();
    }
  }

  /** Met à jour les pastilles des onglets et la barre d'enregistrement. */
  function updateState() {
    TABS.forEach((tab) => {
      const btn = byId("tabs").querySelector(`[data-tab="${tab.id}"]`);
      btn.classList.toggle("is-dirty", isDirty(tab));
      btn.title = isDirty(tab) ? "Modifications non enregistrées" : "";
      btn.disabled = busy;
    });
    const dirty = isDirty(current);
    const others = TABS.filter((t) => t !== current && isDirty(t)).map((t) => t.label);
    let text = dirty ? `Modifications non enregistrées dans « ${current.label} »` : "Aucune modification dans cet onglet";
    if (others.length) text += ` (à enregistrer aussi : ${others.join(", ")})`;

    byId("save-state").textContent = busy ? "Enregistrement en cours…" : text;
    byId("save-state").classList.toggle("is-dirty", dirty || others.length > 0);
    byId("save").disabled = busy || !dirty;
    byId("revert").disabled = busy || !dirty;
    byId("logout").disabled = busy;
    byId("editor").disabled = busy;
  }

  /* ---------- Briques de formulaire ---------- */

  /**
   * Champ relié à obj[key].
   * path : identifiant unique du champ ("regles.0.titre"), utilisé pour les erreurs et le focus.
   */
  function field(obj, key, path, label, opts = {}) {
    const id = `f-${path.replace(/\./g, "-")}`;
    const error = errors[path];
    const note = error || opts.hint;

    const input = h(opts.multiline ? "textarea" : "input", {
      id,
      class: "mc-input",
      type: opts.multiline ? null : opts.type || "text",
      inputmode: opts.port ? "numeric" : null,
      placeholder: opts.placeholder,
      autocomplete: "off",
      spellcheck: opts.multiline ? null : "false",
      "data-path": path,
      "aria-invalid": error ? "true" : null,
      "aria-describedby": note ? `${id}-note` : null,
    });
    input.value = obj[key] ?? "";

    const setValue = (value) => {
      // Les ports restent des nombres dans le JSON
      obj[key] = opts.port && /^\d+$/.test(value.trim()) ? Number(value) : value;
      if (opts.onchange) opts.onchange(value);
      updateState();
    };
    input.addEventListener("input", () => {
      setValue(input.value);
      if (picker && isHex(input.value)) picker.value = input.value.trim();
    });

    let picker = null;
    if (opts.color) {
      picker = h("input", { type: "color", class: "mc-color", "aria-label": `${label} : choisir` });
      picker.value = isHex(obj[key]) ? obj[key] : "#ffffff";
      picker.addEventListener("input", () => {
        input.value = picker.value;
        setValue(picker.value);
      });
    }

    return h("div", { class: `field ${opts.wide ? "field--wide" : ""}` },
      h("label", { class: "field__label", for: id }, label),
      picker ? h("div", { class: "field__row" }, picker, input) : input,
      note && h("span", { id: `${id}-note`, class: error ? "field__error" : "field__hint" }, note)
    );
  }

  /** Boutons monter / descendre / supprimer d'un élément de liste. */
  function tools(list, index, name, confirmDelete) {
    const move = (to) => {
      list.splice(to, 0, list.splice(index, 1)[0]);
      errors = {};
      renderEditor();
    };
    const remove = async () => {
      if (confirmDelete && !(await ask("Supprimer ?", `Supprimer ${name} ? Le site ne changera qu'après l'enregistrement.`, "Supprimer"))) return;
      list.splice(index, 1);
      errors = {};
      renderEditor();
    };
    const tool = (icon, label, onclick, disabled, variant) =>
      h("button", { type: "button", class: `mc-btn tool ${variant || ""}`, title: label, "aria-label": `${label} ${name}`, disabled, onclick }, icon);
    return h("div", { class: "tools" },
      tool("↑", "Monter", () => move(index - 1), index === 0),
      tool("↓", "Descendre", () => move(index + 1), index === list.length - 1),
      tool("✕", "Supprimer", remove, false, "mc-btn--red")
    );
  }

  function addButton(label, list, create, focusPath) {
    const onclick = () => {
      list.push(create());
      errors = {};
      renderEditor(focusPath(list.length - 1));
    };
    return h("button", { type: "button", class: "mc-btn add-btn", onclick }, `+ ${label}`);
  }

  /** Liste de panneaux : renderItem(élément, index, titre) renvoie { icon, body }. */
  function itemList(list, titleKey, fallback, emptyText, renderItem) {
    if (!list.length) return h("p", { class: "panel empty" }, emptyText);
    return h("ol", { class: "items" }, list.map((item, i) => {
      const name = item[titleKey] || fallback;
      const title = h("h2", { class: "item__title" }, name);
      const { icon, body } = renderItem(item, i, title);
      return h("li", { class: "panel" },
        h("div", { class: "item__head" },
          icon || h("span", { class: "item__num" }, `#${i + 1}`),
          title,
          tools(list, i, `« ${name} »`, true)),
        body);
    }));
  }

  /* ---------- Onglet Serveur ---------- */
  function renderServeur(d) {
    return [
      h("section", { class: "panel" },
        h("h2", { class: "panel__title" }, "Adresses du serveur"),
        h("div", { class: "fields fields--2" },
          field(d, "ipJava", "ipJava", "IP Java", { placeholder: "play.sparta.fr" }),
          field(d, "portJava", "portJava", "Port Java", { port: true, hint: "Par défaut : 25565" }),
          field(d, "ipBedrock", "ipBedrock", "IP Bedrock", { hint: "Souvent la même que l'IP Java" }),
          field(d, "portBedrock", "portBedrock", "Port Bedrock", { port: true, hint: "Par défaut : 19132" }))),
      h("section", { class: "panel" },
        h("h2", { class: "panel__title" }, "Liens"),
        h("div", { class: "fields fields--2" },
          field(d, "discord", "discord", "Lien Discord", { type: "url", placeholder: "https://discord.gg/…" }),
          field(d, "tebex", "tebex", "Lien Tebex", { type: "url", placeholder: "https://….tebex.io" }))),
      h("h2", { class: "panel__title" }, "Sites de vote"),
      itemList(d.sitesVote, "nom", "Nouveau site", "Aucun site de vote pour l'instant.", (site, i, title) => ({
        body: h("div", { class: "fields fields--2" },
          field(site, "nom", `sitesVote.${i}.nom`, "Nom du site", { onchange: (v) => { title.textContent = v || "Nouveau site"; } }),
          field(site, "lien", `sitesVote.${i}.lien`, "Lien de vote", { type: "url", placeholder: "https://…" })),
      })),
      addButton("Ajouter un site", d.sitesVote, () => ({ nom: "", lien: "" }), (i) => `sitesVote.${i}.nom`),
    ];
  }

  /* ---------- Onglet Règles ---------- */
  function renderRegles(d) {
    return [
      itemList(d.regles, "titre", "Nouvelle règle", "Aucune règle pour l'instant.", (regle, i, title) => ({
        body: h("div", { class: "fields" },
          field(regle, "titre", `regles.${i}.titre`, "Titre", { onchange: (v) => { title.textContent = v || "Nouvelle règle"; } }),
          field(regle, "description", `regles.${i}.description`, "Description", { multiline: true })),
      })),
      addButton("Ajouter une règle", d.regles, () => ({ titre: "", description: "" }), (i) => `regles.${i}.titre`),
    ];
  }

  /* ---------- Onglet Staff ---------- */
  const avatarUrl = (pseudo) => `https://mc-heads.net/avatar/${encodeURIComponent(pseudo.trim() || "MHF_Steve")}/64`;

  function renderStaff(d) {
    return [
      itemList(d.staff, "pseudo", "Nouveau membre", "Aucun membre pour l'instant.", (membre, i, title) => {
        const head = h("img", { src: avatarUrl(String(membre.pseudo || "")), alt: "", width: 64, height: 64 });
        let timer;
        return {
          icon: head,
          body: h("div", { class: "fields fields--2" },
            field(membre, "pseudo", `staff.${i}.pseudo`, "Pseudo Minecraft", {
              hint: "Pseudo Java exact, pour afficher la bonne tête",
              onchange: (v) => {
                title.textContent = v || "Nouveau membre";
                // On attend la fin de la frappe avant de charger la tête
                clearTimeout(timer);
                timer = setTimeout(() => { head.src = avatarUrl(v); }, 500);
              },
            }),
            field(membre, "role", `staff.${i}.role`, "Rôle", { placeholder: "Modérateur" })),
        };
      }),
      addButton("Ajouter un membre", d.staff, () => ({ pseudo: "", role: "" }), (i) => `staff.${i}.pseudo`),
    ];
  }

  /* ---------- Onglet Boutique ---------- */
  function renderBoutique(d) {
    return [
      itemList(d.rangs, "nom", "Nouveau rang", "Aucun rang pour l'instant.", (rang, i, title) => {
        const path = `rangs.${i}`;
        if (!Array.isArray(rang.avantages)) rang.avantages = [];
        const tint = (color) => title.style.setProperty("--rank-color", isHex(color) ? color : "#fff");
        title.classList.add("item__title--rank");
        tint(rang.couleur);

        const featured = h("input", { type: "checkbox" });
        featured.checked = Boolean(rang.miseEnAvant);
        featured.addEventListener("change", () => { rang.miseEnAvant = featured.checked; updateState(); });

        return {
          body: h("div", { class: "fields fields--2" },
            field(rang, "nom", `${path}.nom`, "Nom du rang", { onchange: (v) => { title.textContent = v || "Nouveau rang"; } }),
            field(rang, "prix", `${path}.prix`, "Prix", { placeholder: "9,99 €" }),
            field(rang, "couleur", `${path}.couleur`, "Couleur", { color: true, onchange: tint }),
            field(rang, "lien", `${path}.lien`, "Lien Tebex du rang (facultatif)", { type: "url", hint: "Vide = lien général de la boutique" }),
            h("label", { class: "check field--wide" }, featured, "Mettre en avant (badge « Populaire »)"),
            h("div", { class: "sub-group field--wide" },
              h("p", { class: "sub-group__title" }, "Avantages"),
              h("ul", { class: "sub-list" }, rang.avantages.map((avantage, j) =>
                h("li", null,
                  field(rang.avantages, j, `${path}.avantages.${j}`, `Avantage ${j + 1}`),
                  tools(rang.avantages, j, `l'avantage ${j + 1}`, false)))),
              addButton("Ajouter un avantage", rang.avantages, () => "", (j) => `${path}.avantages.${j}`))),
        };
      }),
      addButton("Ajouter un rang", d.rangs,
        () => ({ nom: "", prix: "", couleur: "#55ff55", avantages: [], miseEnAvant: false, lien: "" }),
        (i) => `rangs.${i}.nom`),
    ];
  }

  /* ==========================================================================
     Vérification de la saisie : chaque fonction renvoie { chemin: message }
     ========================================================================== */

  function isHex(value) { return /^#[0-9a-f]{6}$/i.test(String(value ?? "").trim()); }

  // Seuls les liens http(s) sont acceptés : ils sont affichés sur le site public
  function isUrl(value) {
    try { return /^https?:$/.test(new URL(value).protocol); } catch { return false; }
  }

  const REQUIRED = "Ce champ est obligatoire.";
  const BAD_URL = "Le lien doit commencer par https://";

  function requireAll(out, obj, prefix, keys) {
    keys.forEach((key) => { if (!String(obj[key] ?? "")) out[prefix + key] = REQUIRED; });
  }

  function validateServeur(d) {
    const out = {};
    requireAll(out, d, "", ["ipJava", "ipBedrock"]);
    ["ipJava", "ipBedrock"].forEach((key) => {
      if (d[key] && !/^[a-z0-9.-]+$/i.test(d[key])) out[key] = "Adresse invalide : mets seulement l'IP ou le domaine, sans port ni espace.";
    });
    ["portJava", "portBedrock"].forEach((key) => {
      if (!Number.isInteger(d[key]) || d[key] < 1 || d[key] > 65535) out[key] = "Le port doit être un nombre entre 1 et 65535.";
    });
    ["discord", "tebex"].forEach((key) => { if (!isUrl(d[key])) out[key] = BAD_URL; });
    d.sitesVote.forEach((site, i) => {
      requireAll(out, site, `sitesVote.${i}.`, ["nom"]);
      if (!isUrl(site.lien)) out[`sitesVote.${i}.lien`] = BAD_URL;
    });
    return out;
  }

  function validateRegles(d) {
    const out = {};
    d.regles.forEach((regle, i) => requireAll(out, regle, `regles.${i}.`, ["titre", "description"]));
    return out;
  }

  function validateStaff(d) {
    const out = {};
    d.staff.forEach((membre, i) => requireAll(out, membre, `staff.${i}.`, ["pseudo", "role"]));
    return out;
  }

  function validateBoutique(d) {
    const out = {};
    d.rangs.forEach((rang, i) => {
      const prefix = `rangs.${i}.`;
      requireAll(out, rang, prefix, ["nom", "prix"]);
      if (!isHex(rang.couleur)) out[`${prefix}couleur`] = "Couleur invalide. Exemple : #55ff55";
      if (rang.lien && !isUrl(rang.lien)) out[`${prefix}lien`] = BAD_URL;
      (rang.avantages || []).forEach((a, j) => { if (!a) out[`${prefix}avantages.${j}`] = "Complète ou supprime cet avantage."; });
    });
    return out;
  }

  /* ==========================================================================
     Enregistrement
     ========================================================================== */

  /** Copie des données sans espaces inutiles au début et à la fin des textes. */
  const cleanCopy = (data) =>
    JSON.parse(JSON.stringify(data), (key, value) => (typeof value === "string" ? value.trim() : value));

  async function save() {
    if (busy) return;
    const tab = current;
    const file = files[tab.id];
    file.data = cleanCopy(file.data);

    errors = tab.validate(file.data);
    const firstError = Object.keys(errors)[0];
    renderEditor(firstError);
    if (firstError) {
      toast("Corrige les champs en rouge avant d'enregistrer.", true);
      return;
    }
    if (!isDirty(tab)) return; // Seuls des espaces avaient changé

    busy = true;
    updateState();
    let failure = null;
    try {
      const result = await gh(`/repos/${REPO}/contents/data/${tab.id}.json`, {
        method: "PUT",
        body: JSON.stringify({
          message: `Admin: mise à jour ${tab.commit} (par ${user})`,
          content: encodeBase64(JSON.stringify(file.data, null, 2) + "\n"),
          sha: file.sha, // GitHub refuse l'écriture si le fichier a changé entre-temps
          branch: BRANCH,
        }),
      });
      file.sha = result.content.sha;
      file.saved = JSON.stringify(file.data);
    } catch (err) {
      failure = err;
    }
    busy = false;
    updateState();

    if (!failure) toast("Sauvegardé ! Le site sera mis à jour dans environ 1 minute.");
    else if (failure.status === 401) sessionExpired();
    else if (failure.status === 409) await resolveConflict(tab);
    else toast(explain(failure), true);
  }

  /** Quelqu'un d'autre a modifié le fichier : on n'écrase jamais son travail. */
  async function resolveConflict(tab) {
    const reload = await ask(
      "Fichier déjà modifié",
      `Quelqu'un a modifié « ${tab.label} » pendant que tu travaillais. Recharge la dernière version, puis refais tes changements. ` +
        "Si tu veux d'abord les noter, choisis « Pas maintenant ».",
      "Recharger",
      "Pas maintenant"
    );
    if (!reload) return;
    try {
      await loadFile(tab);
      errors = {};
      renderEditor();
      toast("Dernière version chargée.");
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else toast(explain(err), true);
    }
  }

  async function revert() {
    if (!(await ask("Annuler les modifications ?", `Les changements non enregistrés de « ${current.label} » seront perdus.`, "Tout annuler", "Retour"))) return;
    files[current.id].data = JSON.parse(files[current.id].saved);
    errors = {};
    renderEditor();
  }

  /* ==========================================================================
     Messages
     ========================================================================== */

  let toastTimer;
  function toast(message, isError = false) {
    const el = byId("toast");
    el.textContent = message;
    el.classList.toggle("toast--error", isError);
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 6000);
  }

  /** Demande une confirmation. Échap = annuler. */
  function ask(title, text, okLabel, cancelLabel = "Annuler") {
    const dialog = byId("dialog");
    byId("dialog-title").textContent = title;
    byId("dialog-text").textContent = text;
    byId("dialog-ok").textContent = okLabel;
    byId("dialog-cancel").textContent = cancelLabel;
    dialog.returnValue = "";
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "ok"), { once: true });
    });
  }

  /* ---------- Lancement ---------- */
  byId("dialog-ok").addEventListener("click", () => byId("dialog").close("ok"));
  byId("dialog-cancel").addEventListener("click", () => byId("dialog").close(""));
  byId("save").addEventListener("click", save);
  byId("revert").addEventListener("click", revert);
  byId("logout").addEventListener("click", logout);

  // Avertit avant de quitter la page avec des modifications non enregistrées
  window.addEventListener("beforeunload", (e) => {
    if (!anyDirty()) return;
    e.preventDefault();
    e.returnValue = ""; // Nécessaire pour certains navigateurs
  });

  if (token) start();
  else showLogin();
})();
