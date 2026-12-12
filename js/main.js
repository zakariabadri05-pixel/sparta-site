/* ==========================================================================
   SPARTA — Script principal
   Lit window.SPARTA_CONFIG (config.js) et remplit la page :
   - textes simples (data-cfg), liens (data-link), IP (data-ip)
   - sections dynamiques : modes, règles, staff, rangs, vote
   - statut live du serveur via api.mcsrvstat.us
   - copie de l'IP, menu mobile, animations d'apparition
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.SPARTA_CONFIG;
  if (!CFG) {
    console.error("config.js introuvable : vérifie qu'il est chargé avant main.js");
    return;
  }

  /* ---------- Utilitaires ---------- */

  /** Échappe le HTML pour insérer du texte de la config en toute sécurité. */
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /** Lit une valeur imbriquée : get(CFG, "server.ip") */
  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Adresses de connexion ---------- */
  const { ip, javaPort, bedrockPort } = CFG.server;
  // En Java, le port 25565 est implicite : on ne l'affiche dans l'adresse que s'il est différent.
  const javaAddress = Number(javaPort) === 25565 ? ip : `${ip}:${javaPort}`;
  const bedrockAddress = ip; // En Bedrock, l'adresse et le port se saisissent dans deux champs séparés.

  const ADDRESSES = { java: javaAddress, bedrock: bedrockAddress };

  /* ---------- 1. Textes, liens et IP simples ---------- */
  function fillStatic() {
    $$("[data-cfg]").forEach((el) => {
      const v = get(CFG, el.dataset.cfg);
      if (v !== undefined) el.textContent = v;
    });

    $$("[data-link]").forEach((el) => {
      const url = CFG.links[el.dataset.link];
      if (url) el.href = url;
    });

    $$("[data-ip]").forEach((el) => {
      el.textContent = ADDRESSES[el.dataset.ip];
    });

    $("#year").textContent = new Date().getFullYear();
    document.title = `${CFG.server.name} — Serveur Minecraft Java & Bedrock`;
  }

  /* ---------- 2. Sections dynamiques ---------- */
  function renderModes() {
    $("#modes-list").innerHTML = CFG.gameModes
      .map(
        (m) => `
        <article class="card panel reveal">
          <div class="card__icon" aria-hidden="true">${esc(m.icon)}</div>
          <h3 class="card__title">${esc(m.name)}</h3>
          <p>${esc(m.description)}</p>
        </article>`
      )
      .join("");
  }

  function renderRules() {
    $("#rules-list").innerHTML = CFG.rules
      .map((r) => `<li class="reveal"><strong>${esc(r.title)}</strong><span>${esc(r.text)}</span></li>`)
      .join("");
  }

  function renderStaff() {
    $("#staff-list").innerHTML = CFG.staff
      .map(
        (s) => `
        <article class="staff-card panel reveal">
          <img src="https://mc-heads.net/avatar/${encodeURIComponent(s.pseudo)}/96"
               alt="Tête du skin de ${esc(s.pseudo)}" width="96" height="96" loading="lazy" />
          <h3 class="staff-card__name">${esc(s.pseudo)}</h3>
          <p class="staff-card__role">${esc(s.role)}</p>
        </article>`
      )
      .join("");
  }

  function renderRanks() {
    $("#ranks-list").innerHTML = CFG.ranks
      .map(
        (r) => `
        <article class="rank-card panel reveal${r.featured ? " rank-card--featured" : ""}" style="--rank-color:${esc(r.color || "#fff")}">
          ${r.featured ? '<span class="rank-card__badge">Populaire</span>' : ""}
          <h3 class="rank-card__name">${esc(r.name)}</h3>
          <p class="rank-card__price">${esc(r.price)}</p>
          <ul class="rank-card__perks">${r.perks.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
          <a class="mc-btn mc-btn--green" href="${esc(r.url || CFG.links.store)}" target="_blank" rel="noopener">Acheter</a>
        </article>`
      )
      .join("");
  }

  function renderVote() {
    $("#vote-list").innerHTML = CFG.voteSites
      .map(
        (v, i) => `
        <li>
          <span class="vote__num">#${i + 1}</span>
          <span class="vote__name">${esc(v.name)}</span>
          <a class="mc-btn mc-btn--small mc-btn--green" href="${esc(v.url)}" target="_blank" rel="noopener">Voter</a>
        </li>`
      )
      .join("");
    $("#vote-intro").textContent = CFG.voteRewards.intro;
    $("#vote-rewards").innerHTML = CFG.voteRewards.rewards.map((r) => `<li>${esc(r)}</li>`).join("");
  }

  /* ---------- 3. Statut live (api.mcsrvstat.us) ---------- */
  const STATUS_URLS = {
    java: `https://api.mcsrvstat.us/3/${encodeURIComponent(javaAddress)}`,
    bedrock: `https://api.mcsrvstat.us/bedrock/3/${encodeURIComponent(`${ip}:${bedrockPort}`)}`,
  };

  /** Met à jour le badge et le nombre de joueurs d'une édition. */
  function setStatus(edition, state, players) {
    const badge = $(`[data-status="${edition}"]`);
    const playersEl = $(`[data-players="${edition}"]`);
    badge.classList.remove("is-online", "is-offline", "is-unknown");

    if (state === "online") {
      badge.classList.add("is-online");
      $(".status__text", badge).textContent = "En ligne";
      const n = players?.online ?? 0;
      const max = players?.max ? ` / ${players.max}` : "";
      playersEl.textContent = `${n}${max} joueur${n > 1 ? "s" : ""} connecté${n > 1 ? "s" : ""}`;
    } else if (state === "offline") {
      badge.classList.add("is-offline");
      $(".status__text", badge).textContent = "Hors ligne";
      playersEl.textContent = "Serveur injoignable";
    } else {
      badge.classList.add("is-unknown");
      $(".status__text", badge).textContent = "Inconnu";
      playersEl.textContent = "Statut indisponible";
    }
  }

  async function fetchStatus(edition) {
    try {
      const res = await fetch(STATUS_URLS[edition], { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStatus(edition, data.online ? "online" : "offline", data.players);
    } catch (err) {
      console.warn(`Statut ${edition} indisponible :`, err);
      setStatus(edition, "unknown");
    }
  }

  function startStatusLoop() {
    const refresh = () => {
      fetchStatus("java");
      fetchStatus("bedrock");
    };
    refresh();
    const seconds = Math.max(30, Number(CFG.server.statusRefreshSeconds) || 60);
    setInterval(refresh, seconds * 1000);
  }

  /* ---------- 4. Copier l'IP ---------- */
  let toastTimer;
  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2500);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Repli pour les navigateurs anciens / contexte non sécurisé
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  }

  function initCopyButtons() {
    $$("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const edition = btn.dataset.copy;
        await copyText(ADDRESSES[edition]);
        showToast(
          edition === "bedrock"
            ? `IP Bedrock copiée ! Port : ${bedrockPort}`
            : "IP Java copiée ! À toi de jouer."
        );
        btn.textContent = "Copiée ✔";
        setTimeout(() => (btn.textContent = "Copier l'IP"), 2000);
      });
    });
  }

  /* ---------- 5. Menu mobile ---------- */
  function initBurger() {
    const burger = $("#burger");
    const nav = $("#nav-links");
    const close = () => {
      nav.classList.remove("is-open");
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    };
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
    });
    // Ferme le menu après un clic sur un lien
    $$("a", nav).forEach((a) => a.addEventListener("click", close));
  }

  /* ---------- 6. Animations d'apparition au scroll ---------- */
  function initReveal() {
    const items = $$(".reveal, .section__title");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Lancement ---------- */
  fillStatic();
  renderModes();
  renderRules();
  renderStaff();
  renderRanks();
  renderVote();
  initCopyButtons();
  initBurger();
  initReveal();
  startStatusLoop();
})();
