// Bricksmith Website Auth & Accounts Client
(function () {
  var TOKEN_KEY = 'bricksmith_token';
  var USER_KEY = 'bricksmith_user';
  var DEVICE_KEY = 'bricksmith_did';

  function getOrCreateDeviceId() {
    var id = '';
    try { id = localStorage.getItem(DEVICE_KEY) || ''; } catch (e) {}
    if (!id) {
      var m = document.cookie.match(/(?:^|;\s*)bs_did=([a-zA-Z0-9_-]{16,64})/);
      if (m) id = m[1];
    }
    if (!id) {
      var bytes = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      id = 'dev_' + Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    try { localStorage.setItem(DEVICE_KEY, id); } catch (e) {}
    try { document.cookie = 'bs_did=' + id + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
    return id;
  }

  var AVATAR_COLORS = [
    { hex: '#ff6a13', name: 'Brick Orange' },
    { hex: '#8bc34a', name: 'Stud Lime' },
    { hex: '#38bdf8', name: 'Studio Sky' },
    { hex: '#f5b82e', name: 'Gold Brick' },
    { hex: '#ec4899', name: 'Berry' },
    { hex: '#94a3b8', name: 'Steel' },
  ];

  var PLAN_META = {
    starter: { name: 'Starter', price: '$4.99/mo', monthlyAmt: '$4.99', yearlyAmt: '$3.99', yearlyTotal: '$47.99/yr', yearlySave: 'Save $11.89/yr', ai: '1x monthly AI · Haiku 5.5, or Sonnet 5.6 for best quality' },
    creator: { name: 'Creator', price: '$9.99/mo', monthlyAmt: '$9.99', yearlyAmt: '$7.99', yearlyTotal: '$95.99/yr', yearlySave: 'Save $23.89/yr', ai: "2.25x Starter's monthly AI · Sonnet 5.6 plans, Haiku 5.5 builds" },
    pro: { name: 'Pro', price: '$14.99/mo', monthlyAmt: '$14.99', yearlyAmt: '$11.99', yearlyTotal: '$143.99/yr', yearlySave: 'Save $35.89/yr', ai: "3.5x Starter's monthly AI · Sonnet 5.6, or Opus 5.6 planning for best quality" },
    studio: { name: 'Studio', price: '$29.99/mo', monthlyAmt: '$29.99', yearlyAmt: '$23.99', yearlyTotal: '$287.99/yr', yearlySave: 'Save $71.89/yr', ai: "7.5x Starter's monthly AI · Opus 5.6 plans, or does everything for best quality" },
  };

  function getApiBase() {
    var cfg = window.BRICKSMITH || {};
    return String(cfg.API || '').replace(/\/+$/, '');
  }

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function getCachedUser() {
    try {
      var raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setCachedUser(user) {
    try {
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      else localStorage.removeItem(USER_KEY);
    } catch (e) {}
  }

  function notifyAuthChange(user) {
    window.dispatchEvent(new CustomEvent('bricksmith:auth', { detail: { user: user } }));
  }

  function clearSession() {
    setToken('');
    setCachedUser(null);
    notifyAuthChange(null);
  }

  function apiRequest(method, path, body, opts) {
    var base = getApiBase();
    if (!base) return Promise.reject(new Error('Account service URL is not configured yet.'));
    var headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    var token = getToken();
    if (token && !(opts && opts.noAuth)) headers['Authorization'] = 'Bearer ' + token;

    return fetch(base + path, {
      method: method,
      headers: headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          if (res.status === 401 && token && !(opts && opts.keepSessionOn401)) {
            clearSession();
          }
          var err = new Error((data && data.error) || ('Request failed (HTTP ' + res.status + ')'));
          err.status = res.status;
          err.field = data && data.field;
          throw err;
        }
        return data;
      });
    }, function () {
      throw new Error('Could not reach the Bricksmith account server. Please check your connection and try again.');
    });
  }

  function fetchMe() {
    if (!getToken()) {
      setCachedUser(null);
      notifyAuthChange(null);
      return Promise.resolve(null);
    }
    return apiRequest('GET', '/api/auth/me').then(function (data) {
      setCachedUser(data.user);
      notifyAuthChange(data.user);
      return data;
    }).catch(function () {
      return null;
    });
  }

  function signup(payload) {
    var body = Object.assign({}, payload, { deviceId: getOrCreateDeviceId() });
    return apiRequest('POST', '/api/auth/signup', body, { noAuth: true }).then(function (data) {
      if (window.bsSee) window.bsSee('signup');
      setToken(data.token);
      setCachedUser(data.user);
      notifyAuthChange(data.user);
      return data;
    });
  }

  function login(payload) {
    return apiRequest('POST', '/api/auth/login', payload, { noAuth: true, keepSessionOn401: true }).then(function (data) {
      setToken(data.token);
      setCachedUser(data.user);
      notifyAuthChange(data.user);
      return data;
    });
  }

  function logout() {
    return apiRequest('POST', '/api/auth/logout', {}).catch(function () {}).then(function () {
      clearSession();
    });
  }

  function logoutAll(keepCurrent) {
    return apiRequest('POST', '/api/auth/logout-all', { keepCurrent: !!keepCurrent }).then(function (data) {
      if (!keepCurrent) clearSession();
      return data;
    });
  }

  function updateProfile(patch) {
    return apiRequest('PATCH', '/api/account/profile', patch).then(function (data) {
      setCachedUser(data.user);
      notifyAuthChange(data.user);
      return data;
    });
  }

  function changePassword(currentPassword, newPassword) {
    return apiRequest('POST', '/api/account/password', { currentPassword: currentPassword, newPassword: newPassword }, { keepSessionOn401: true });
  }

  function listSessions() {
    return apiRequest('GET', '/api/account/sessions');
  }

  function revokeSession(sessionId) {
    return apiRequest('DELETE', '/api/account/sessions/' + encodeURIComponent(sessionId));
  }

  function deleteAccount(password) {
    return apiRequest('DELETE', '/api/account', { password: password }, { keepSessionOn401: true }).then(function (data) {
      clearSession();
      return data;
    });
  }

  function listProjects() {
    return apiRequest('GET', '/api/projects');
  }

  function createProject(proj) {
    return apiRequest('POST', '/api/projects', proj);
  }

  function updateProject(id, patch) {
    return apiRequest('PATCH', '/api/projects/' + encodeURIComponent(id), patch);
  }

  function deleteProject(id) {
    return apiRequest('DELETE', '/api/projects/' + encodeURIComponent(id));
  }

  // Discount code: typed on the pricing page or part of a link. The server decides if it works and what it costs.
  var DEAL_KEY = 'bricksmith_deal';
  function getDeal() {
    try { return JSON.parse(sessionStorage.getItem(DEAL_KEY) || 'null'); } catch (e) { return null; }
  }
  function setDeal(deal) {
    try {
      if (deal) sessionStorage.setItem(DEAL_KEY, JSON.stringify(deal));
      else sessionStorage.removeItem(DEAL_KEY);
    } catch (e) {}
  }
  function checkCode(code) {
    return apiRequest('POST', '/api/deal', { code: code }, { noAuth: true }).then(function (data) {
      var deal = { code: code, left: data.left, cents: data.firstMonthCents };
      setDeal(deal);
      return deal;
    }, function (err) {
      setDeal(null);
      throw err;
    });
  }
  function dealPrice(plan) {
    var deal = getDeal();
    return deal && deal.cents && deal.cents[plan] ? '$' + (deal.cents[plan] / 100).toFixed(2) : '';
  }

  function startCheckout(plan, interval) {
    var body = { plan: plan, interval: interval === 'year' ? 'year' : 'month' };
    var deal = getDeal();
    if (deal && body.interval === 'month') body.code = deal.code;
    return apiRequest('POST', '/api/create-checkout-session', body).then(function (data) {
      if (window.bsSee) window.bsSee('checkout', body && body.plan);
      if (!data || !data.url) throw new Error('Could not start Stripe checkout.');
      window.location.href = data.url;
      return data;
    });
  }

  function openBillingPortal() {
    return apiRequest('POST', '/api/billing-portal', {}).then(function (data) {
      if (!data || !data.url) throw new Error('Could not open billing portal.');
      window.location.href = data.url;
      return data;
    });
  }

  function cancelSubscription(immediate) {
    return apiRequest('POST', '/api/billing/cancel', { immediate: !!immediate }).then(function (data) {
      if (data && data.user) {
        setCachedUser(data.user);
        notifyAuthChange(data.user);
      }
      return data;
    });
  }

  function resumeSubscription() {
    return apiRequest('POST', '/api/billing/resume', {}).then(function (data) {
      if (data && data.user) {
        setCachedUser(data.user);
        notifyAuthChange(data.user);
      }
      return data;
    });
  }

  function getDownloads() {
    return apiRequest('GET', '/api/downloads');
  }

  // --- UI Helpers ---

  var toastTimer = null;
  function toast(message, kind) {
    var el = document.getElementById('bs-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bs-toast';
      el.className = 'bs-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.className = 'bs-toast show' + (kind === 'error' ? ' error' : kind === 'ok' ? ' ok' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 3600);
  }

  function createBrickAvatar(color, size) {
    var span = document.createElement('span');
    span.className = 'mini-brick' + (size ? ' ' + size : '');
    span.style.setProperty('--brick-color', color || '#ff6a13');
    span.setAttribute('aria-hidden', 'true');
    return span;
  }

  function renderHeaderAuth(container, opts) {
    if (!container) return;
    opts = opts || {};
    var user = getToken() ? getCachedUser() : null;
    container.textContent = '';
    var drawer = document.getElementById('nav-drawer');
    var drawerAcc = drawer && drawer.querySelector('[data-drawer-account]');
    var drawerOut = drawer && drawer.querySelector('[data-drawer-logout]');
    if (drawerOut) drawerOut.remove();
    if (drawerAcc) {
      drawerAcc.textContent = user ? 'My account' : 'Log in';
      drawerAcc.href = user ? 'account.html' : 'account.html?mode=login';
    }

    if (!user) {
      var loginBtn = document.createElement('button');
      loginBtn.type = 'button';
      loginBtn.className = 'btn small login-btn';
      loginBtn.textContent = 'Log in';
      loginBtn.addEventListener('click', function () {
        if (opts.onLoginClick) opts.onLoginClick();
        else openAuthModal('login');
      });

      var signupBtn = document.createElement('button');
      signupBtn.type = 'button';
      signupBtn.className = 'btn primary small';
      signupBtn.textContent = 'Start free';
      signupBtn.addEventListener('click', function () {
        if (opts.onSignupClick) opts.onSignupClick();
        else openAuthModal('signup');
      });

      container.appendChild(loginBtn);
      container.appendChild(signupBtn);
      return;
    }

    var pill = document.createElement('a');
    pill.href = 'account.html';
    pill.className = 'user-pill' + (opts.activeAccount ? ' active' : '');
    pill.appendChild(createBrickAvatar(user.avatarColor));
    var nameSpan = document.createElement('span');
    nameSpan.className = 'user-pill-name';
    nameSpan.textContent = user.displayName || ('@' + user.username);
    pill.appendChild(nameSpan);

    var outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.className = 'btn small ghost-btn logout-btn';
    outBtn.textContent = 'Log out';
    if (drawer) {
      var dOut = document.createElement('button');
      dOut.type = 'button';
      dOut.setAttribute('data-drawer-logout', '');
      dOut.textContent = 'Log out';
      dOut.addEventListener('click', function () { outBtn.click(); });
      drawer.appendChild(dOut);
    }
    outBtn.addEventListener('click', function () {
      outBtn.disabled = true;
      logout().then(function () {
        toast('Signed out.', 'ok');
        if (opts.onLogout) opts.onLogout();
      });
    });

    container.appendChild(pill);
    container.appendChild(outBtn);
  }

  // --- Reusable Auth Modal (for index.html) ---

  var modalState = {
    mode: 'signup',
    waitlistPlan: '',
    onSuccess: null,
  };

  function ensureModal() {
    var backdrop = document.getElementById('bs-auth-modal');
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = 'bs-auth-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'bs-modal-title');

    backdrop.innerHTML =
      '<div class="modal-card">' +
        '<div class="modal-head">' +
          '<div class="modal-brand"><span class="brick" aria-hidden="true"></span><span class="tag" id="bs-modal-tag">Bricksmith Account</span></div>' +
          '<button type="button" class="modal-close" aria-label="Close">&times;</button>' +
        '</div>' +
        '<div class="modal-tabs" role="tablist">' +
          '<button type="button" class="tab-btn" data-tab="signup" role="tab">Create account</button>' +
          '<button type="button" class="tab-btn" data-tab="login" role="tab">Log in</button>' +
        '</div>' +
        '<h2 id="bs-modal-title" class="modal-title"></h2>' +
        '<p id="bs-modal-sub" class="muted modal-sub"></p>' +
        '<div id="bs-modal-plan-note" class="plan-pill-note" hidden></div>' +
        '<div id="bs-modal-error" class="form-alert error" role="alert" hidden></div>' +
        '<form id="bs-modal-form" class="auth-form" novalidate>' +
          '<div class="field signup-only">' +
            '<label for="m-username">Username</label>' +
            '<input id="m-username" name="username" type="text" autocomplete="username" placeholder="BrickBuilder" maxlength="24" required>' +
            '<span class="hint">3-24 letters, numbers, or underscores.</span>' +
          '</div>' +
          '<div class="field signup-only">' +
            '<label for="m-email">Email</label>' +
            '<input id="m-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required>' +
          '</div>' +
          '<div class="field login-only">' +
            '<label for="m-identifier">Email or username</label>' +
            '<input id="m-identifier" name="identifier" type="text" autocomplete="username" placeholder="you@example.com or BrickBuilder" maxlength="254" required>' +
          '</div>' +
          '<div class="field">' +
            '<label for="m-password">Password</label>' +
            '<div class="pw-wrap">' +
              '<input id="m-password" name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters" maxlength="128" required>' +
              '<button type="button" class="pw-toggle" aria-label="Show password">Show</button>' +
            '</div>' +
          '</div>' +
          '<div class="field signup-only">' +
            '<label for="m-roblox">Roblox username <span class="muted">(optional)</span></label>' +
            '<input id="m-roblox" name="robloxUsername" type="text" placeholder="YourRobloxName" maxlength="20">' +
          '</div>' +
          '<button type="submit" id="bs-modal-submit" class="btn primary wide"></button>' +
        '</form>' +
        '<p class="fine modal-foot">It is free. No card needed.</p>' +
      '</div>';

    document.body.appendChild(backdrop);

    backdrop.querySelector('.modal-close').addEventListener('click', closeAuthModal);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeAuthModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !backdrop.hidden) closeAuthModal();
    });

    var tabs = backdrop.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        setModalMode(this.getAttribute('data-tab'));
      });
    }

    var pwBtn = backdrop.querySelector('.pw-toggle');
    var pwInput = backdrop.querySelector('#m-password');
    pwBtn.addEventListener('click', function () {
      var show = pwInput.type === 'password';
      pwInput.type = show ? 'text' : 'password';
      pwBtn.textContent = show ? 'Hide' : 'Show';
    });

    var form = backdrop.querySelector('#bs-modal-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = backdrop.querySelector('#bs-modal-error');
      var submitBtn = backdrop.querySelector('#bs-modal-submit');
      errEl.hidden = true;
      errEl.textContent = '';

      var mode = modalState.mode;
      submitBtn.disabled = true;
      submitBtn.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…';

      var req;
      if (mode === 'signup') {
        req = signup({
          username: backdrop.querySelector('#m-username').value.trim(),
          email: backdrop.querySelector('#m-email').value.trim(),
          password: pwInput.value,
          robloxUsername: backdrop.querySelector('#m-roblox').value.trim(),
          waitlistPlan: modalState.waitlistPlan || '',
        });
      } else {
        req = login({
          identifier: backdrop.querySelector('#m-identifier').value.trim(),
          password: pwInput.value,
        });
      }

      req.then(function (data) {
        var after = function () {
          closeAuthModal();
          toast(mode === 'signup' ? 'Welcome to Bricksmith, ' + data.user.displayName + '!' : 'Welcome back, ' + data.user.displayName + '!', 'ok');
          if (modalState.onSuccess) modalState.onSuccess(data.user);
        };
        if (mode === 'login' && modalState.waitlistPlan && data.user.waitlistPlan !== modalState.waitlistPlan) {
          return updateProfile({ waitlistPlan: modalState.waitlistPlan }).then(after, after);
        }
        after();
      }).catch(function (err) {
        errEl.textContent = err.message || 'Something went wrong.';
        errEl.hidden = false;
      }).finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = modalState.mode === 'signup' ? 'Create free account' : 'Log in';
      });
    });

    return backdrop;
  }

  function setModalMode(mode) {
    modalState.mode = mode === 'login' ? 'login' : 'signup';
    var backdrop = ensureModal();
    var isSignup = modalState.mode === 'signup';

    backdrop.querySelector('#bs-modal-title').textContent = isSignup ? 'Create a free account' : 'Log in';
    backdrop.querySelector('#bs-modal-sub').textContent = isSignup
      ? 'Then you can download the app for Windows or Mac.'
      : 'Sign in with your email or username to open your builder dashboard.';
    backdrop.querySelector('#bs-modal-submit').textContent = isSignup ? 'Create free account' : 'Log in';
    backdrop.querySelector('#m-password').setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');

    var errEl = backdrop.querySelector('#bs-modal-error');
    errEl.hidden = true;
    errEl.textContent = '';

    var tabs = backdrop.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-tab') === modalState.mode;
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }

    var signupFields = backdrop.querySelectorAll('.signup-only');
    for (var j = 0; j < signupFields.length; j++) signupFields[j].hidden = !isSignup;
    var loginFields = backdrop.querySelectorAll('.login-only');
    for (var k = 0; k < loginFields.length; k++) loginFields[k].hidden = isSignup;

    var planNote = backdrop.querySelector('#bs-modal-plan-note');
    if (modalState.waitlistPlan && PLAN_META[modalState.waitlistPlan]) {
      var pm = PLAN_META[modalState.waitlistPlan];
      planNote.textContent = 'You picked ' + pm.name + ' (' + pm.price + '). First make an account or log in.';
      planNote.hidden = false;
    } else {
      planNote.hidden = true;
    }

    setTimeout(function () {
      var first = backdrop.querySelector(isSignup ? '#m-username' : '#m-identifier');
      if (first) first.focus();
    }, 20);
  }

  function openAuthModal(mode, opts) {
    opts = opts || {};
    modalState.waitlistPlan = opts.waitlistPlan || '';
    modalState.onSuccess = opts.onSuccess || null;
    var backdrop = ensureModal();
    backdrop.querySelector('#bs-modal-form').reset();
    backdrop.querySelector('#m-password').type = 'password';
    backdrop.querySelector('.pw-toggle').textContent = 'Show';
    backdrop.hidden = false;
    document.body.classList.add('modal-open');
    setModalMode(mode || 'signup');
  }

  function closeAuthModal() {
    var backdrop = document.getElementById('bs-auth-modal');
    if (backdrop) backdrop.hidden = true;
    document.body.classList.remove('modal-open');
  }

  window.BricksmithAuth = {
    AVATAR_COLORS: AVATAR_COLORS,
    PLAN_META: PLAN_META,
    getApiBase: getApiBase,
    getToken: getToken,
    getCachedUser: getCachedUser,
    fetchMe: fetchMe,
    signup: signup,
    login: login,
    logout: logout,
    logoutAll: logoutAll,
    updateProfile: updateProfile,
    changePassword: changePassword,
    listSessions: listSessions,
    revokeSession: revokeSession,
    deleteAccount: deleteAccount,
    listProjects: listProjects,
    createProject: createProject,
    updateProject: updateProject,
    deleteProject: deleteProject,
    startCheckout: startCheckout,
    getDeal: getDeal,
    checkCode: checkCode,
    dealPrice: dealPrice,
    openBillingPortal: openBillingPortal,
    cancelSubscription: cancelSubscription,
    resumeSubscription: resumeSubscription,
    getDownloads: getDownloads,
    toast: toast,
    createBrickAvatar: createBrickAvatar,
    renderHeaderAuth: renderHeaderAuth,
    openAuthModal: openAuthModal,
    closeAuthModal: closeAuthModal,
  };
})();
