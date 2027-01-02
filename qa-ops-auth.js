/* Staff access for the isolated TEST order desk. All order RPCs also check staff and AAL2 on the server. */
(() => {
  'use strict';
  const api = 'https://cdsheejmzxkegauaolib.supabase.co';
  const publishable = 'sb_publishable_6IhwbOS6dgVi_TWIsfXmQw_08vU-vc_';
  const key = 'btd-qa-operations-session';
  const label = 'BTD Operations TEST';
  let client, host, onReady, onClear, currentUser, timer, expires;
  let epoch = 0, closing = false;

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, action, cls = '') {
    const b = node('button', text, cls);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function field(form, name, attrs) {
    const wrap = node('label', name);
    const input = node('input');
    Object.assign(input, { required: true, spellcheck: false }, attrs);
    wrap.append(input);
    form.append(wrap);
    return input;
  }
  function clear() {
    ++epoch;
    clearTimeout(timer);
    expires = currentUser = null;
    host.replaceChildren();
    host.hidden = false;
    onClear();
    return epoch;
  }
  function panel(title, intro) {
    const p = node('section', '', 'panel');
    p.append(node('h2', title), node('p', intro, 'muted'));
    host.replaceChildren(p);
    return p;
  }
  function progress(message) {
    const status = node('p', message, 'muted');
    status.setAttribute('role', 'status');
    host.replaceChildren(status);
  }
  function signOutButton() {
    return button('Sign out', () => logout(), 'secondary');
  }
  function action(p, form, title, failure, task) {
    const alert = node('p', '', 'error');
    alert.setAttribute('role', 'alert');
    const submit = node('button', title);
    submit.type = 'submit';
    form.append(submit, alert);
    p.append(form);
    form.method = 'post';
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || closing || !host.contains(form)) return;
      const mark = epoch;
      submit.disabled = true;
      alert.textContent = '';
      try {
        await task(mark);
      } catch {
        if (mark === epoch) alert.textContent = failure;
      } finally {
        if (mark === epoch) submit.disabled = false;
      }
    });
  }

  function login(msg) {
    const p = panel('Staff sign in', 'Use your approved Beyond the Dates TEST account. You’ll also need an authenticator app.');
    if (msg) p.append(node('p', msg, 'error'));
    const form = node('form');
    const email = field(form, 'TEST email', { type: 'email', autocomplete: 'username', autocapitalize: 'none' });
    const password = field(form, 'Password', { type: 'password', autocomplete: 'current-password' });
    action(p, form, 'Sign in', 'Sign-in failed. Check the email and password for your TEST account.', async mark => {
      const credentials = { email: email.value.trim(), password: password.value };
      password.value = '';
      const { data, error } = await client.auth.signInWithPassword(credentials);
      if (error || !data?.session) throw Error();
      if (mark === epoch) await check();
    });
  }

  function verify(p, factors) {
    const form = node('form');
    let select;
    if (factors.length > 1) {
      const wrap = node('label', 'Authenticator');
      select = node('select');
      factors.forEach((f, index) => select.add(new Option(f.friendly_name || ('Authenticator ' + (index + 1)), String(index))));
      wrap.append(select);
      form.append(wrap);
    }
    const code = field(form, 'Six-digit code', {
      type: 'text', inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6, autocomplete: 'one-time-code'
    });
    action(p, form, 'Verify code', 'Verification failed. Enter a new code from your TEST authenticator.', async mark => {
      const factorId = factors[select?.selectedIndex || 0].id;
      const value = code.value.trim();
      code.value = '';
      if (!/^\d{6}$/.test(value)) throw Error();
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code: value });
      if (error) throw Error();
      if (mark === epoch) await check();
    });
    p.append(signOutButton());
  }

  async function eligible() {
    const { data, error } = await client.rpc('btd_qa_ops_access');
    if (error) throw Error();
    return data?.allowed === true;
  }
  async function factors() {
    const { data, error } = await client.auth.mfa.listFactors();
    if (error || !Array.isArray(data?.totp)) throw Error();
    return {
      verified: data.totp.filter(f => f.status === 'verified' && f.id),
      pending: (data.all || []).filter(f => f.id && f.status === 'unverified' && f.factor_type === 'totp' &&
        f.friendly_name?.startsWith(label)).at(-1)
    };
  }

  function enroll(pending) {
    const p = panel('Set up a TEST authenticator', 'Add a separate entry named “BTD Operations TEST” in your authenticator app. Keep your live entry as it is.');
    p.append(node('p', 'Confirming setup signs this TEST account out of its other sessions. Save any work there first.'));
    if (pending) {
      p.append(button('Use the TEST entry I already added', () => {
        const q = panel('Finish TEST setup', 'Use the current code for the newest BTD Operations TEST entry in your authenticator app.');
        verify(q, [pending]);
      }));
    }
    action(p, node('form'), pending ? 'Start a new TEST setup' : 'Set up TEST authenticator',
      'Unable to start setup. Check your connection and try again.', async mark => {
        if (!await eligible() || (await factors()).verified.length) {
          if (mark === epoch) await check();
          return;
        }
        if (mark !== epoch) return;
        const { data, error } = await client.auth.mfa.enroll({
          factorType: 'totp', issuer: label, friendlyName: pending ? label + ' ' + Date.now() : label
        });
        if (error || !data?.id || !data.totp?.secret) throw Error();
        if (mark !== epoch) return;
        const q = panel('Add BTD Operations TEST', 'Scan this QR with your authenticator app. On one phone, choose manual setup and use the key below as a time-based entry.');
        const qr = data.totp.qr_code;
        if (typeof qr === 'string' && qr.startsWith('data:image/svg+xml')) {
          const img = node('img', '', 'mfa-img');
          img.alt = 'Private TEST authenticator setup';
          img.src = qr;
          q.append(img);
        }
        const manual = node('details');
        manual.append(node('summary', 'Show manual setup key'), node('p', data.totp.secret, 'secret'));
        q.append(manual, node('p', 'Keep the QR, key and codes private. Never share a screenshot. Enter your six-digit code before this screen closes.', 'muted'));
        verify(q, [{ id: data.id }]);
      });
    p.append(signOutButton());
  }

  async function check() {
    const mark = clear();
    progress('Checking TEST access…');
    try {
      const { data, error } = await client.auth.getSession();
      if (mark !== epoch) return;
      if (error) throw Error();
      if (!data?.session) return login();
      const allowed = await eligible();
      if (mark !== epoch) return;
      if (!allowed) {
        panel('Staff access unavailable', 'This account cannot open TEST orders. Sign out to use your approved staff account.').append(signOutButton());
        return;
      }
      const { verified, pending } = await factors();
      const aal = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (mark !== epoch) return;
      if (aal.error || !aal.data?.currentLevel) throw Error();
      if (verified.length && aal.data.currentLevel === 'aal2') {
        currentUser = data.session.user.id;
        host.replaceChildren();
        host.hidden = true;
        onReady(client);
        return;
      }
      expires = Date.now() + 5 * 60 * 1000;
      timer = setTimeout(() => logout(), 5 * 60 * 1000);
      if (!verified.length) enroll(pending);
      else verify(panel('Verify your authenticator', 'Enter the current code for BTD Operations TEST. Keep it private.'), verified);
      host.firstChild.append(node('p', 'For privacy, this screen closes in five minutes.', 'muted'));
    } catch {
      if (mark !== epoch) return;
      clear();
      panel('Access check unavailable', 'Check your connection and try again.').append(button('Try again', check), signOutButton());
    }
  }

  async function logout() {
    if (closing || !client) return;
    closing = true;
    clear();
    progress('Signing out…');
    let error;
    try {
      ({ error } = await client.auth.signOut({ scope: 'local' }));
    } catch { error = true; }
    finally {
      try { sessionStorage.removeItem(key); } catch { error = true; }
      closing = false;
      login(error ? 'Sign-out could not be confirmed. Close this tab.' : '');
    }
  }

  function start(options) {
    if (host) return;
    ({ host, onReady, onClear } = options);
    host.classList.add('ops-auth');
    try {
      client = window.supabase.createClient(api, publishable, { auth: {
        storage: window.sessionStorage, storageKey: key, detectSessionInUrl: false, persistSession: true, autoRefreshToken: true
      } });
      client.auth.onAuthStateChange((event, session) => {
        if (closing) return;
        if (event === 'SIGNED_OUT' || (currentUser && session?.user?.id !== currentUser)) {
          clear();
          login('Sign in again to view TEST orders.');
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && expires && Date.now() >= expires) logout();
      });
      window.addEventListener('pagehide', clear);
      window.addEventListener('pageshow', event => { if (event.persisted && !closing) check(); });
      return check();
    } catch {
      clear();
      panel('Sign-in unavailable', 'Allow browser storage and reload this page to try again.');
    }
  }
  window.BTDAuth = Object.freeze({ start, logout });
})();
