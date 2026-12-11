const Cafeterias = {
  KEY: "campusbite_cafeteria_accounts",
  accounts() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || "[]"); }
    catch { return []; }
  },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); },
  id() { return `CAFE-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString().slice(-3)}`; },
  render() {
    const rows = this.accounts();
    return `
      <section class="page-head"><div><p class="eyebrow">SUPER ADMIN ONLY</p><h1>Cafeteria Management</h1><p>Create and manage independent cafeteria demo accounts.</p></div><a class="btn btn-primary" href="cafeteria-admin.html"><i data-lucide="panels-top-left"></i> Open separate control center</a></section>
      <section class="panel cafe-admin-panel">
        <div class="panel-head"><div><h2>Create cafeteria account</h2><p>Only you, the Super Admin, can create accounts.</p></div></div>
        <form id="cafe-create-form" class="cafe-create-grid">
          <label>Cafeteria name<input name="name" required maxlength="60" placeholder="e.g. Main Cafeteria"></label>
          <label>Username<input name="username" required minlength="3" maxlength="30" placeholder="e.g. maincafeteria"></label>
          <label>Temporary password<input name="password" type="password" required minlength="4" placeholder="Create a password"></label>
          <button class="btn btn-primary" type="submit"><i data-lucide="plus"></i> Create account</button>
        </form>
        <p class="cafe-demo-note">Demo limitation: accounts and passwords are stored in this browser. This is not secure authentication and does not synchronize between devices.</p>
      </section>
      <section class="panel cafe-admin-panel">
        <div class="panel-head"><div><h2>Registered cafeterias</h2><p>${rows.length} account${rows.length===1?'':'s'} created</p></div></div>
        <div class="cafe-table-wrap"><table class="cafe-table"><thead><tr><th>Cafeteria</th><th>ID</th><th>Username</th><th>Status</th><th>Student menu / QR link</th><th>Actions</th></tr></thead><tbody>
        ${rows.length ? rows.map(a => `<tr><td><strong>${this.escape(a.name)}</strong></td><td><code>${this.escape(a.id)}</code></td><td>${this.escape(a.username)}</td><td><span class="cafe-status ${a.active?'is-active':'is-inactive'}">${a.active?'Active':'Inactive'}</span></td><td><div class="cafe-qr" id="cafe-qr-${this.escape(a.id)}"></div><a target="_blank" rel="noopener" href="student.html?cafe=${encodeURIComponent(a.id)}">Open menu</a><button class="btn btn-ghost btn-sm" data-cafe-copy="${this.escape(a.id)}" type="button">Copy link</button></td><td class="cafe-actions"><button class="btn btn-ghost btn-sm" data-cafe-toggle="${this.escape(a.id)}">${a.active?'Deactivate':'Activate'}</button><button class="btn btn-ghost btn-sm" data-cafe-reset="${this.escape(a.id)}">Reset password</button></td></tr>`).join("") : '<tr><td colspan="6" class="cafe-empty">No cafeteria accounts yet. Create your first account above.</td></tr>'}
        </tbody></table></div>
      </section>`;
  },
  escape(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); },
  bind() {
    document.getElementById("cafe-create-form").onsubmit = e => {
      e.preventDefault();
      const f=e.currentTarget, name=f.elements.namedItem("name").value.trim(), username=f.elements.namedItem("username").value.trim().toLowerCase(), password=f.elements.namedItem("password").value;
      const list=this.accounts();
      if(list.some(a=>a.username.toLowerCase()===username)){ UI.toast("That username is already in use.","error"); return; }
      const account={id:this.id(),name,username,password,active:true,createdAt:new Date().toISOString()};
      list.push(account); this.save(list); App.show("cafeterias"); UI.toast(`Account created: ${account.id}`);
    };
    if (window.QRCode) this.accounts().forEach(a => {
      const target = document.getElementById(`cafe-qr-${a.id}`);
      const profile = { id: a.id, name: a.name, description: a.description || "", location: a.location || "", hours: a.hours || "", contact: a.contact || "", active: a.active !== false };
      const qrUrl = new URL(`student.html?cafe=${encodeURIComponent(a.id)}`, location.href);
      qrUrl.searchParams.set("cafeInfo", JSON.stringify(profile));
      if (target) new QRCode(target, { text: qrUrl.href, width: 76, height: 76, colorDark: "#111827", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
    });
    document.querySelectorAll("[data-cafe-toggle]").forEach(b=>b.onclick=()=>{const list=this.accounts(),a=list.find(x=>x.id===b.dataset.cafeToggle);if(a){a.active=!a.active;this.save(list);App.show("cafeterias");}});
    document.querySelectorAll("[data-cafe-reset]").forEach(b=>b.onclick=()=>{const a=this.accounts().find(x=>x.id===b.dataset.cafeReset);if(!a)return;const pass=prompt(`Enter a new password for ${a.name}:`);if(pass===null)return;if(pass.length<4){alert("Use at least 4 characters.");return;}const list=this.accounts();list.find(x=>x.id===a.id).password=pass;this.save(list);UI.toast("Password reset.");});
    document.querySelectorAll("[data-cafe-copy]").forEach(b=>b.onclick=()=>{const cafe=this.accounts().find(a=>a.id===b.dataset.cafeCopy);const url=new URL(`student.html?cafe=${encodeURIComponent(b.dataset.cafeCopy)}`,location.href);if(cafe){const profile={id:cafe.id,name:cafe.name,description:cafe.description||"",location:cafe.location||"",hours:cafe.hours||"",contact:cafe.contact||"",active:cafe.active!==false};url.searchParams.set("cafeInfo",JSON.stringify(profile));}const link=url.href;navigator.clipboard?.writeText(link).then(()=>UI.toast("Cafeteria menu link copied."),()=>prompt("Copy this cafeteria link:",link));});
    if(window.lucide) lucide.createIcons();
  }
};
