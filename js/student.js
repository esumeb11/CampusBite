/* Inline icons so the toggle works even if the icon CDN is blocked. */
const THEME_ICONS = {
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
};

const Student = {
  view: "home",
  cat: "All",
  q: "",
  lastOrderId: null,
  trackId: null,
  currentCafe: null,

  boot() {
    const cafeId = new URLSearchParams(location.search).get("cafe");
    if (cafeId) {
      const accounts = (() => { try { return JSON.parse(localStorage.getItem("campusbite_cafeteria_accounts") || "[]"); } catch { return []; } })();
      let cafe = accounts.find(a => String(a.id) === String(cafeId) && a.active === true);
      // QR links carry a public profile snapshot so the QR can open on another device
      // even in this localStorage-only demo. It contains no manager credentials.
      if (!cafe) {
        try {
          const encodedProfile = new URLSearchParams(location.search).get("cafeInfo");
          const profile = encodedProfile ? JSON.parse(encodedProfile) : null;
          if (profile && String(profile.id) === String(cafeId) && profile.active !== false) cafe = profile;
        } catch {}
      }
      if (!cafe) {
        document.querySelector(".s-brand").textContent = "CampusBite · Cafeteria unavailable";
        document.querySelectorAll(".s-view").forEach(v => v.innerHTML = '<section class="section"><h2>Cafeteria unavailable</h2><p>This cafeteria link is invalid or its account is inactive. Please ask the cafeteria for an updated QR code.</p></section>');
        return;
      }
      this.currentCafe = cafe;
      document.querySelector(".s-brand").textContent = `CampusBite · ${cafe.name}`;
      document.title = `CampusBite — ${cafe.name}`;
      const directoryLink = document.querySelector('[data-sview="directory"]');
      if (directoryLink) directoryLink.textContent = 'Other cafés';
    } else {
      this.currentCafe = null;
    }
    seedIfNeeded();
    this.cart = Store.get().cart || [];
    applyTheme(this.savedTheme() || Store.get().settings.theme);
    this.bindThemeToggle();
    this.renderChrome();
    this.show("home");
    document.getElementById("cart-fab").onclick = () => this.openCart();
    document.getElementById("overlay").onclick = () => this.closeCart();
    document.getElementById("close-cart").onclick = () => this.closeCart();
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeCart();
    });
    document.body.addEventListener("click", (e) => {
      const a = e.target.closest("[data-sview]");
      if (!a) return;
      e.preventDefault();
      this.show(a.dataset.sview);
    });
    if (window.lucide) lucide.createIcons();
  },

  renderChrome() {
    const count = this.qty();
    document.getElementById("cart-count").textContent = count;
    const label = document.getElementById("cart-item-count");
    if (label) label.textContent = `${count} ${count === 1 ? "item" : "items"}`;
  },

  qty() {
    return this.cart.reduce((s, i) => s + i.qty, 0);
  },

  persistCart() {
    Store.patch((d) => {
      d.cart = this.cart;
    });
    this.renderChrome();
  },

  show(name) {
    this.view = name;
    document.querySelectorAll(".s-view").forEach((v) => v.classList.remove("active"));
    const el = document.getElementById(`view-${name}`);
    el.classList.add("active");
    document.querySelectorAll(".s-nav a").forEach((a) => a.classList.toggle("active", a.dataset.sview === name));
    if (name === "directory") this.renderDirectory();
    if (name === "home") this.renderHome();
    if (name === "menu") this.renderMenu();
    if (name === "orders") this.renderOrders();
    if (name === "checkout") this.renderCheckout();
    if (name === "track") this.renderTrack();
    if (window.lucide) lucide.createIcons();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  renderDirectory() {
    const accounts = (() => { try { return JSON.parse(localStorage.getItem("campusbite_cafeteria_accounts") || "[]"); } catch { return []; } })().filter(a => a.active);
    const safe = value => String(value || "").replace(/[&<>\"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;","'":"&#39;"}[ch]));
    const root = document.getElementById("view-directory");
    root.innerHTML = `<section class="section cafe-directory-section">
      <div class="cafe-directory-head"><p class="eyebrow">CAMPUS FOOD SPOTS</p><h1>Choose your cafeteria</h1><p>Open the menu for the café you want. Each QR code opens directly to its own cafeteria.</p></div>
      <div class="cafe-directory-grid">${accounts.length ? accounts.map(c => `<article class="cafe-directory-card"><div class="cafe-directory-icon">☕</div><h2>${safe(c.name)}</h2><p class="cafe-directory-description">${safe(c.description || "Browse this cafeteria’s menu and order for pickup.")}</p><div class="cafe-directory-meta">${c.location ? `<span>📍 ${safe(c.location)}</span>` : ""}${c.hours ? `<span>🕒 ${safe(c.hours)}</span>` : ""}${c.contact ? `<span>☎ ${safe(c.contact)}</span>` : ""}</div><a class="btn btn-primary cafe-open-link" href="student.html?cafe=${encodeURIComponent(c.id)}">Open cafeteria menu <span>→</span></a></article>`).join("") : `<div class="empty cafe-directory-empty">No active cafeterias have been added yet.</div>`}</div>
    </section>`;
  },

  foods() {
    return Store.get().menu.filter((m) => m.available);
  },

  savedTheme() {
    try { const t = localStorage.getItem("campusbite_student_theme"); return t === "light" || t === "dark" ? t : null; } catch { return null; }
  },

  bindThemeToggle() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const paint = () => {
      const light = document.documentElement.getAttribute("data-theme") === "light";
      btn.setAttribute("aria-label", light ? "Switch to night mode" : "Switch to light mode");
      btn.title = light ? "Night mode" : "Light mode";
      btn.innerHTML = light ? THEME_ICONS.moon : THEME_ICONS.sun;
    };
    btn.onclick = () => {
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try { localStorage.setItem("campusbite_student_theme", next); } catch {}
      paint();
    };
    paint();
  },

  escapeCafeText(value) {
    return String(value || "").replace(/[&<>\"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;","'":"&#39;"}[ch]));
  },

  /* Foods of one cafeteria (read-only on Discover; ordering happens inside the cafeteria). */
  cafeFoods(id) {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(`campusbite_cafe_data_${id}`) || "null"); } catch {}
    // A cafeteria nobody has opened yet starts with the sample menu, so show that.
    if (!data || !data.menu || !data.menu.length) data = buildSeed();
    return (data.menu || []).filter((m) => m.available).sort((x, y) => (y.popularity || 0) - (x.popularity || 0));
  },

  renderHome() {
    if (this.currentCafe) this.renderCafeHome();
    else this.renderDiscover();
  },

  /* A cafeteria's own page (opened from its QR or link): hero with its name, specials, popular, recent. */
  renderCafeHome() {
    const cafe = this.currentCafe;
    const e = (v) => this.escapeCafeText(v);
    const foods = this.foods();
    const featured = foods.slice().sort((a, b) => b.popularity - a.popularity);
    const recent = foods.slice(-4).reverse();
    document.getElementById("view-home").innerHTML = `
      <section class="hero">
        <img class="bg" src="images/esu.png" alt="Ethiopian traditional food served on injera">
        <div class="hero-copy">
          <h1 class="hero-cafe-name">${e(cafe.name)}</h1>
          <p>${e(cafe.description || "Welcome! Browse the menu and place an order for pickup.")}</p>
          <div class="hero-meta">${cafe.location ? `<span>📍 ${e(cafe.location)}</span>` : ""}${cafe.hours ? `<span>🕒 ${e(cafe.hours)}</span>` : ""}${cafe.contact ? `<span>☎ ${e(cafe.contact)}</span>` : ""}</div>
          <div class="hero-actions">
            <div class="s-search">
              <i data-lucide="search"></i>
              <input id="hero-q" placeholder="Search firfir, shiro, macchiato…">
            </div>
            <button class="btn btn-primary" id="browse" type="button">Browse menu</button>
            <a class="btn btn-ghost hero-all" href="student.html">All cafeterias</a>
          </div>
        </div>
      </section>
      <section class="section">
        <h2>Today’s specials</h2>
        <p style="color:var(--text-2);margin-top:0">Kitchen picks with the shortest wait.</p>
        <div class="specials">
          ${featured.slice(0, 2).map((m) => `<article class="feature">
              <img src="${e(m.image)}" alt="${e(m.name)}">
              <div class="cap"><h3>${e(m.name)}</h3><p>${e(m.description)}</p><button class="btn btn-primary" data-add="${m.id}">Add · ${money(m.price)}</button></div>
            </article>`).join("")}
        </div>
      </section>
      <section class="section">
        <h2>Popular right now</h2>
        <div class="menu-grid">${featured.slice(0, 6).map((m) => this.card(m)).join("")}</div>
      </section>
      <section class="section">
        <h2>Recently added</h2>
        <div class="menu-grid">${recent.map((m) => this.card(m)).join("")}</div>
      </section>`;
    document.getElementById("browse").onclick = () => this.show("menu");
    document.getElementById("hero-q").onkeydown = (ev) => {
      if (ev.key === "Enter") { this.q = ev.target.value; this.show("menu"); }
    };
    this.bindCards(document.getElementById("view-home"));
  },

  /* Discover (no cafeteria chosen): the hero plus every cafeteria with its foods. */
  renderDiscover() {
    document.getElementById("view-home").innerHTML = `
      <section class="hero">
        <img class="bg" src="images/esu.png" alt="Ethiopian traditional food served on injera">
        <div class="hero-copy">
          <h1>Good food.<br>Better campus days.</h1>
          <p>Your campus favorites, ready when you are.</p>
          <div class="hero-actions">
            <div class="s-search">
              <i data-lucide="search"></i>
              <input id="hero-q" placeholder="Search firfir, shiro, macchiato…">
            </div>
            <button class="btn btn-primary" id="browse" type="button">Browse menu</button>
            <button class="btn btn-ghost hero-all" id="choose-cafe" type="button">Choose cafeteria</button>
          </div>
        </div>
      </section>
      <section class="section" id="disc-list">
        <div id="disc-results"></div>
      </section>`;
    this.paintDiscover("");
    document.getElementById("browse").onclick = () => document.getElementById("disc-list").scrollIntoView({ behavior: "smooth" });
    document.getElementById("choose-cafe").onclick = () => this.show("directory");
    const q = document.getElementById("hero-q");
    q.oninput = () => this.paintDiscover(q.value);
    q.onkeydown = (ev) => { if (ev.key === "Enter") document.getElementById("disc-list").scrollIntoView({ behavior: "smooth" }); };
    if (window.lucide) lucide.createIcons();
  },

  /* Cafeteria rows, each with its foods (photo, name, price). Filters by the hero search box. */
  paintDiscover(query) {
    const e = (v) => this.escapeCafeText(v);
    const term = String(query || "").trim().toLowerCase();
    let cafes = (() => { try { return JSON.parse(localStorage.getItem("campusbite_cafeteria_accounts") || "[]"); } catch { return []; } })().filter((a) => a.active === true);
    if (this.currentCafe && !cafes.some((c) => String(c.id) === String(this.currentCafe.id))) cafes = [this.currentCafe, ...cafes];
    const rows = cafes.map((c) => {
      const all = this.cafeFoods(c.id);
      const nameHit = term && String(c.name || "").toLowerCase().includes(term);
      const foods = term && !nameHit ? all.filter((m) => `${m.name} ${m.category}`.toLowerCase().includes(term)) : all;
      if (term && !foods.length) return "";
      const shown = foods.slice(0, 10);
      const rest = foods.length - shown.length;
      const link = `student.html?cafe=${encodeURIComponent(c.id)}`;
      const tiles = shown.map((m) => `<a class="disc-food" href="${link}" title="Open ${e(c.name)} to order">
          <img src="${e(m.image)}" alt="${e(m.name)}" loading="lazy" onerror="this.style.visibility='hidden'">
          <span class="disc-price">${money(m.price)}</span>
          <div class="disc-food-body"><strong>${e(m.name)}</strong><p>${e(m.description || "")}</p></div>
        </a>`).join("");
      return `<article class="disc-cafe">
        <div class="disc-cafe-head">
          <div>
            <h3>${e(c.name)}</h3>
            <p>${[c.location ? `📍 ${e(c.location)}` : "", c.hours ? `🕒 ${e(c.hours)}` : ""].filter(Boolean).join(" · ") || "&nbsp;"}</p>
          </div>
          <span class="disc-count"><strong>${all.length}</strong> ${all.length === 1 ? "food" : "foods"}</span>
          <a class="btn btn-primary btn-sm" href="${link}">Open cafeteria <span aria-hidden="true">→</span></a>
        </div>
        <div class="disc-foods">${tiles || '<div class="empty">No foods added yet.</div>'}${rest > 0 ? `<a class="disc-food disc-more" href="${link}"><strong>+${rest} more</strong><span>See full menu →</span></a>` : ""}</div>
      </article>`;
    }).join("");
    document.getElementById("disc-results").innerHTML = rows || `<div class="empty">${term ? "No cafeteria or food matches your search." : "No active cafeterias have been added yet."}</div>`;
  },

  card(m) {
    return `<article class="meal">
      <img src="${m.image}" alt="${m.name}">
      <div class="pad">
        <h3>${m.name}</h3>
        <p>${m.description}</p>
        <div class="meal-meta">
          <strong>${money(m.price)}</strong>
          <span style="color:var(--text-3);font-size:12px">${m.rating} · ${m.prep} min</span>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:12px" data-add="${m.id}">Add to tray</button>
      </div>
    </article>`;
  },

  renderMenu() {
    const cafe = this.currentCafe;
    if (!cafe) {
      document.getElementById("view-menu").innerHTML = `<section class="section"><h2>Choose a cafeteria first</h2>
        <p style="color:var(--text-2)">Each cafeteria has its own menu and gets its own orders. Pick one from Discover, or scan its QR code.</p>
        <button class="btn btn-primary" id="goto-discover" type="button">See cafeterias</button></section>`;
      document.getElementById("goto-discover").onclick = () => this.show("home");
      return;
    }
    const cats = ["All", ...Store.get().categories.map((c) => c.name)];
    const foods = this.foods().filter((m) => {
      const okC = this.cat === "All" || m.category === this.cat;
      const okQ = `${m.name} ${m.description}`.toLowerCase().includes(this.q.toLowerCase());
      return okC && okQ;
    });
    document.getElementById("view-menu").innerHTML = `
      <section class="section">
        <h2>The board</h2>
        <p style="color:var(--text-2)">Filter by service, then add to your tray.</p>
        <input class="input" id="menu-search" placeholder="Search food" value="${this.q}" style="max-width:360px;margin:12px 0">
        <div class="cats">${cats
          .map((c) => `<button class="chip ${c === this.cat ? "active" : ""}" data-cat="${c}">${c}</button>`)
          .join("")}</div>
        <div class="menu-grid">${foods.map((m) => this.card(m)).join("") || "<div class='empty'>Nothing matches.</div>"}</div>
      </section>`;
    document.getElementById("menu-search").oninput = (e) => {
      this.q = e.target.value;
      this.renderMenu();
      const el = document.getElementById("menu-search");
      el.focus();
      el.setSelectionRange(this.q.length, this.q.length);
    };
    document.querySelector(".cats").onclick = (e) => {
      const b = e.target.closest("[data-cat]");
      if (!b) return;
      this.cat = b.dataset.cat;
      this.renderMenu();
    };
    this.bindCards(document.getElementById("view-menu"));
  },

  bindCards(root) {
    root.querySelectorAll("[data-add]").forEach((btn) => {
      btn.onclick = () => this.add(btn.dataset.add);
    });
  },

  add(id) {
    if (!this.currentCafe) return;
    const food = Store.get().menu.find((m) => m.id === id);
    const line = this.cart.find((c) => c.id === id);
    if (line) line.qty += 1;
    else this.cart.push({ id: food.id, name: food.name, price: food.price, image: food.image, qty: 1 });
    this.persistCart();
    this.renderCart();
    document.getElementById("cart-panel").classList.add("open");
    document.getElementById("overlay").classList.add("open");
  },

  openCart() {
    this.renderCart();
    document.getElementById("cart-panel").classList.add("open");
    document.getElementById("overlay").classList.add("open");
  },

  closeCart() {
    document.getElementById("cart-panel").classList.remove("open");
    document.getElementById("overlay").classList.remove("open");
  },

  renderCart() {
    const sub = this.cart.reduce((s, i) => s + i.price * i.qty, 0);
    document.getElementById("cart-body").innerHTML = this.cart.length
      ? this.cart
          .map(
            (i) => `<div class="cart-line">
              <img src="${i.image}" alt="">
              <div>
                <strong>${i.name}</strong>
                <div class="qty">
                  <button data-q="${i.id}" data-d="-1">−</button>
                  <span>${i.qty}</span>
                  <button data-q="${i.id}" data-d="1">+</button>
                </div>
              </div>
              <div>
                <div>${money(i.price * i.qty)}</div>
                <button class="btn btn-ghost btn-sm" data-rm="${i.id}" style="height:28px;margin-top:6px">Remove</button>
              </div>
            </div>`
          )
          .join("")
      : `<p class="empty">Your tray is empty.</p>`;
    document.getElementById("cart-sub").textContent = money(sub);
    document.getElementById("cart-total").textContent = money(sub);
    const count = this.qty();
    const countLabel = document.getElementById("cart-item-count");
    if (countLabel) countLabel.textContent = `${count} ${count === 1 ? "item" : "items"}`;
    const checkoutButton = document.getElementById("checkout-btn");
    if (checkoutButton) {
      checkoutButton.disabled = this.cart.length === 0;
      checkoutButton.setAttribute("aria-disabled", String(this.cart.length === 0));
    }
    document.getElementById("cart-body").onclick = (e) => {
      const q = e.target.closest("[data-q]");
      const rm = e.target.closest("[data-rm]");
      if (q) {
        const line = this.cart.find((c) => c.id === q.dataset.q);
        line.qty += Number(q.dataset.d);
        if (line.qty <= 0) this.cart = this.cart.filter((c) => c.id !== line.id);
        this.persistCart();
        this.renderCart();
      }
      if (rm) {
        this.cart = this.cart.filter((c) => c.id !== rm.dataset.rm);
        this.persistCart();
        this.renderCart();
      }
    };
  },

  renderCheckout() {
    const sub = this.cart.reduce((s, i) => s + i.price * i.qty, 0);
    document.getElementById("view-checkout").innerHTML = `
      <section class="section checkout">
        <h2>Checkout</h2>
        <p style="color:var(--text-2)">Pickup only — pay in the app (demo) or at the counter.</p>
        ${
          this.cart.length
            ? `<form class="form-grid" id="check-form">
          <label>Name <input class="input" name="name" required placeholder="Your name"></label>
          <label>Student ID <input class="input" name="studentId" required placeholder="UGR/0000/15"></label>
          <label>Pickup location
            <select class="select" name="pickup">
              <option>Main Cafeteria</option>
              <option>Student Center</option>
              <option>Library Café</option>
              <option>Block A Food Court</option>
            </select>
          </label>
          <label>Payment
            <select class="select" name="payment">
              <option value="unpaid">Cash at pickup</option>
              <option value="paid">Simulated payment</option>
            </select>
          </label>
          <label>Special instructions <textarea class="input" name="notes" placeholder="No extra berbere, extra injera…"></textarea></label>
          <div class="order-card">${this.cart.map((i) => `<div class="low-row"><span>${i.qty}× ${i.name}</span><strong>${money(i.price * i.qty)}</strong></div>`).join("")}
            <div class="low-row"><span>Total</span><strong>${money(sub)}</strong></div>
          </div>
          <button class="btn btn-primary">Place order</button>
        </form>`
            : `<p class="empty">Add something delicious first.</p><button class="btn btn-primary" id="to-menu">Browse</button>`
        }
      </section>`;
    document.getElementById("to-menu")?.addEventListener("click", () => this.show("menu"));
    document.getElementById("check-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.place(e.target);
    });
  },

  place(form) {
    if (!this.cart.length) return;
    const name = form.name.value.trim();
    const studentId = form.studentId.value.trim();
    if (name.length < 2 || studentId.length < 3) return;
    const createdAt = new Date().toISOString();
    const items = this.cart.map((i) => ({ ...i }));
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    const rec = {
      id: `CB-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: uid("c"),
      customerName: name,
      studentId,
      items,
      total,
      status: "Pending",
      createdAt,
      pickup: form.pickup.value,
      payment: form.payment.value,
      notes: form.notes.value.trim(),
      history: [{ status: "Pending", at: createdAt }],
    };
    Store.patch((d) => {
      d.orders.unshift(rec);
      d.activity.unshift({ id: uid("a"), text: `New order ${rec.id} received from ${name}`, at: createdAt });
      let c = d.customers.find((x) => x.studentId === studentId);
      if (!c) {
        c = { id: rec.customerId, name, studentId, email: `${studentId.toLowerCase()}@campus.edu`, orders: 0, spent: 0, last: createdAt };
        d.customers.unshift(c);
      }
      c.orders += 1;
      c.spent += total;
      c.last = createdAt;
      rec.customerId = c.id;
      d.cart = [];
      d.notifications.unshift({ id: uid("n"), text: `New student order ${rec.id}`, at: createdAt });
    });
    this.cart = [];
    this.persistCart();
    this.lastOrderId = rec.id;
    this.trackId = rec.id;
    this.closeCart();
    this.renderSuccess(rec);
  },

  renderSuccess(o) {
    document.getElementById("view-home").classList.remove("active");
    document.getElementById("view-checkout").classList.remove("active");
    const el = document.getElementById("view-success");
    el.classList.add("active");
    el.innerHTML = `
      <section class="section checkout">
        <p style="letter-spacing:.16em;text-transform:uppercase;color:var(--accent);font-size:12px">Order placed</p>
        <h2>We’re on it.</h2>
        <p style="color:var(--text-2)">${o.id} · ${o.pickup}</p>
        <div class="order-card">
          ${o.items.map((i) => `<div class="low-row"><span>${i.qty}× ${i.name}</span><strong>${money(i.price * i.qty)}</strong></div>`).join("")}
          <div class="low-row"><span>Total</span><strong>${money(o.total)}</strong></div>
        </div>
        <button class="btn btn-primary" id="see-track">Track order</button>
      </section>`;
    document.getElementById("see-track").onclick = () => this.show("track");
  },

  myOrders() {
    return Store.get().orders.filter((o) => this.lastOrderId === o.id || true).slice(0, 12);
  },

  renderOrders() {
    const mine = Store.get()
      .orders.slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 16);
    document.getElementById("view-orders").innerHTML = `
      <section class="section">
        <h2>My orders</h2>
        <p style="color:var(--text-2)">Recent kitchen tickets on this device.</p>
        ${mine
          .map(
            (o) => `<article class="order-card">
              <div class="actions" style="justify-content:space-between">
                <strong>${o.id}</strong>
                <span class="badge ${badgeClass(o.status)}">${o.status}</span>
              </div>
              <p style="color:var(--text-2)">${o.customerName} · ${formatDate(o.createdAt)} · ${o.pickup}</p>
              <p>${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
              <div class="actions">
                <strong>${money(o.total)}</strong>
                <button class="btn btn-ghost" data-track="${o.id}">Track</button>
              </div>
            </article>`
          )
          .join("")}
      </section>`;
    document.getElementById("view-orders").onclick = (e) => {
      const t = e.target.closest("[data-track]");
      if (!t) return;
      this.trackId = t.dataset.track;
      this.show("track");
    };
  },

  renderTrack() {
    const id = this.trackId || this.lastOrderId || Store.get().orders[0]?.id;
    const o = Store.get().orders.find((x) => x.id === id);
    const steps = ["Pending", "Confirmed", "Preparing", "Ready", "Completed"];
    const labels = {
      Pending: "Order placed",
      Confirmed: "Confirmed",
      Preparing: "Preparing",
      Ready: "Ready for pickup",
      Completed: "Completed",
    };
    const idx = Math.max(0, steps.indexOf(o?.status === "Cancelled" ? "Pending" : o?.status));
    document.getElementById("view-track").innerHTML = o
      ? `<section class="section checkout">
          <h2>Tracking ${o.id}</h2>
          <p style="color:var(--text-2)">${formatDate(o.createdAt)} · Est. ${Math.max(...o.items.map((i) => Store.get().menu.find((m) => m.id === i.id)?.prep || 12))} min</p>
          ${o.status === "Cancelled" ? `<p style="color:var(--danger)">This order was cancelled.</p>` : ""}
          <div class="track">
            ${steps
              .map((s, i) => {
                const done = i <= idx && o.status !== "Cancelled";
                return `<div class="track-step ${done ? "done" : ""}">
                  <div class="n"></div>
                  <div><strong>${labels[s]}</strong></div>
                </div>${i < steps.length - 1 ? `<div class="track-step ${done && i < idx ? "done" : ""}"><div class="line"></div><div></div></div>` : ""}`;
              })
              .join("")}
          </div>
          <div class="order-card">
            ${o.items.map((i) => `<div class="low-row"><span>${i.qty}× ${i.name}</span><strong>${money(i.price * i.qty)}</strong></div>`).join("")}
            <div class="low-row"><span>Pickup</span><strong>${o.pickup}</strong></div>
            <div class="low-row"><span>Total</span><strong>${money(o.total)}</strong></div>
          </div>
        </section>`
      : `<section class="section"><p class="empty">No order to track yet.</p></section>`;
  },
};

document.addEventListener("DOMContentLoaded", () => Student.boot());
document.getElementById("checkout-btn")?.addEventListener("click", () => {
  Student.closeCart();
  Student.show("checkout");
});
document.getElementById("clear-cart")?.addEventListener("click", () => {
  Student.cart = [];
  Student.persistCart();
  Student.renderCart();
});
