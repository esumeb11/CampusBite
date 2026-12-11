/* CampusBite shared sign-in rules.
   One place decides what a valid login is, so the kitchen dashboard (index.html)
   and the Super Admin control center (cafeteria-admin.html) always agree.

   DEMO NOTE: this project stores everything in the browser (localStorage), so this
   is demo-grade access control, not real security. For production, move sign-in to
   a server with hashed passwords and real sessions. */
const Auth = {
  // Super Admin accounts accepted on BOTH login pages.
  SUPER_ADMINS: ["admin@campusbite.local", "esu101@campusbite.admin"],
  SUPER_PASSWORD: "Bite@2026",

  MAX_TRIES: 5,
  LOCK_SECONDS: 30,
  LOCK_KEY: "campusbite_login_lock",

  clean(value) {
    return String(value ?? "").trim().toLowerCase();
  },

  isSuperAdmin(username, password) {
    return this.SUPER_ADMINS.includes(this.clean(username)) && String(password ?? "") === this.SUPER_PASSWORD;
  },

  /* Returns seconds the user must still wait, or 0 if sign-in is allowed. */
  lockedFor() {
    try {
      const s = JSON.parse(sessionStorage.getItem(this.LOCK_KEY) || "null");
      if (!s || !s.until) return 0;
      const left = Math.ceil((s.until - Date.now()) / 1000);
      if (left <= 0) { sessionStorage.removeItem(this.LOCK_KEY); return 0; }
      return left;
    } catch { return 0; }
  },

  /* Call after a failed attempt. Returns seconds locked (0 if not locked yet). */
  recordFailure() {
    let s = {};
    try { s = JSON.parse(sessionStorage.getItem(this.LOCK_KEY) || "{}") || {}; } catch {}
    s.tries = (s.tries || 0) + 1;
    if (s.tries >= this.MAX_TRIES) {
      s.tries = 0;
      s.until = Date.now() + this.LOCK_SECONDS * 1000;
    }
    try { sessionStorage.setItem(this.LOCK_KEY, JSON.stringify(s)); } catch {}
    return this.lockedFor();
  },

  recordSuccess() {
    try { sessionStorage.removeItem(this.LOCK_KEY); } catch {}
  },

  /* Adds a show/hide button to a password input. */
  attachPasswordToggle(input) {
    if (!input || input.dataset.toggleReady) return;
    input.dataset.toggleReady = "1";
    const wrap = document.createElement("div");
    wrap.className = "pw-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pw-toggle";
    btn.textContent = "Show";
    btn.setAttribute("aria-label", "Show password");
    btn.onclick = () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    };
    wrap.appendChild(btn);
  },
};
