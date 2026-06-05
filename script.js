(function () {
  const byId = (id) => document.getElementById(id);
  const formatCm = (height) => Number.parseInt(height, 10) || 0;
  const favoriteKey = "wc26-favorites";

  const getFavorites = () => JSON.parse(localStorage.getItem(favoriteKey) || "[]");
  const setFavorites = (ids) => localStorage.setItem(favoriteKey, JSON.stringify(ids));
  const findPlayer = (value) => players.find((p) => p.name.toLowerCase() === String(value).toLowerCase() || p.id === Number(value));

  function initNav() {
    const toggle = document.querySelector(".nav-toggle");
    const links = document.querySelector("[data-nav-links]");
    if (!toggle || !links) return;
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  function initBackToTop() {
    const button = document.querySelector(".back-to-top");
    if (!button) return;
    window.addEventListener("scroll", () => button.classList.toggle("visible", window.scrollY > 500));
    button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  function initReveals() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add("is-visible"));
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((item) => observer.observe(item));
  }

  function playerCard(player, compact = false) {
    const favs = getFavorites();
    const selected = favs.includes(player.id);
    return `
      <article class="player-card ${compact ? "small-card" : ""}">
        <button class="favorite-btn ${selected ? "selected" : ""}" data-favorite="${player.id}" aria-label="Toggle ${player.name} favorite">★</button>
        <img src="${player.photo}" alt="${player.name}" loading="lazy">
        <div class="card-body">
          <div class="player-title">
            <h3>${player.name}</h3>
            <span>${player.flag} ${player.country}</span>
          </div>
          <div class="meta-grid">
            <span>${player.position}</span><span>${player.club}</span>
            <span>Age ${player.age}</span><span>${player.goals}G / ${player.assists}A</span>
          </div>
          <a class="button" href="player.html?id=${player.id}">View Profile</a>
        </div>
      </article>`;
  }

  function populateFilters() {
    const sets = {
      countryFilter: [...new Set(players.map((p) => p.country))],
      positionFilter: [...new Set(players.map((p) => p.position))],
      clubFilter: [...new Set(players.map((p) => p.club))]
    };
    Object.entries(sets).forEach(([id, values]) => {
      const select = byId(id);
      if (!select) return;
      values.sort().forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.append(option);
      });
    });
  }

  function initHome() {
    const grid = byId("playerGrid");
    if (!grid) return;
    const search = byId("globalSearch");
    const resultCount = byId("resultCount");
    const empty = byId("emptyState");
    const skeleton = byId("skeletonGrid");
    const filters = ["countryFilter", "positionFilter", "clubFilter", "sortSelect"].map(byId).filter(Boolean);

    populateFilters();
    skeleton.innerHTML = Array.from({ length: 8 }, () => "<div class='skeleton-card'></div>").join("");
    setTimeout(() => {
      skeleton.hidden = true;
      renderPlayers();
    }, 450);

    function renderPlayers() {
      const term = search.value.trim().toLowerCase();
      let list = players.filter((p) => {
        const haystack = `${p.name} ${p.country} ${p.club} ${p.position}`.toLowerCase();
        return haystack.includes(term)
          && (!byId("countryFilter").value || p.country === byId("countryFilter").value)
          && (!byId("positionFilter").value || p.position === byId("positionFilter").value)
          && (!byId("clubFilter").value || p.club === byId("clubFilter").value);
      });
      const sort = byId("sortSelect").value;
      list.sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : (sort === "height" ? formatCm(b.height) - formatCm(a.height) : b[sort] - a[sort]));
      grid.innerHTML = list.map((p) => playerCard(p)).join("");
      resultCount.textContent = `${list.length} players shown`;
      empty.hidden = list.length > 0;
      bindFavoriteButtons();
    }

    search.addEventListener("input", renderPlayers);
    filters.forEach((filter) => filter.addEventListener("change", renderPlayers));
    animateCounters();
    renderFavorites();
  }

  function animateCounters() {
    const ages = players.map((p) => p.age).filter((age) => age > 0);
    const heights = players.map((p) => formatCm(p.height)).filter((height) => height > 0);
    const stats = {
      players: players.length,
      nations: new Set(players.map((p) => p.country)).size,
      age: ages.length ? Math.round(ages.reduce((sum, age) => sum + age, 0) / ages.length) : "N/A",
      height: heights.length ? Math.round(heights.reduce((sum, height) => sum + height, 0) / heights.length) : "N/A",
      goals: (players.reduce((sum, p) => sum + p.goals, 0) / players.length).toFixed(1)
    };
    Object.entries(stats).forEach(([key, value]) => {
      const el = document.querySelector(`[data-counter="${key}"]`);
      if (!el) return;
      const end = Number(value);
      if (Number.isNaN(end)) {
        el.textContent = value;
        return;
      }
      let frame = 0;
      const tick = () => {
        frame += 1;
        const next = Math.min(end, end * (frame / 44));
        el.textContent = key === "goals" ? next.toFixed(1) : Math.round(next);
        if (frame < 44) requestAnimationFrame(tick);
      };
      tick();
    });
  }

  function bindFavoriteButtons() {
    document.querySelectorAll("[data-favorite]").forEach((button) => {
      if (button.dataset.bound === "true") return;
      button.dataset.bound = "true";
      button.addEventListener("click", () => {
        const id = Number(button.dataset.favorite);
        const favs = getFavorites();
        const next = favs.includes(id) ? favs.filter((item) => item !== id) : [...favs, id];
        setFavorites(next);
        document.querySelectorAll(`[data-favorite="${id}"]`).forEach((el) => el.classList.toggle("selected", next.includes(id)));
        renderFavorites();
      });
    });
  }

  function renderFavorites() {
    const grid = byId("favoritesGrid");
    const empty = byId("favoritesEmpty");
    if (!grid) return;
    const favorites = players.filter((p) => getFavorites().includes(p.id));
    grid.innerHTML = favorites.map((p) => playerCard(p, true)).join("");
    empty.hidden = favorites.length > 0;
    bindFavoriteButtons();
  }

  function initProfile() {
    const root = byId("profileRoot");
    if (!root) return;
    const id = new URLSearchParams(location.search).get("id") || 1;
    const player = players.find((p) => p.id === Number(id)) || players[0];
    const info = ["fullName", "dateOfBirth", "age", "nationality", "height", "weight", "preferredFoot", "position", "club", "shirtNumber"];
    const statRows = [["Goals", player.goals], ["Assists", player.assists], ["Matches", player.matches], ["Minutes Played", player.minutes], ["Shots", player.shots], ["Pass Accuracy", `${player.passAccuracy}%`], ["Dribbles", player.dribbles], ["Tackles", player.tackles], ["Yellow Cards", player.yellowCards], ["Red Cards", player.redCards]];
    root.innerHTML = `
      <section class="profile-hero reveal">
        <img src="${player.photo}" alt="${player.name}">
        <div>
          <p class="eyebrow">${player.flag} ${player.country}</p>
          <h1>${player.name}</h1>
          <div class="profile-tags"><span>${player.position}</span><span>${player.club}</span><span>No. ${player.shirtNumber}</span><span>Age ${player.age}</span></div>
        </div>
      </section>
      <section class="profile-grid section reveal">
        <article class="panel"><h2>Player Information</h2><div class="detail-list">${info.map((key) => `<p><span>${labelize(key)}</span><strong>${player[key]}</strong></p>`).join("")}</div></article>
        <article class="panel"><h2>Tournament Stats</h2><div class="stat-list">${statRows.map(([label, value]) => `<p><span>${label}</span><strong>${value}</strong></p>`).join("")}</div></article>
        <article class="panel wide"><h2>Performance Visualization</h2>${Object.entries(player.stats).map(([key, value]) => progressBar(labelize(key), value)).join("")}</article>
      </section>`;
    setTimeout(() => document.querySelectorAll(".bar-fill").forEach((bar) => bar.style.width = bar.dataset.value + "%"), 150);
    initReveals();
  }

  function labelize(value) {
    return value.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
  }

  function progressBar(label, value) {
    return `<div class="progress-row"><div><span>${label}</span><strong>${value}</strong></div><div class="bar"><span class="bar-fill" data-value="${value}"></span></div></div>`;
  }

  function initCompare() {
    const inputA = byId("compareA");
    if (!inputA) return;
    const inputB = byId("compareB");
    const options = byId("playerOptions");
    options.innerHTML = players.map((p) => `<option value="${p.name}"></option>`).join("");
    inputA.value = players[0].name;
    inputB.value = players[3].name;
    const render = () => {
      const a = findPlayer(inputA.value) || players[0];
      const b = findPlayer(inputB.value) || players[3];
      byId("compareCardA").innerHTML = playerCard(a, true);
      byId("compareCardB").innerHTML = playerCard(b, true);
      const rows = [
        ["Age", a.age, b.age, "low"], ["Height", formatCm(a.height), formatCm(b.height), "high"], ["Weight", Number.parseInt(a.weight, 10), Number.parseInt(b.weight, 10), "high"],
        ["Goals", a.goals, b.goals, "high"], ["Assists", a.assists, b.assists, "high"], ["Matches", a.matches, b.matches, "high"], ["Pass Accuracy", a.passAccuracy, b.passAccuracy, "high"],
        ["Speed", a.stats.speed, b.stats.speed, "high"], ["Shooting", a.stats.shooting, b.stats.shooting, "high"], ["Dribbling", a.stats.dribbling, b.stats.dribbling, "high"], ["Defending", a.stats.defending, b.stats.defending, "high"], ["Physicality", a.stats.physicality, b.stats.physicality, "high"]
      ];
      byId("comparisonTable").innerHTML = rows.map(([label, left, right, mode]) => {
        const leftWins = mode === "low" ? left < right : left > right;
        const rightWins = mode === "low" ? right < left : right > left;
        return `<div class="compare-row"><strong class="${leftWins ? "winner" : ""}">${left}</strong><span>${label}</span><strong class="${rightWins ? "winner" : ""}">${right}</strong></div>`;
      }).join("");
      bindFavoriteButtons();
    };
    inputA.addEventListener("input", render);
    inputB.addEventListener("input", render);
    render();
  }

  initNav();
  initBackToTop();
  initReveals();
  initHome();
  initProfile();
  initCompare();
})();
