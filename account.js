(function () {
  var Auth = window.BricksmithAuth;
  var cfg = window.BRICKSMITH || {};
  var buyLinks = cfg.BUY || {};

  var headerAuth = document.getElementById('header-auth');
  var loadingEl = document.getElementById('auth-loading');
  var gateEl = document.getElementById('auth-gate');
  var dashEl = document.getElementById('dashboard');

  var currentUser = null;
  var selectedColor = '#ff6a13';
  var projectsCache = [];
  var activeFilter = 'all';
  var gateMode = 'signup';
  var billingInterval = 'month';

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  function formatDate(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
  }

  function formatRelative(ts) {
    if (!ts) return '';
    var diff = Math.max(0, Date.now() - ts);
    var mins = Math.floor(diff / 60000);
    if (mins < 2) return 'just now';
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    var days = Math.floor(hrs / 24);
    if (days < 14) return days + 'd ago';
    return formatDate(ts);
  }

  function setAlert(el, msg, kind) {
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.textContent = msg;
    el.className = 'form-alert ' + (kind || 'error');
    el.hidden = false;
  }

  // --- Auth Gate (logged out) ---

  function setGateMode(mode) {
    gateMode = mode === 'login' ? 'login' : 'signup';
    var isSignup = gateMode === 'signup';
    document.getElementById('gate-title').textContent = isSignup ? 'Create your Bricksmith account' : 'Log in to Bricksmith';
    document.getElementById('gate-sub').textContent = isSignup
      ? 'Free to join. Save Roblox game ideas, customize your builder profile, and reserve a plan for launch.'
      : 'Welcome back. Sign in with your email or username.';
    document.getElementById('gate-submit').textContent = isSignup ? 'Create free account' : 'Log in';
    document.getElementById('g-password').setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    setAlert(document.getElementById('gate-error'), '');

    var tabs = document.querySelectorAll('[data-gate-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-gate-tab') === gateMode;
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    var su = document.querySelectorAll('.gate-signup-only');
    for (var j = 0; j < su.length; j++) su[j].hidden = !isSignup;
    var lo = document.querySelectorAll('.gate-login-only');
    for (var k = 0; k < lo.length; k++) lo[k].hidden = isSignup;
  }

  var gateTabs = document.querySelectorAll('[data-gate-tab]');
  for (var t = 0; t < gateTabs.length; t++) {
    gateTabs[t].addEventListener('click', function () {
      setGateMode(this.getAttribute('data-gate-tab'));
    });
  }

  document.getElementById('g-pw-toggle').addEventListener('click', function () {
    var inp = document.getElementById('g-password');
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
  });

  document.getElementById('gate-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var errEl = document.getElementById('gate-error');
    var btn = document.getElementById('gate-submit');
    setAlert(errEl, '');
    btn.disabled = true;
    btn.textContent = gateMode === 'signup' ? 'Creating account…' : 'Signing in…';

    var req = gateMode === 'signup'
      ? Auth.signup({
          username: document.getElementById('g-username').value.trim(),
          email: document.getElementById('g-email').value.trim(),
          password: document.getElementById('g-password').value,
          robloxUsername: document.getElementById('g-roblox').value.trim(),
        })
      : Auth.login({
          identifier: document.getElementById('g-identifier').value.trim(),
          password: document.getElementById('g-password').value,
        });

    req.then(function () {
      document.getElementById('gate-form').reset();
      Auth.toast(gateMode === 'signup' ? 'Account created!' : 'Signed in!', 'ok');
      boot();
    }).catch(function (err) {
      setAlert(errEl, err.message || 'Could not complete request.', 'error');
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = gateMode === 'signup' ? 'Create free account' : 'Log in';
    });
  });

  // --- Dashboard Tabs ---

  function setDashTab(name) {
    var tabs = document.querySelectorAll('[data-dash-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-dash-tab') === name;
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    var panels = document.querySelectorAll('[data-panel]');
    for (var j = 0; j < panels.length; j++) {
      panels[j].hidden = panels[j].getAttribute('data-panel') !== name;
    }
    if (name === 'security') loadSessions();
    if (name === 'projects') loadProjects();
  }

  var dashTabs = document.querySelectorAll('[data-dash-tab]');
  for (var dt = 0; dt < dashTabs.length; dt++) {
    dashTabs[dt].addEventListener('click', function () {
      setDashTab(this.getAttribute('data-dash-tab'));
    });
  }

  // --- Render Profile & Hero ---

  function renderColorSwatches() {
    var row = document.getElementById('color-swatches');
    row.textContent = '';
    for (var i = 0; i < Auth.AVATAR_COLORS.length; i++) {
      (function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch' + (selectedColor === c.hex ? ' selected' : '');
        btn.style.background = c.hex;
        btn.title = c.name;
        btn.setAttribute('aria-label', c.name);
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', selectedColor === c.hex ? 'true' : 'false');
        btn.addEventListener('click', function () {
          selectedColor = c.hex;
          document.getElementById('dash-avatar').style.setProperty('--brick-color', c.hex);
          renderColorSwatches();
        });
        row.appendChild(btn);
      })(Auth.AVATAR_COLORS[i]);
    }
  }

  function renderUser(user, meta) {
    currentUser = user;
    selectedColor = user.avatarColor || '#ff6a13';

    document.getElementById('dash-avatar').style.setProperty('--brick-color', selectedColor);
    document.getElementById('dash-display-name').textContent = user.displayName || user.username;
    document.getElementById('dash-handle').textContent = '@' + user.username;
    document.getElementById('dash-since').textContent = formatDate(user.createdAt);

    var badge = document.getElementById('dash-plan-badge');
    if (user.plan && user.plan !== 'free' && Auth.PLAN_META[user.plan]) {
      badge.textContent = Auth.PLAN_META[user.plan].name + ' Plan';
    } else if (user.waitlistPlan && Auth.PLAN_META[user.waitlistPlan]) {
      badge.textContent = 'Reserved: ' + Auth.PLAN_META[user.waitlistPlan].name;
    } else {
      badge.textContent = 'Free Account';
    }

    var rWrap = document.getElementById('dash-roblox-wrap');
    var rLink = document.getElementById('dash-roblox-link');
    if (user.robloxUsername) {
      rLink.textContent = 'Roblox: ' + user.robloxUsername;
      rLink.href = 'https://www.roblox.com/search/users?keyword=' + encodeURIComponent(user.robloxUsername);
      rWrap.hidden = false;
    } else {
      rWrap.hidden = true;
    }

    var bioEl = document.getElementById('dash-bio');
    if (user.bio) {
      bioEl.textContent = user.bio;
      bioEl.hidden = false;
    } else {
      bioEl.hidden = true;
    }

    if (meta) {
      document.getElementById('stat-projects').textContent = String(meta.projectsCount || 0);
      document.getElementById('stat-sessions').textContent = String(meta.sessionsCount || 1);
    }

    // Profile form values
    document.getElementById('p-display').value = user.displayName || '';
    document.getElementById('p-username').value = user.username || '';
    document.getElementById('p-roblox').value = user.robloxUsername || '';
    document.getElementById('p-ai').value = user.preferredAi || 'bricksmith';
    document.getElementById('p-bio').value = user.bio || '';
    document.getElementById('p-email').value = user.email || '';
    renderColorSwatches();

    // Licence & plan panel
    var hasPaidPlan = Boolean(user.plan && user.plan !== 'free' && Auth.PLAN_META[user.plan]);
    var planTag = document.getElementById('plan-section-tag');
    var planDesc = document.getElementById('plan-section-desc');
    var billingBtn = document.getElementById('billing-portal-btn');
    var cancelBtn = document.getElementById('cancel-sub-btn');
    var resumeBtn = document.getElementById('resume-sub-btn');
    if (planTag) planTag.textContent = cfg.STRIPE_CHECKOUT ? 'Plans & billing' : 'Plans & launch waitlist';
    if (planDesc) {
      var curLabel = hasPaidPlan ? (Auth.PLAN_META[user.plan].name + ' plan') : 'Free account';
      planDesc.textContent = cfg.STRIPE_CHECKOUT
        ? ('Current plan: ' + curLabel + '. Every paid plan includes Bricksmith AI and bills monthly via Stripe. Refunds immediately end access.')
        : ('Current plan: ' + curLabel + '. Reserving a plan puts you in line for launch — no charge today, and we\'ll email you as soon as checkout opens.');
    }
    if (billingBtn) billingBtn.hidden = !(cfg.STRIPE_CHECKOUT && user.hasBilling);
    if (cancelBtn) cancelBtn.hidden = !(cfg.STRIPE_CHECKOUT && user.hasSubscription && !user.cancelAtPeriodEnd);
    if (resumeBtn) resumeBtn.hidden = !(cfg.STRIPE_CHECKOUT && user.hasSubscription && user.cancelAtPeriodEnd);
    var topManageBtn = document.getElementById('top-manage-sub-btn');
    if (topManageBtn) {
      topManageBtn.textContent = hasPaidPlan ? 'Manage / Cancel subscription' : 'Choose a plan';
    }

    var resStatus = document.getElementById('plan-reserve-status');
    if (resStatus) {
      if (hasPaidPlan) {
        var activePm = Auth.PLAN_META[user.plan];
        var dateNote = user.periodEnd ? formatDate(user.periodEnd) : '';
        if (!user.hasSubscription && cfg.STRIPE_CHECKOUT) {
          resStatus.textContent = activePm.name + ' (' + activePm.price + ') — active from earlier test/manual grant (no live Stripe billing attached yet; pick a plan below to subscribe via Live Stripe).';
        } else if (user.cancelAtPeriodEnd) {
          resStatus.textContent = activePm.name + ' (' + activePm.price + ') — scheduled to cancel' + (dateNote ? (' on ' + dateNote) : ' at end of billing period') + '. You keep access until then.';
        } else {
          resStatus.textContent = 'Active subscription: ' + activePm.name + ' (' + activePm.price + ')' + (dateNote ? (' · renews ' + dateNote) : ' · billed monthly via Stripe.');
        }
        resStatus.hidden = false;
      } else if (!cfg.STRIPE_CHECKOUT && user.waitlistPlan && Auth.PLAN_META[user.waitlistPlan]) {
        var pm = Auth.PLAN_META[user.waitlistPlan];
        var posStr = user.waitlistPosition ? (' (spot #' + user.waitlistPosition + ' in line)') : '';
        resStatus.textContent = 'Reserved: ' + pm.name + ' (' + pm.price + ')' + posStr + ' — we\'ll email ' + user.email + ' when checkout opens.';
        resStatus.hidden = false;
      } else {
        resStatus.hidden = true;
      }
    }
    document.getElementById('lic-input').value = user.licenceKey || '';
    renderMiniPlans();
    renderDownloads(hasPaidPlan);
    renderHeader();
  }

  function renderHeader() {
    Auth.renderHeaderAuth(headerAuth, {
      activeAccount: true,
      onLoginClick: function () { setGateMode('login'); },
      onSignupClick: function () { setGateMode('signup'); },
      onLogout: function () { showLoggedOut(); },
    });
  }

  document.getElementById('profile-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var alertEl = document.getElementById('profile-alert');
    var btn = document.getElementById('profile-save-btn');
    setAlert(alertEl, '');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    Auth.updateProfile({
      displayName: document.getElementById('p-display').value.trim(),
      username: document.getElementById('p-username').value.trim(),
      robloxUsername: document.getElementById('p-roblox').value.trim(),
      preferredAi: document.getElementById('p-ai').value,
      bio: document.getElementById('p-bio').value.trim(),
      avatarColor: selectedColor,
    }).then(function (data) {
      renderUser(data.user);
      Auth.toast('Profile saved!', 'ok');
    }).catch(function (err) {
      setAlert(alertEl, err.message || 'Could not update profile.', 'error');
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Save profile';
    });
  });

  // --- Mini Plans (Reservation / Upgrade) ---

  var accBillingToggle = document.getElementById('acc-billing-toggle');
  if (accBillingToggle) {
    accBillingToggle.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-interval]');
      if (!btn) return;
      billingInterval = btn.getAttribute('data-interval') === 'year' ? 'year' : 'month';
      var btns = accBillingToggle.querySelectorAll('.bill-btn');
      for (var i = 0; i < btns.length; i++) {
        var active = btns[i].getAttribute('data-interval') === billingInterval;
        btns[i].classList.toggle('active', active);
        btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      renderMiniPlans();
    });
  }

  function renderMiniPlans() {
    var wrap = document.getElementById('mini-plans');
    wrap.textContent = '';
    var isYear = billingInterval === 'year';
    var keys = ['starter', 'creator', 'pro', 'studio'];
    for (var i = 0; i < keys.length; i++) {
      (function (key) {
        var pm = Auth.PLAN_META[key];
        var isActive = currentUser && currentUser.plan === key;
        var isReserved = !cfg.STRIPE_CHECKOUT && currentUser && currentUser.waitlistPlan === key;
        var card = document.createElement('div');
        card.className = 'mini-plan' + ((isActive || isReserved) ? ' selected' : '');

        var h3 = document.createElement('h3');
        h3.textContent = pm.name;
        var price = document.createElement('div');
        price.className = 'mini-price';
        price.textContent = isYear ? (pm.yearlyAmt + '/mo') : pm.price;
        var sub = document.createElement('div');
        sub.className = 'mini-price-sub';
        sub.textContent = isYear ? (pm.yearlyTotal + ' · ' + pm.yearlySave) : '';
        sub.hidden = !isYear;
        var ai = document.createElement('p');
        ai.className = 'muted mini-ai';
        ai.textContent = pm.ai;

        var url = buyLinks[key] || '';
        var action;
        if (/^https:\/\//.test(url)) {
          action = document.createElement('a');
          action.href = url;
          action.rel = 'noopener';
          action.className = 'btn primary small wide';
          action.textContent = 'Choose ' + pm.name;
        } else if (cfg.STRIPE_CHECKOUT) {
          var isActiveSub = currentUser && currentUser.plan === key && currentUser.hasSubscription;
          action = document.createElement('button');
          action.type = 'button';
          action.className = 'btn small wide' + (isActiveSub ? ' reserved' : ' primary');
          action.textContent = isActiveSub ? 'Current plan ✓' : ('Choose ' + pm.name + (isYear ? ' (Yearly)' : ''));
          action.disabled = isActiveSub;
          action.addEventListener('click', function () {
            action.disabled = true;
            action.textContent = 'Opening checkout…';
            Auth.startCheckout(key, billingInterval).catch(function (err) {
              action.disabled = false;
              action.textContent = 'Choose ' + pm.name + (isYear ? ' (Yearly)' : '');
              Auth.toast(err.message || 'Could not start checkout.', 'error');
            });
          });
        } else {
          action = document.createElement('button');
          action.type = 'button';
          action.className = 'btn small wide' + (isReserved ? ' reserved' : ' primary');
          action.textContent = isReserved ? 'Reserved ✓' : 'Reserve ' + pm.name;
          action.addEventListener('click', function () {
            var nextPlan = isReserved ? '' : key;
            action.disabled = true;
            Auth.updateProfile({ waitlistPlan: nextPlan }).then(function (data) {
              renderUser(data.user);
              Auth.toast(nextPlan ? 'Reserved ' + pm.name + '!' : 'Reservation cleared.', 'ok');
            }).catch(function (err) {
              Auth.toast(err.message || 'Could not update plan.', 'error');
            }).finally(function () {
              action.disabled = false;
            });
          });
        }

        card.appendChild(h3);
        card.appendChild(price);
        card.appendChild(sub);
        card.appendChild(ai);
        card.appendChild(action);
        wrap.appendChild(card);
      })(keys[i]);
    }
  }

  var topManageSubBtn = document.getElementById('top-manage-sub-btn');
  if (topManageSubBtn) {
    topManageSubBtn.addEventListener('click', function () {
      setDashTab('plan');
      var el = document.querySelector('[data-panel="plan"]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  var billingPortalBtn = document.getElementById('billing-portal-btn');
  if (billingPortalBtn) {
    billingPortalBtn.addEventListener('click', function () {
      billingPortalBtn.disabled = true;
      billingPortalBtn.textContent = 'Opening…';
      Auth.openBillingPortal().catch(function (err) {
        billingPortalBtn.disabled = false;
        billingPortalBtn.textContent = 'Manage billing';
        Auth.toast(err.message || 'Could not open billing portal.', 'error');
      });
    });
  }

  var cancelSubBtn = document.getElementById('cancel-sub-btn');
  if (cancelSubBtn) {
    cancelSubBtn.addEventListener('click', function () {
      if (!confirm('Cancel your Bricksmith subscription? You will not be billed again and your plan will end at the close of this billing period.')) return;
      cancelSubBtn.disabled = true;
      cancelSubBtn.textContent = 'Cancelling…';
      Auth.cancelSubscription(false).then(function (data) {
        if (data && data.user) renderUser(data.user);
        Auth.toast('Subscription cancelled — no further charges.', 'ok');
      }).catch(function (err) {
        Auth.toast(err.message || 'Could not cancel subscription.', 'error');
      }).finally(function () {
        cancelSubBtn.disabled = false;
        cancelSubBtn.textContent = 'Cancel subscription';
      });
    });
  }

  var resumeSubBtn = document.getElementById('resume-sub-btn');
  if (resumeSubBtn) {
    resumeSubBtn.addEventListener('click', function () {
      resumeSubBtn.disabled = true;
      resumeSubBtn.textContent = 'Resuming…';
      Auth.resumeSubscription().then(function (data) {
        if (data && data.user) renderUser(data.user);
        Auth.toast('Subscription resumed!', 'ok');
      }).catch(function (err) {
        Auth.toast(err.message || 'Could not resume subscription.', 'error');
      }).finally(function () {
        resumeSubBtn.disabled = false;
        resumeSubBtn.textContent = 'Resume subscription';
      });
    });
  }

  function renderDownloads(hasPaidPlan) {
    var descEl = document.getElementById('download-desc');
    var actionsEl = document.getElementById('download-actions');
    var noteEl = document.getElementById('download-note');
    if (!actionsEl) return;
    actionsEl.textContent = '';
    if (noteEl) noteEl.hidden = true;

    if (descEl) descEl.textContent = 'Loading download links…';
    Auth.getDownloads().then(function (dl) {
      actionsEl.textContent = '';
      var hasAny = !!(dl && (dl.windowsUrl || dl.macUrl));
      if (!hasAny) {
        if (descEl) descEl.textContent = 'Your account is ready! Installers will appear here as soon as the next release is published.';
        return;
      }
      if (descEl) {
        descEl.textContent = hasPaidPlan
          ? ('Bricksmith' + (dl.version ? ' v' + dl.version : '') + ' · Sign in with your Bricksmith account when the app opens — your plan and Bricksmith AI licence sync automatically.')
          : ('Bricksmith' + (dl.version ? ' v' + dl.version : '') + ' (Free Plan) · Sign in inside the app and connect your own AI key or subscription in Settings. Includes 1 game project, Roblox Studio, and Blender 3D models.');
      }
      if (dl.windowsUrl) {
        var winA = document.createElement('a');
        winA.href = dl.windowsUrl;
        winA.className = 'btn primary';
        winA.textContent = 'Download for Windows (.zip)';
        winA.rel = 'noopener';
        actionsEl.appendChild(winA);
      }
      if (dl.macUrl) {
        var macA = document.createElement('a');
        macA.href = dl.macUrl;
        macA.className = 'btn';
        macA.textContent = 'Download for Mac (.zip)';
        macA.rel = 'noopener';
        actionsEl.appendChild(macA);
      }
      if (noteEl) noteEl.hidden = false;
    }).catch(function () {
      if (descEl) descEl.textContent = 'Could not load download links right now. Please refresh in a moment.';
    });
  }

  var copyMacCmdBtn = document.getElementById('copy-mac-cmd-btn');
  if (copyMacCmdBtn) {
    copyMacCmdBtn.addEventListener('click', function () {
      var cmd = (document.getElementById('mac-cmd-code') || {}).textContent || '';
      if (!cmd) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(function () {
          Auth.toast('Mac install command copied! Paste it into Terminal.', 'ok');
        }, function () {
          Auth.toast('Select and copy the command manually.', 'error');
        });
      }
    });
  }

  // --- Licence Key Vault ---

  document.getElementById('lic-toggle').addEventListener('click', function () {
    var inp = document.getElementById('lic-input');
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
  });

  document.getElementById('lic-copy-btn').addEventListener('click', function () {
    var val = document.getElementById('lic-input').value.trim();
    if (!val) {
      Auth.toast('No licence key saved yet.', 'error');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () {
        Auth.toast('Licence key copied!', 'ok');
      }, function () {
        Auth.toast('Could not copy automatically — reveal and copy manually.', 'error');
      });
    } else {
      Auth.toast('Reveal the key to copy it.', 'ok');
    }
  });

  document.getElementById('licence-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var alertEl = document.getElementById('licence-alert');
    var btn = document.getElementById('lic-save-btn');
    setAlert(alertEl, '');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    Auth.updateProfile({ licenceKey: document.getElementById('lic-input').value.trim() })
      .then(function (data) {
        renderUser(data.user);
        Auth.toast(data.user.licenceKey ? 'Licence key saved.' : 'Licence key cleared.', 'ok');
      })
      .catch(function (err) {
        setAlert(alertEl, err.message || 'Could not save licence key.', 'error');
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = 'Save key';
      });
  });

  // --- Game Ideas / Projects ---

  var prjForm = document.getElementById('project-form');

  function openProjectForm(proj) {
    setAlert(document.getElementById('project-alert'), '');
    if (proj) {
      document.getElementById('project-form-heading').textContent = 'Edit game idea';
      document.getElementById('prj-id').value = proj.id;
      document.getElementById('prj-title').value = proj.title;
      document.getElementById('prj-genre').value = proj.genre || '';
      document.getElementById('prj-status').value = proj.status || 'idea';
      document.getElementById('prj-url').value = proj.robloxUrl || '';
      document.getElementById('prj-pitch').value = proj.pitch || '';
    } else {
      document.getElementById('project-form-heading').textContent = 'Add a game idea';
      prjForm.reset();
      document.getElementById('prj-id').value = '';
    }
    prjForm.hidden = false;
    document.getElementById('prj-title').focus();
  }

  document.getElementById('toggle-new-project').addEventListener('click', function () {
    if (!prjForm.hidden && !document.getElementById('prj-id').value) prjForm.hidden = true;
    else openProjectForm(null);
  });
  document.getElementById('empty-new-project').addEventListener('click', function () {
    openProjectForm(null);
  });
  document.getElementById('project-cancel-btn').addEventListener('click', function () {
    prjForm.hidden = true;
  });

  prjForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var alertEl = document.getElementById('project-alert');
    var btn = document.getElementById('project-save-btn');
    setAlert(alertEl, '');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    var id = document.getElementById('prj-id').value;
    var payload = {
      title: document.getElementById('prj-title').value.trim(),
      genre: document.getElementById('prj-genre').value.trim(),
      status: document.getElementById('prj-status').value,
      robloxUrl: document.getElementById('prj-url').value.trim(),
      pitch: document.getElementById('prj-pitch').value.trim(),
    };

    var req = id ? Auth.updateProject(id, payload) : Auth.createProject(payload);
    req.then(function () {
      prjForm.hidden = true;
      Auth.toast(id ? 'Game idea updated!' : 'Game idea added!', 'ok');
      loadProjects();
    }).catch(function (err) {
      setAlert(alertEl, err.message || 'Could not save game idea.', 'error');
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Save game idea';
    });
  });

  var filterChips = document.querySelectorAll('#project-filters .filter-chip');
  for (var fc = 0; fc < filterChips.length; fc++) {
    filterChips[fc].addEventListener('click', function () {
      activeFilter = this.getAttribute('data-filter');
      for (var k = 0; k < filterChips.length; k++) {
        filterChips[k].classList.toggle('active', filterChips[k] === this);
      }
      renderProjects();
    });
  }

  function loadProjects() {
    Auth.listProjects().then(function (data) {
      projectsCache = data.projects || [];
      document.getElementById('stat-projects').textContent = String(projectsCache.length);
      renderProjects();
    }).catch(function () {});
  }

  function renderProjects() {
    var listEl = document.getElementById('projects-list');
    var emptyEl = document.getElementById('projects-empty');
    listEl.textContent = '';

    var items = projectsCache.filter(function (p) {
      return activeFilter === 'all' || p.status === activeFilter;
    });

    if (!items.length) {
      emptyEl.hidden = false;
      emptyEl.querySelector('p').textContent = projectsCache.length
        ? 'No game ideas match that status filter.'
        : 'No game ideas saved here yet.';
      return;
    }
    emptyEl.hidden = true;

    for (var i = 0; i < items.length; i++) {
      (function (p) {
        var card = document.createElement('article');
        card.className = 'project-card';

        var top = document.createElement('div');
        top.className = 'project-top';
        var title = document.createElement('h3');
        title.textContent = p.title;
        var pill = document.createElement('span');
        pill.className = 'status-pill status-' + p.status;
        pill.textContent = p.status;
        top.appendChild(title);
        top.appendChild(pill);
        card.appendChild(top);

        if (p.genre) {
          var genre = document.createElement('div');
          genre.className = 'project-genre mono';
          genre.textContent = p.genre;
          card.appendChild(genre);
        }

        if (p.pitch) {
          var pitch = document.createElement('p');
          pitch.className = 'project-pitch';
          pitch.textContent = p.pitch;
          card.appendChild(pitch);
        }

        var foot = document.createElement('div');
        foot.className = 'project-foot';

        var meta = document.createElement('span');
        meta.className = 'muted mono';
        meta.textContent = 'Updated ' + formatRelative(p.updatedAt);
        foot.appendChild(meta);

        var actions = document.createElement('div');
        actions.className = 'project-actions';

        if (p.robloxUrl) {
          var rLink = document.createElement('a');
          rLink.href = p.robloxUrl;
          rLink.target = '_blank';
          rLink.rel = 'noopener';
          rLink.className = 'btn small';
          rLink.textContent = 'Roblox ↗';
          actions.appendChild(rLink);
        }

        var editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn small';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', function () { openProjectForm(p); });
        actions.appendChild(editBtn);

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn small danger';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', function () {
          if (!confirm('Delete "' + p.title + '"?')) return;
          delBtn.disabled = true;
          Auth.deleteProject(p.id).then(function () {
            Auth.toast('Game idea deleted.', 'ok');
            loadProjects();
          }).catch(function (err) {
            delBtn.disabled = false;
            Auth.toast(err.message || 'Could not delete.', 'error');
          });
        });
        actions.appendChild(delBtn);

        foot.appendChild(actions);
        card.appendChild(foot);
        listEl.appendChild(card);
      })(items[i]);
    }
  }

  // --- Security: Password, Sessions, Account Delete ---

  document.getElementById('pw-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var alertEl = document.getElementById('pw-alert');
    var btn = document.getElementById('pw-save-btn');
    setAlert(alertEl, '');

    var cur = document.getElementById('pw-current').value;
    var next = document.getElementById('pw-new').value;
    var conf = document.getElementById('pw-confirm').value;
    if (next !== conf) {
      setAlert(alertEl, 'New passwords do not match.', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Updating…';
    Auth.changePassword(cur, next).then(function () {
      document.getElementById('pw-form').reset();
      Auth.toast('Password updated! Other devices were signed out.', 'ok');
      loadSessions();
    }).catch(function (err) {
      setAlert(alertEl, err.message || 'Could not update password.', 'error');
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Update password';
    });
  });

  function loadSessions() {
    var listEl = document.getElementById('sessions-list');
    listEl.textContent = '';
    Auth.listSessions().then(function (data) {
      var sessions = data.sessions || [];
      document.getElementById('stat-sessions').textContent = String(sessions.length);
      for (var i = 0; i < sessions.length; i++) {
        (function (s) {
          var row = document.createElement('div');
          row.className = 'session-row';

          var info = document.createElement('div');
          var title = document.createElement('div');
          title.className = 'session-device';
          title.textContent = s.device;
          if (s.isCurrent) {
            var cur = document.createElement('span');
            cur.className = 'status-pill status-published';
            cur.textContent = 'This device';
            title.appendChild(cur);
          }
          var meta = document.createElement('div');
          meta.className = 'muted mono session-meta';
          meta.textContent = 'Signed in ' + formatDate(s.createdAt) + ' · Last active ' + formatRelative(s.lastUsedAt);
          info.appendChild(title);
          info.appendChild(meta);
          row.appendChild(info);

          if (!s.isCurrent) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn small';
            btn.textContent = 'Sign out';
            btn.addEventListener('click', function () {
              btn.disabled = true;
              Auth.revokeSession(s.id).then(function () {
                Auth.toast('Session signed out.', 'ok');
                loadSessions();
              });
            });
            row.appendChild(btn);
          }

          listEl.appendChild(row);
        })(sessions[i]);
      }
    }).catch(function () {});
  }

  document.getElementById('logout-others-btn').addEventListener('click', function () {
    var btn = this;
    btn.disabled = true;
    Auth.logoutAll(true).then(function () {
      Auth.toast('Signed out all other devices.', 'ok');
      loadSessions();
    }).finally(function () {
      btn.disabled = false;
    });
  });

  document.getElementById('delete-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var alertEl = document.getElementById('delete-alert');
    var btn = document.getElementById('del-btn');
    setAlert(alertEl, '');
    if (!confirm('Are you sure you want to permanently delete your Bricksmith account?')) return;

    btn.disabled = true;
    btn.textContent = 'Deleting…';
    Auth.deleteAccount(document.getElementById('del-password').value).then(function () {
      document.getElementById('delete-form').reset();
      Auth.toast('Your account has been deleted.', 'ok');
      showLoggedOut();
    }).catch(function (err) {
      setAlert(alertEl, err.message || 'Could not delete account.', 'error');
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Delete my account forever';
    });
  });

  // --- Boot ---

  function showLoggedOut() {
    loadingEl.hidden = true;
    dashEl.hidden = true;
    gateEl.hidden = false;
    renderHeader();
    var params = new URLSearchParams(window.location.search);
    setGateMode(params.get('mode') === 'login' ? 'login' : 'signup');
  }

  function boot() {
    if (!Auth || !Auth.getToken()) {
      showLoggedOut();
      return;
    }

    var cached = Auth.getCachedUser();
    if (cached) {
      loadingEl.hidden = true;
      gateEl.hidden = true;
      dashEl.hidden = false;
      renderUser(cached);
    } else {
      loadingEl.hidden = false;
      gateEl.hidden = true;
      dashEl.hidden = true;
    }

    Auth.fetchMe().then(function (data) {
      if (!data || !data.user) {
        showLoggedOut();
        return;
      }
      loadingEl.hidden = true;
      gateEl.hidden = true;
      dashEl.hidden = false;
      renderUser(data.user, data);
      loadProjects();

      var params = new URLSearchParams(window.location.search);
      if (params.get('checkout') === 'success') {
        setDashTab('plan');
        Auth.toast('Payment received! Activating your Bricksmith plan…', 'ok');
        try { window.history.replaceState({}, '', 'account.html'); } catch (e) {}
        if (!data.user.plan || data.user.plan === 'free') {
          var tries = 0;
          var poll = setInterval(function () {
            tries++;
            Auth.fetchMe().then(function (fresh) {
              if (fresh && fresh.user && fresh.user.plan && fresh.user.plan !== 'free') {
                clearInterval(poll);
                renderUser(fresh.user, fresh);
                Auth.toast('Subscription active! You can download Bricksmith above.', 'ok');
              } else if (tries >= 5) {
                clearInterval(poll);
              }
            });
          }, 1500);
        }
      }
    });
  }

  boot();

  // Mobile menu drawer & scroll progress
  var burger = document.getElementById('nav-burger');
  var drawer = document.getElementById('nav-drawer');
  if (burger && drawer) {
    burger.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !drawer.classList.contains('open');
      drawer.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && e.target !== burger) {
        drawer.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }
})();
