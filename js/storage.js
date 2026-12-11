const Store = {
  KEY: "campusbite_v2",

  storageKey() {
    // A logged-in cafeteria uses its own isolated demo dataset.
    try {
      const session = JSON.parse(sessionStorage.getItem("campusbite_session") || "null");
      if (session && session.role === "cafeteria" && session.cafeteriaId) {
        return `campusbite_cafe_data_${session.cafeteriaId}`;
      }
    } catch {}
    // Student QR links select the matching cafeteria dataset.
    const cafeId = new URLSearchParams(location.search).get("cafe");
    if (cafeId) return `campusbite_cafe_data_${cafeId}`;
    return this.KEY;
  },

  blank() {
    return {
      settings: {},
      categories: [],
      menu: [],
      orders: [],
      tables: [],
      inventory: [],
      customers: [],
      staff: [],
      activity: [],
      notifications: [],
      cart: [],
    };
  },

  get() {
    try {
      const raw = localStorage.getItem(this.storageKey());
      if (!raw) return this.blank();
      return { ...this.blank(), ...JSON.parse(raw) };
    } catch {
      return this.blank();
    }
  },

  set(data) {
    localStorage.setItem(this.storageKey(), JSON.stringify(data));
    window.dispatchEvent(new CustomEvent("cb:data", { detail: data }));
  },

  patch(mutator) {
    const data = this.get();
    mutator(data);
    this.set(data);
    return data;
  },

  reset(seed) {
    this.set(seed);
  },
};

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}${Date.now().toString(36).slice(-4)}`;
}

function money(n, currency) {
  const cur = currency || Store.get().settings.currency || "ETB";
  return `${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })} ${cur}`;
}

function timeAgo(iso) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* Escape text before putting it into HTML (stops names like <img onerror=...> from running). */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
