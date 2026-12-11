const App = {
  view: "overview",
  checkAdminLogin() {
    const login = document.getElementById("admin-login");
    const form = document.getElementById("admin-login-form");
    const error = document.getElementById("admin-login-error");
    const cafeField = document.getElementById("cafeteria-id");
    let session = null;
    try { session = JSON.parse(sessionStorage.getItem("campusbite_session") || "null"); } catch {}
    if (!session && sessionStorage.getItem("campusbite_admin") === "true") session = { role: "superadmin" };
    if (session) {
      if (session.role === "cafeteria") {
        const account = Cafeterias.accounts().find(a => String(a.id) === String(session.cafeteriaId) && a.active === true);
        if (!account) { sessionStorage.removeItem("campusbite_session"); }
        else { this.currentSession = { role: "cafeteria", cafeteriaId: account.id, cafeteriaName: account.name, username: account.username }; login.style.display = "none"; return true; }
      } else { login.style.display = "none"; this.currentSession = { role: "superadmin" }; return true; }
    }
    login.style.display = "flex";
    Auth.attachPasswordToggle(document.getElementById("admin-password"));
    form.onsubmit = (e) => {
      e.preventDefault();
      error.textContent = "";
      const wait = Auth.lockedFor();
      if (wait) { error.textContent = `Too many attempts. Try again in ${wait} seconds.`; return; }
      const username = document.getElementById("admin-email").value;
      const password = document.getElementById("admin-password").value;
      const cafeId = cafeField.value.trim().toUpperCase();
      const cleanUsername = Auth.clean(username);
      const accounts = Cafeterias.accounts();
      // The ID is optional: a unique manager username + password can identify the account.
      const matches = accounts.filter(a =>
        Auth.clean(a.username) === cleanUsername &&
        String(a.password ?? "") === password &&
        (!cafeId || String(a.id || "").trim().toUpperCase() === cafeId)
      );
      const account = matches.find(a => a.active === true);
      if (account) {
        const cafeSession = { role: "cafeteria", cafeteriaId: account.id, cafeteriaName: account.name, username: account.username };
        sessionStorage.setItem("campusbite_session", JSON.stringify(cafeSession));
        this.currentSession = cafeSession;
      } else if (!cafeId && Auth.isSuperAdmin(username, password)) {
        sessionStorage.setItem("campusbite_session", JSON.stringify({ role: "superadmin" }));
        sessionStorage.setItem("campusbite_admin", "true");
        this.currentSession = { role: "superadmin" };
      } else {
        const locked = Auth.recordFailure();
        if (matches.length && !account) error.textContent = "This cafeteria account is inactive. Ask the Super Admin to activate it.";
        else if (locked) error.textContent = `Too many attempts. Try again in ${locked} seconds.`;
        else error.textContent = accounts.length
          ? "Incorrect username or password. Check them and try again (the Cafeteria ID is optional)."
          : "No cafeteria accounts exist in this browser yet. Create one in the Super Admin control center first, using this same site address.";
        return;
      }
      Auth.recordSuccess();
      login.style.display = "none";
      App.boot(true);
    };
    return false;
  },
  views: {
    overview: Dashboard,
    orders: Orders,
    menu: Menu,
    categories: Categories,
    tables: Tables,
    inventory: Inventory,
    customers: Customers,
    staff: Staff,
    analytics: Analytics,
    settings: Settings,
    "cafeteria-qr": CafeteriaQR,
  },

    boot(authAlreadyChecked = false) {
    if (!authAlreadyChecked && !this.checkAdminLogin()) return;

    seedIfNeeded();
    if (this.currentSession?.role === "cafeteria") {
      const data = Store.get();
      if (!data.settings.cafeteriaBrandInitialized) {
        Store.patch(d => {
          d.settings.restaurantName = this.currentSession.cafeteriaName;
          d.settings.cafeteriaBrandInitialized = true;
        });
      }
    }
    UI.init();
    const isSuper = !this.currentSession || this.currentSession.role === "superadmin";
    document.querySelectorAll("[data-admin-name]").forEach(el => { if (!isSuper) el.textContent = this.currentSession.cafeteriaName; });
    document.querySelectorAll("[data-admin-role]").forEach(el => { if (!isSuper) el.textContent = "Cafeteria Manager"; });
    document.getElementById("brand-name").textContent = isSuper ? "CampusBite" : this.currentSession.cafeteriaName;
    this.refreshChrome();
    this.clock();
    setInterval(() => this.clock(), 1000);

    document.getElementById("collapse").onclick = () => {
      document.querySelector(".app").classList.toggle("sidebar-collapsed");
    };
    document.getElementById("open-side").onclick = (e) => {
      e.stopPropagation();
      const app = document.querySelector(".app");
      const isOpen = app.classList.toggle("sidebar-open");
      document.getElementById("open-side").setAttribute("aria-expanded", String(isOpen));
    };
    document.querySelector(".app").addEventListener("click", (e) => {
      const app = document.querySelector(".app");
      if (app.classList.contains("sidebar-open") && e.target === app) {
        app.classList.remove("sidebar-open");
        document.getElementById("open-side").setAttribute("aria-expanded", "false");
      }
    });
    document.querySelector(".nav").onclick = (e) => {
      const btn = e.target.closest("[data-view]");
      if (!btn) return;
      this.show(btn.dataset.view);
      document.querySelector(".app").classList.remove("sidebar-open");
    };
    document.getElementById("notify-btn").onclick = (e) => {
      e.stopPropagation();
      document.getElementById("notice-menu").classList.toggle("open");
      document.getElementById("profile-menu").classList.remove("open");
    };
    document.getElementById("profile-btn").onclick = (e) => {
      e.stopPropagation();
      document.getElementById("profile-menu").classList.toggle("open");
      document.getElementById("notice-menu").classList.remove("open");
    };
    document.body.addEventListener("click", () => {
      document.getElementById("notice-menu").classList.remove("open");
      document.getElementById("profile-menu").classList.remove("open");
    });
    const themeBtn = document.getElementById("theme-toggle");
    const sun = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const moon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
    const paintTheme = () => {
      const light = document.documentElement.getAttribute("data-theme") === "light";
      themeBtn.innerHTML = light ? moon : sun;
      themeBtn.setAttribute("aria-label", light ? "Switch to night mode" : "Switch to light mode");
      themeBtn.title = light ? "Night mode" : "Light mode";
    };
    themeBtn.onclick = (e) => {
      e.stopPropagation();
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      Store.patch((d) => { d.settings.theme = next; });
      applyTheme(next);
      paintTheme();
    };
    paintTheme();
    document.getElementById("go-student").onclick = () => (location.href = "student.html");
    document.getElementById("admin-logout").onclick = () => {
      sessionStorage.removeItem("campusbite_admin");
      sessionStorage.removeItem("campusbite_session");
      location.reload();
    };
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelector(".app").classList.remove("sidebar-open");
        document.getElementById("open-side").setAttribute("aria-expanded", "false");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("global-search").focus();
      }
    });
    document.getElementById("global-search").onkeydown = (e) => {
      if (e.key !== "Enter") return;
      const q = e.target.value.trim();
      if (!q) return;
      Menu.q = q;
      this.show("menu");
    };

    const hash = location.hash.replace("#", "");
    this.show(this.views[hash] ? hash : "overview");
    window.addEventListener("hashchange", () => {
      const v = location.hash.replace("#", "");
      if (this.views[v]) this.show(v);
    });
  },

  show(name) {
    if (!this.views[name]) name = "overview";
    this.view = name;
    if (location.hash !== `#${name}`) location.hash = name;
    const root = document.querySelector("[data-view-root]");
    root.innerHTML = this.views[name].render();
    root.classList.remove("is-entering");
    void root.offsetWidth;
    root.classList.add("is-entering");
    this.views[name].bind();
    this.initMotion(root);
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    UI.icons();
    this.refreshChrome();
  },

  initMotion(root) {
    const targets = root.querySelectorAll(
      ".panel, .food-card, .table-tile, .stat-card, .metric-card, .page-head, .dash-hero, .chart-card, .feature"
    );
    targets.forEach((el) => el.classList.add("reveal"));
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, root: document.querySelector(".content") });
    targets.forEach((el) => observer.observe(el));
  },

  refreshChrome() {
    const data = Store.get();
    document.getElementById("brand-name").textContent = this.currentSession?.role === "cafeteria" ? this.currentSession.cafeteriaName : ((data.settings.restaurantName || "CampusBite").split(" ")[0] || "CampusBite");
    document.getElementById("notice-list").innerHTML = data.notifications
      .map((n) => `<div class="notice-item">${n.text}<div style="color:var(--text-3)">${timeAgo(n.at)}</div></div>`)
      .join("");
    document.getElementById("notice-dot").style.display = data.notifications.length ? "block" : "none";
    const admin = data.staff[0];
    if (admin) {
      document.querySelectorAll("[data-admin-name]").forEach((el) => (el.textContent = admin.name));
      document.querySelectorAll("[data-admin-role]").forEach((el) => (el.textContent = admin.role));
      document.querySelectorAll("[data-admin-photo]").forEach((el) => (el.src = admin.photo));
    }
  },

  clock() {
    const el = document.getElementById("live-clock");
    if (!el) return;
    el.textContent = new Date().toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  },
};

document.addEventListener("DOMContentLoaded", () => App.boot());
