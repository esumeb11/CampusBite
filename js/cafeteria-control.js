(() => {
  'use strict';

  const KEY = 'campusbite_cafeteria_accounts';

  const $ = id => document.getElementById(id);

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.error('Could not read cafeteria accounts:', error);
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
  }

  function makeId() {
    return `CAFE-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString().slice(-3)}`;
  }

  let toastTimer;

  function toast(message) {
    const el = $('control-toast');
    if (!el) return;

    el.textContent = message;
    el.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 2600);
  }

  // Show the complete management interface
  function showApp() {
    $('control-login').hidden = true;
    $('control-app').hidden = false;

    render();
  }

  // Show only the login interface
  function showLogin() {
    $('control-login').hidden = false;
    $('control-app').hidden = true;
  }

  function menuURL(id) {
    const account = read().find(item => String(item.id) === String(id));
    const profile = account ? { id: account.id, name: account.name, description: account.description || '', location: account.location || '', hours: account.hours || '', contact: account.contact || '', active: account.active !== false } : null;
    const url = new URL(`student.html?cafe=${encodeURIComponent(id)}`, location.href);
    if (profile) url.searchParams.set('cafeInfo', JSON.stringify(profile));
    return url.href;
  }

  // Display cafeteria accounts
  function render() {
    const list = read();

    $('control-stats').innerHTML = `
      <article class="control-stat">
        <span>Total cafeterias</span>
        <strong>${list.length}</strong>
        <small>All registered accounts</small>
      </article>

      <article class="control-stat">
        <span>Active cafeterias</span>
        <strong>${list.filter(x => x.active).length}</strong>
        <small>Can sign in to kitchen</small>
      </article>

      <article class="control-stat">
        <span>Inactive cafeterias</span>
        <strong>${list.filter(x => !x.active).length}</strong>
        <small>Access currently disabled</small>
      </article>
    `;

    $('control-list-subtitle').textContent =
      `${list.length} registered account${list.length === 1 ? '' : 's'} · Manage access, details and student menu links.`;

    const q = $('control-search').value.trim().toLowerCase();

    const shown = list.filter(account =>
      [account.name, account.id, account.username].some(value =>
        String(value || '').toLowerCase().includes(q)
      )
    );

    $('control-cafeteria-list').innerHTML = shown.length
      ? shown.map(account => `
        <article class="control-cafe-card">

          <div class="control-cafe-main">

            <div class="control-cafe-title">
              <h3>${escapeHTML(account.name)}</h3>

              <span class="control-status ${account.active ? 'active' : 'inactive'}">
                ${account.active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            <div class="control-cafe-meta">
              ${account.description ? `<span class="control-cafe-description">${escapeHTML(account.description)}</span>` : ''}
              ${account.location ? `<span>Location: <strong>${escapeHTML(account.location)}</strong></span>` : ''}
              ${account.hours ? `<span>Hours: <strong>${escapeHTML(account.hours)}</strong></span>` : ''}
              ${account.contact ? `<span>Contact: <strong>${escapeHTML(account.contact)}</strong></span>` : ''}
              <span>
                ID:
                <strong>${escapeHTML(account.id)}</strong>
              </span>

              <span>
                Username:
                <strong>${escapeHTML(account.username)}</strong>
              </span>

              <span>
                Created:
                <strong>
                  ${account.createdAt
                    ? new Date(account.createdAt).toLocaleDateString()
                    : '—'}
                </strong>
              </span>
            </div>

          </div>

          <div class="control-cafe-qr">
            <div class="control-cafe-qr-code" id="control-qr-${escapeHTML(account.id)}" aria-label="QR code for ${escapeHTML(account.name)}"></div>
            <div class="control-cafe-qr-info">
              <strong>Student menu QR</strong>
              <span>Scan to open this cafeteria's menu</span>
              <button class="control-action" data-action="qr-download" data-id="${escapeHTML(account.id)}" type="button">Download QR</button>
            </div>
          </div>

          <div class="control-cafe-actions">

            <button
              class="control-action"
              data-action="link"
              data-id="${escapeHTML(account.id)}"
              type="button"
            >
              Copy student link
            </button>

            <button
              class="control-action"
              data-action="edit"
              data-id="${escapeHTML(account.id)}"
              type="button"
            >
              Edit
            </button>

            <button
              class="control-action"
              data-action="password"
              data-id="${escapeHTML(account.id)}"
              type="button"
            >
              Reset password
            </button>

            <button
              class="control-action"
              data-action="toggle"
              data-id="${escapeHTML(account.id)}"
              type="button"
            >
              ${account.active ? 'Deactivate' : 'Activate'}
            </button>

            <button
              class="control-action danger"
              data-action="delete"
              data-id="${escapeHTML(account.id)}"
              type="button"
            >
              Delete
            </button>

          </div>

        </article>
      `).join('')
      : `
        <div class="control-empty">
          <strong>
            ${list.length
              ? 'No matching cafeterias'
              : 'No cafeterias added yet'}
          </strong>

          ${
            list.length
              ? 'Try another search term.'
              : 'Use the form above to create the first cafeteria account.'
          }
        </div>
      `;

    if (window.QRCode) {
      shown.forEach(account => {
        const target = $(`control-qr-${account.id}`);
        if (target) {
          target.innerHTML = '';
          new QRCode(target, {
            text: menuURL(account.id),
            width: 112,
            height: 112,
            colorDark: '#101820',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
          });
        }
      });
    }
  }

  // SUPER ADMIN LOGIN (same rules as the kitchen dashboard, via js/auth.js)
  Auth.attachPasswordToggle($('control-password'));

  $('control-login-form').addEventListener('submit', event => {
    event.preventDefault();

    const err = $('control-login-error');
    const wait = Auth.lockedFor();

    if (wait) {
      err.textContent = `Too many attempts. Try again in ${wait} seconds.`;
      return;
    }

    if (!Auth.isSuperAdmin($('control-email').value, $('control-password').value)) {
      const locked = Auth.recordFailure();
      err.textContent = locked
        ? `Too many attempts. Try again in ${locked} seconds.`
        : 'Incorrect Super Admin username or password.';
      return;
    }

    Auth.recordSuccess();
    sessionStorage.setItem('campusbite_control_admin', 'true');
    err.textContent = '';
    showApp();
  });

  // CREATE CAFETERIA ACCOUNT
  $('control-create-form').addEventListener('submit', event => {
    event.preventDefault();

    const form = event.currentTarget;

    const name = form.elements.name.value.trim();
    const username = form.elements.username.value.trim().toLowerCase();
    const password = form.elements.password.value;

    if (!name || username.length < 3 || password.length < 4) {
      toast('Please complete all fields correctly.');
      return;
    }

    const list = read();

    if (list.some(account =>
      String(account.username).toLowerCase() === username
    )) {
      toast('That username is already assigned.');
      return;
    }

    const account = {
      id: makeId(),
      name,
      username,
      password,
      description: String(form.elements.description?.value || '').trim(),
      location: String(form.elements.location?.value || '').trim(),
      hours: String(form.elements.hours?.value || '').trim(),
      contact: String(form.elements.contact?.value || '').trim(),
      active: true,
      createdAt: new Date().toISOString()
    };

    list.push(account);

    try {
      write(list);
    } catch (error) {
      console.error(error);
      toast('Could not save the account in this browser.');
      return;
    }

    form.reset();
    render();

    toast(`Cafeteria created · ${account.id}`);
  });

  // SEARCH CAFETERIAS
  $('control-search').addEventListener('input', render);

  // CAFETERIA ACCOUNT ACTIONS
  $('control-cafeteria-list').addEventListener('click', async event => {
    const button = event.target.closest('[data-action]');

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const list = read();
    const account = list.find(item => item.id === id);

    if (!account) return;

    // ACTIVATE / DEACTIVATE
    if (action === 'toggle') {
      account.active = !account.active;

      write(list);
      render();

      toast(
        `${account.name} ${account.active ? 'activated' : 'deactivated'}.`
      );
    }

    // DELETE ACCOUNT
    if (action === 'delete') {
      if (!confirm(`Delete the account for ${account.name}?`)) {
        return;
      }

      write(list.filter(item => item.id !== id));
      render();

      toast('Cafeteria account deleted.');
    }

    // EDIT ACCOUNT DETAILS
    if (action === 'edit') {
      const name = prompt('Cafeteria name:', account.name);

      if (name === null) return;

      const username = prompt('Manager username:', account.username);

      if (username === null) return;

      const cleanName = name.trim();
      const cleanUsername = username.trim().toLowerCase();

      if (!cleanName || cleanUsername.length < 3) {
        toast('Enter a name and a username of at least 3 characters.');
        return;
      }

      if (list.some(item =>
        item.id !== id &&
        String(item.username).toLowerCase() === cleanUsername
      )) {
        toast('That username is already in use.');
        return;
      }

      account.name = cleanName;
      account.username = cleanUsername;
      const description = prompt('Short description:', account.description || '');
      if (description === null) return;
      const location = prompt('Location / building:', account.location || '');
      if (location === null) return;
      const hours = prompt('Opening hours:', account.hours || '');
      if (hours === null) return;
      const contact = prompt('Contact:', account.contact || '');
      if (contact === null) return;
      account.description = description.trim();
      account.location = location.trim();
      account.hours = hours.trim();
      account.contact = contact.trim();

      write(list);
      render();

      toast('Cafeteria details updated.');
    }

    // RESET PASSWORD
    if (action === 'password') {
      const password = prompt(`New password for ${account.name}:`);

      if (password === null) return;

      if (password.length < 4) {
        toast('Password must contain at least 4 characters.');
        return;
      }

      account.password = password;

      write(list);

      toast('Password reset successfully.');
    }

    // DOWNLOAD CAFETERIA QR CODE
    if (action === 'qr-download') {
      const target = $(`control-qr-${account.id}`);
      const canvas = target?.querySelector('canvas');
      const image = target?.querySelector('img');
      const dataUrl = canvas?.toDataURL('image/png') || image?.src;
      if (!dataUrl) {
        toast('QR code is not ready yet. Please try again.');
        return;
      }
      const download = document.createElement('a');
      download.href = dataUrl;
      download.download = `${account.name.trim().replace(/[^a-z0-9_-]+/gi, '-')}-menu-qr.png`;
      document.body.appendChild(download);
      download.click();
      download.remove();
      toast('Cafeteria QR code downloaded.');
    }

    // COPY STUDENT MENU LINK
    if (action === 'link') {
      const url = menuURL(account.id);

      try {
        await navigator.clipboard.writeText(url);
        toast('Student menu link copied.');
      } catch (error) {
        prompt('Copy this student menu link:', url);
      }
    }
  });

  // LOG OUT
  $('control-logout').addEventListener('click', () => {
    sessionStorage.removeItem('campusbite_control_admin');

    $('control-password').value = '';

    showLogin();
  });

  // START PAGE
  if (sessionStorage.getItem('campusbite_control_admin') === 'true') {
    showApp();
  } else {
    showLogin();
  }

})();