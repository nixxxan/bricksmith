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
    if (h === '#features' || h === '#how') { window.location.replace('features.html' + h); return; }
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
      if (amtEl) amtEl.textContent = isYear ? pm.yearlyAmt : pm.monthlyAmt;
      if (oldEl) {
        oldEl.textContent = 'Normally ' + pm.monthlyAmt + '/mo';
        oldEl.hidden = !isYear;
      }
      if (subEl) {
        subEl.textContent = isYear ? ('Billed ' + pm.yearlyTotal + ' · ' + pm.yearlySave) : 'Billed monthly';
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

  function refreshUI() {
    var user = Auth && Auth.getToken() ? Auth.getCachedUser() : null;

    if (Auth && headerAuth) {
      Auth.renderHeaderAuth(headerAuth, {
        onLogout: function () { refreshUI(); },
      });
    }

    if (heroAccountBtn) {
      if (user && user.plan && user.plan !== 'free') {
        heroAccountBtn.textContent = 'Download Bricksmith';
        heroAccountBtn.href = '#download';
        heroAccountBtn.onclick = null;
      } else if (user) {
        heroAccountBtn.textContent = 'Open my account';
        heroAccountBtn.href = 'account.html';
        heroAccountBtn.onclick = null;
      } else {
        heroAccountBtn.textContent = 'Create free account';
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
        freeBtn.textContent = 'Download Bricksmith ↓';
        freeBtn.href = '#download';
        freeBtn.onclick = null;
      } else {
        freeBtn.textContent = 'Start free & download';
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
          ? ('Download Bricksmith (' + Auth.PLAN_META[user.plan].name + ' Plan)')
          : 'Download Bricksmith (Free Plan)';
        if (ctaDesc) ctaDesc.textContent = hasPaid
          ? 'Your subscription is active! Download for Windows or Mac, sign in with your Bricksmith account, and Bricksmith AI syncs automatically.'
          : 'Signed in on the Free plan! Download for Windows or Mac, sign in inside the app, and connect your own AI key or subscription in Settings (Roblox Studio + Blender included).';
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
            winA.textContent = 'Download for Windows (.zip)';
            ctaActions.appendChild(winA);
          }
          if (dl && dl.macUrl) {
            var macA = document.createElement('a');
            macA.href = dl.macUrl;
            macA.rel = 'noopener';
            macA.className = 'btn big';
            macA.textContent = 'Download for Mac (.zip)';
            ctaActions.appendChild(macA);
          }
          var dashA = document.createElement('a');
          dashA.href = hasPaid ? 'account.html' : pricingHref;
          dashA.className = 'btn big';
          dashA.textContent = hasPaid ? 'My account' : 'Upgrade for Bricksmith AI';
          ctaActions.appendChild(dashA);
        }).catch(function () {
          loadingBtn.textContent = 'Open my account to download';
        });
      } else {
        if (ctaTitle) ctaTitle.textContent = 'Download Bricksmith for Windows & Mac';
        if (ctaDesc) ctaDesc.textContent = 'Create a free Bricksmith account to download the desktop app right away (bring your own AI key + Blender included), or pick a paid plan for Bricksmith AI included.';
        var sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'btn primary big';
        sBtn.textContent = 'Start free & download';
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
              onSuccess: function () {
                refreshUI();
              },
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
})();
