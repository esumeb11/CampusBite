/* "Cafeteria QR Code" page inside the kitchen dashboard.
   Shows the logged-in cafeteria's student menu link as a printable / downloadable QR. */
const CafeteriaQR = {
  esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },

  account() {
    const s = App.currentSession;
    if (!s || s.role !== "cafeteria") return null;
    return Cafeterias.accounts().find(a => String(a.id) === String(s.cafeteriaId)) || null;
  },

  link(account) {
    const url = new URL(`student.html?cafe=${encodeURIComponent(account.id)}`, location.href);
    // Public profile snapshot (no credentials) so the QR also works on another device in this demo.
    url.searchParams.set("cafeInfo", JSON.stringify({
      id: account.id, name: account.name, description: account.description || "",
      location: account.location || "", hours: account.hours || "",
      contact: account.contact || "", active: account.active !== false,
    }));
    return url.href;
  },

  render() {
    const a = this.account();
    if (!a) {
      return `<section class="page-head"><div><p class="eyebrow">CAFETERIA TOOLS</p><h1>Cafeteria QR Code</h1>
        <p>Each cafeteria manager gets their own QR code. Sign in with a cafeteria account to see yours, or create one in the Super Admin control center.</p></div>
        <a class="btn btn-primary" href="cafeteria-admin.html">Open control center</a></section>`;
    }
    return `
      <section class="page-head"><div><p class="eyebrow">CAFETERIA TOOLS</p><h1>Cafeteria QR Code</h1>
        <p>Students scan this code to open <strong>${this.esc(a.name)}</strong>'s menu and order.</p></div></section>
      <section class="cafe-qr-page"><div class="cafe-qr-card">
        <div class="cafe-qr-large" id="cafe-qr-large" aria-label="QR code for ${this.esc(a.name)}"></div>
        <div class="cafe-qr-copy">
          <p class="eyebrow">STUDENT MENU</p>
          <h2>${this.esc(a.name)}</h2>
          <p>Print it, put it on tables or at the counter. Cafeteria ID: <code>${this.esc(a.id)}</code></p>
          <div class="cafe-qr-actions">
            <button class="btn btn-primary" id="qr-download" type="button">Download QR</button>
            <button class="btn btn-ghost" id="qr-copy" type="button">Copy link</button>
            <a class="btn btn-ghost" id="qr-open" target="_blank" rel="noopener" href="${this.esc(this.link(a))}">Preview student menu</a>
          </div>
        </div></div></section>`;
  },

  bind() {
    const a = this.account();
    if (!a) return;
    const link = this.link(a);
    const box = document.getElementById("cafe-qr-large");
    if (box && window.QRCode) {
      box.innerHTML = "";
      new QRCode(box, { text: link, width: 220, height: 220, colorDark: "#101820", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
    } else if (box) {
      box.innerHTML = '<p style="color:#333;font-size:12px;text-align:center;padding:12px">QR library could not load. Check your internet connection and reload.</p>';
    }
    document.getElementById("qr-copy").onclick = () => {
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => UI.toast("Menu link copied"), () => prompt("Copy this link:", link));
      else prompt("Copy this link:", link);
    };
    document.getElementById("qr-download").onclick = () => {
      const canvas = box && box.querySelector("canvas");
      const img = box && box.querySelector("img");
      const url = (canvas && canvas.toDataURL("image/png")) || (img && img.src);
      if (!url) { UI.toast("QR code is not ready yet"); return; }
      const dl = document.createElement("a");
      dl.href = url;
      dl.download = `${a.name.trim().replace(/[^a-z0-9_-]+/gi, "-")}-menu-qr.png`;
      document.body.appendChild(dl); dl.click(); dl.remove();
      UI.toast("QR code downloaded");
    };
  },
};
