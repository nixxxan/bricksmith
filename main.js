(function () {
  var cfg = window.BRICKSMITH || {};
  var links = cfg.BUY || {};
  var Auth = window.BricksmithAuth;

  // Backward-compatible hash redirects for legacy single-page links (e.g. /#pricing from the desktop app)
  var pathName = window.location.pathname || '';
  var isHome = /\/$|^$|\/index\.html$/i.test(pathName);
  if (isHome && window.location.hash) {
    var h = window.location.hash.toLowerCase();
    if (h === '#pricing' || h === '#faq') { window.location.replace('pricing.html' + h); return; }
    if (h === '#features' || h === '#how' || h === '#shorts') { window.location.replace('features.html' + h); return; }
    if (h === '#demo') { window.location.replace('demo.html'); return; }
  }
  var onPricingPage = /pricing\.html$/i.test(pathName);
  var pricingHref = onPricingPage ? '#pricing' : 'pricing.html';

  var headerAuth = document.getElementById('header-auth');
  var heroAccountBtn = document.getElementById('hero-account-btn');
  var ctaTitle = document.getElementById('cta-title');
  var ctaDesc = document.getElementById('cta-desc');
  var ctaActions = document.getElementById('cta-actions');
  var buttons = document.querySelectorAll('[data-buy]');
  var billingInterval = 'month';

  function updatePlanPrices() {
    var isYear = billingInterval === 'year';
    var toggleBtns = document.querySelectorAll('#billing-toggle .bill-btn');
    for (var t = 0; t < toggleBtns.length; t++) {
      var active = toggleBtns[t].getAttribute('data-interval') === billingInterval;
      toggleBtns[t].classList.toggle('active', active);
      toggleBtns[t].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    if (!Auth || !Auth.PLAN_META) return;
    var cards = document.querySelectorAll('.plan[data-plan]');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var id = card.getAttribute('data-plan');
      var pm = Auth.PLAN_META[id];
      if (!pm) continue;
      var amtEl = card.querySelector('.amt');
      var oldEl = card.querySelector('.price-old');
      var subEl = card.querySelector('.price-sub');
      var perEl = card.querySelector('.per');
      var first = isYear || !Auth.dealPrice ? '' : Auth.dealPrice(id);
      if (amtEl) amtEl.textContent = isYear ? pm.yearlyAmt : (first || pm.monthlyAmt);
      if (perEl) perEl.textContent = first ? 'first month' : '/ month';
      if (oldEl) {
        oldEl.textContent = 'Normally ' + pm.monthlyAmt + '/mo';
        oldEl.hidden = !isYear && !first;
      }
      if (subEl) {
        subEl.textContent = isYear ? ('Billed ' + pm.yearlyTotal + ' · ' + pm.yearlySave) : (first ? 'Then ' + pm.monthlyAmt + ' every month until you cancel' : 'Billed monthly');
        subEl.classList.toggle('yearly', isYear);
      }
    }
  }

  var toggleWrap = document.getElementById('billing-toggle');
  if (toggleWrap) {
    toggleWrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-interval]');
      if (!btn) return;
      billingInterval = btn.getAttribute('data-interval') === 'year' ? 'year' : 'month';
      updatePlanPrices();
    });
    updatePlanPrices();
  }

  var codeForm = document.getElementById('code-form');
  if (codeForm && Auth && Auth.checkCode) {
    var codeInput = document.getElementById('code-input');
    var codeNote = document.getElementById('code-note');
    var codeBtn = codeForm.querySelector('button');
    // bricksmith.dev/brick turns the deal on by itself, there is no code to show
    var isLink = function (code) { return /^link:/.test(code); };
    var useCode = function (code, fromLink) {
      if (!code) return;
      codeBtn.disabled = true;
      codeNote.className = 'code-note';
      codeNote.textContent = 'Checking…';
      Auth.checkCode(code).then(function (deal) {
        codeNote.className = 'code-note ok';
        codeNote.textContent = (isLink(code) ? 'Your deal is on. ' : 'Your code works. ') + (deal.left === 1 ? '1 spot' : deal.left + ' spots') + ' left. It lowers the first month of a monthly plan.';
        billingInterval = 'month';
        if (fromLink) Auth.toast(isLink(code) ? 'Your deal is on. Pick a monthly plan.' : 'Your code works. The first month costs less.', 'ok');
      }, function (err) {
        codeNote.className = 'code-note bad';
        codeNote.textContent = isLink(code) && err.status === 404 ? 'This deal is over.' : err.message;
        if (fromLink) Auth.toast(codeNote.textContent, 'error');
      }).then(function () {
        codeBtn.disabled = false;
        updatePlanPrices();
      });
    };
    codeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      useCode(codeInput.value.trim());
    });
    // a code from a link goes into the box and out of the address bar
    var linkCode = '';
    try {
      linkCode = (new URLSearchParams(window.location.search).get('code') || '').slice(0, 40);
      if (linkCode) window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    } catch (e) {}
    var savedDeal = Auth.getDeal();
    var startCode = linkCode || (savedDeal && savedDeal.code) || '';
    if (startCode) {
      if (!isLink(startCode)) codeInput.value = startCode;
      useCode(startCode, !!linkCode);
    }
  }

  function refreshUI() {
    var user = Auth && Auth.getToken() ? Auth.getCachedUser() : null;

    if (Auth && headerAuth) {
      Auth.renderHeaderAuth(headerAuth, {
        onLogout: function () { refreshUI(); },
      });
    }

    if (heroAccountBtn) {
      if (user && user.plan && user.plan !== 'free') {
        heroAccountBtn.textContent = 'Download the app';
        heroAccountBtn.href = '#download';
        heroAccountBtn.onclick = null;
      } else if (user) {
        heroAccountBtn.textContent = 'Download the app';
        heroAccountBtn.href = '#download';
        heroAccountBtn.onclick = null;
      } else {
        heroAccountBtn.textContent = 'Download free';
        heroAccountBtn.href = 'account.html?mode=signup';
        heroAccountBtn.onclick = function (e) {
          if (!Auth) return;
          e.preventDefault();
          Auth.openAuthModal('signup', {
            onSuccess: function () { refreshUI(); },
          });
        };
      }
    }

    var freeBtn = document.getElementById('free-tier-btn');
    if (freeBtn) {
      if (user) {
        freeBtn.textContent = 'Download the app';
        freeBtn.href = '#download';
        freeBtn.onclick = null;
      } else {
        freeBtn.textContent = 'Start free';
        freeBtn.href = 'account.html?mode=signup';
        freeBtn.onclick = function (e) {
          if (!Auth) return;
          e.preventDefault();
          Auth.openAuthModal('signup', { onSuccess: function () { refreshUI(); } });
        };
      }
    }

    if (ctaActions) {
      ctaActions.textContent = '';
      var hasPaid = Boolean(user && user.plan && user.plan !== 'free' && Auth.PLAN_META[user.plan]);
      if (user) {
        if (ctaTitle) ctaTitle.textContent = hasPaid
          ? ('Download the app (' + Auth.PLAN_META[user.plan].name + ' plan)')
          : 'Download the app';
        if (ctaDesc) ctaDesc.textContent = hasPaid
          ? 'Sign in with your Bricksmith account when the app opens. Your plan and its AI are there right away.'
          : 'Sign in with your Bricksmith account when the app opens. Then connect your own AI in Settings.';
        var loadingBtn = document.createElement('a');
        loadingBtn.href = 'account.html';
        loadingBtn.className = 'btn primary big';
        loadingBtn.textContent = 'Loading downloads…';
        ctaActions.appendChild(loadingBtn);
        Auth.getDownloads().then(function (dl) {
          ctaActions.textContent = '';
          if (dl && dl.windowsUrl) {
            var winA = document.createElement('a');
            winA.href = dl.windowsUrl;
            winA.rel = 'noopener';
            winA.className = 'btn primary big';
            winA.textContent = 'Download for Windows';
            ctaActions.appendChild(winA);
          }
          if (dl && dl.macUrl) {
            var macA = document.createElement('a');
            macA.href = dl.macUrl;
            macA.rel = 'noopener';
            macA.className = 'btn big';
            macA.textContent = 'Download for Mac';
            ctaActions.appendChild(macA);
          }
          var dashA = document.createElement('a');
          dashA.href = hasPaid ? 'account.html' : pricingHref;
          dashA.className = 'btn big';
          dashA.textContent = hasPaid ? 'My account' : 'See plans';
          ctaActions.appendChild(dashA);
        }).catch(function () {
          loadingBtn.textContent = 'Open my account to download';
        });
      } else {
        if (ctaTitle) ctaTitle.textContent = 'Build your first game free';
        if (ctaDesc) ctaDesc.textContent = 'Make a free account, then download the app for Windows or Mac.';
        var sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'btn primary big';
        sBtn.textContent = 'Start free';
        sBtn.addEventListener('click', function () {
          Auth.openAuthModal('signup', { onSuccess: refreshUI });
        });
        var lBtn = document.createElement('button');
        lBtn.type = 'button';
        lBtn.className = 'btn big';
        lBtn.textContent = 'Log in to download';
        lBtn.addEventListener('click', function () {
          Auth.openAuthModal('login', { onSuccess: refreshUI });
        });
        ctaActions.appendChild(sBtn);
        ctaActions.appendChild(lBtn);
      }
    }

    for (var i = 0; i < buttons.length; i++) {
      (function (b) {
        var planId = b.getAttribute('data-buy');
        var url = links[planId] || '';
        var planName = b.closest('.plan').querySelector('h3').textContent;
        b.classList.remove('reserved', 'soon');
        b.removeAttribute('aria-disabled');

        if (/^https:\/\//.test(url)) {
          b.href = url;
          b.rel = 'noopener';
          b.textContent = 'Choose ' + planName;
          b.onclick = null;
          return;
        }

        if (cfg.STRIPE_CHECKOUT) {
          b.href = '#pricing';
          b.textContent = (user && user.plan === planId) ? 'Current plan ✓' : ('Choose ' + planName);
          b.onclick = function (e) {
            e.preventDefault();
            if (!Auth) return;
            var current = Auth.getToken() ? Auth.getCachedUser() : null;
            var go = function () {
              var prevText = b.textContent;
              b.textContent = 'Opening checkout…';
              Auth.startCheckout(planId, billingInterval).catch(function (err) {
                b.textContent = prevText;
                Auth.toast(err.message || 'Could not start checkout.', 'error');
              });
            };
            if (!current) {
              Auth.openAuthModal('signup', { onSuccess: go });
            } else {
              go();
            }
          };
          return;
        }

        b.href = '#pricing';
        var isReserved = user && user.waitlistPlan === planId;
        if (isReserved) {
          b.textContent = 'Reserved ✓';
          b.classList.add('reserved');
        } else {
          b.textContent = 'Reserve ' + planName;
        }

        b.onclick = function (e) {
          e.preventDefault();
          if (!Auth) return;
          var current = Auth.getToken() ? Auth.getCachedUser() : null;
          if (!current) {
            Auth.openAuthModal('signup', {
              waitlistPlan: planId,
              onSuccess: function () { refreshUI(); },
            });
            return;
          }
          if (current.waitlistPlan === planId) {
            Auth.toast(planName + ' is already reserved on your account.', 'ok');
            return;
          }
          var prevText = b.textContent;
          b.textContent = 'Saving…';
          Auth.updateProfile({ waitlistPlan: planId }).then(function () {
            Auth.toast('Reserved ' + planName + ' on your account!', 'ok');
            refreshUI();
          }).catch(function (err) {
            b.textContent = prevText;
            Auth.toast(err.message || 'Could not save reservation.', 'error');
          });
        };
      })(buttons[i]);
    }
  }

  window.addEventListener('bricksmith:auth', refreshUI);
  refreshUI();
  if (Auth && Auth.getToken()) Auth.fetchMe();

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* =========================================================
     INTERACTIVE MOTION & VISUAL POLISH
     ========================================================= */

  // 2) Mobile navigation drawer
  var burger = document.getElementById('nav-burger');
  var drawer = document.getElementById('nav-drawer');
  if (burger && drawer) {
    function setDrawer(open) {
      drawer.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    burger.addEventListener('click', function (e) {
      e.stopPropagation();
      setDrawer(!drawer.classList.contains('open'));
    });
    document.addEventListener('click', function (e) {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && e.target !== burger) {
        setDrawer(false);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setDrawer(false);
    });
    var drawerLinks = drawer.querySelectorAll('a');
    for (var dl = 0; dl < drawerLinks.length; dl++) {
      drawerLinks[dl].addEventListener('click', function () { setDrawer(false); });
    }
  }

  // 4) A link to a closed question or table opens it (pricing.html#how-much from the app)
  function openTarget() {
    var el = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); }
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();

  // 5) Videos show one big play button. The normal controls come once it plays
  document.querySelectorAll('.clip video').forEach(function (v) {
    var play = document.createElement('button');
    play.type = 'button';
    play.className = 'clip-play';
    play.setAttribute('aria-label', 'Play the video');
    play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3l16 9-16 9z"/></svg>';
    v.controls = false;
    play.addEventListener('click', function () { v.play(); });
    v.addEventListener('play', function () { play.hidden = true; v.controls = true; });
    v.parentNode.appendChild(play);
  });
})();

/* The game on the home page plays by itself: small, silent and without buttons. One press gives the whole clip with sound. */
(function () {
  var v = document.querySelector('video[data-loop]'); if (!v) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, save = navigator.connection && navigator.connection.saveData; if (calm || save) return;
  var full = v.getAttribute('src'), box = v.parentNode, b = document.createElement('button'), on = true;
  v.muted = true; v.loop = true; v.controls = false; v.src = v.getAttribute('data-loop');
  b.type = 'button'; b.className = 'btn clip-sound'; b.textContent = 'Play with sound'; box.appendChild(b);
  function back() { if (!on) return; on = false; b.remove(); v.loop = false; v.controls = true; v.muted = false; v.src = full; }
  function whole() { back(); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  b.addEventListener('click', whole); v.addEventListener('click', function () { if (on) whole(); });
  var p = v.play(); if (p && p.catch) p.catch(function () { if (on) { back(); v.load(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { if (!on) return; if (l[0].isIntersecting) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause(); }).observe(v);
})();
