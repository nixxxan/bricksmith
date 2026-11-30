(function () {
  var cfg = window.BRICKSMITH || {};
  var links = cfg.BUY || {};
  var Auth = window.BricksmithAuth;

  var headerAuth = document.getElementById('header-auth');
  var heroAccountBtn = document.getElementById('hero-account-btn');
  var ctaTitle = document.getElementById('cta-title');
  var ctaDesc = document.getElementById('cta-desc');
  var ctaActions = document.getElementById('cta-actions');
  var buttons = document.querySelectorAll('[data-buy]');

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

    if (ctaActions) {
      ctaActions.textContent = '';
      var hasPaid = Boolean(user && user.plan && user.plan !== 'free' && Auth.PLAN_META[user.plan]);
      if (hasPaid) {
        if (ctaTitle) ctaTitle.textContent = 'Download Bricksmith (' + Auth.PLAN_META[user.plan].name + ' Plan)';
        if (ctaDesc) ctaDesc.textContent = 'Your subscription is active! Download for Windows or Mac, sign in with your Bricksmith account, and start building.';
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
          dashA.href = 'account.html';
          dashA.className = 'btn big';
          dashA.textContent = 'My account';
          ctaActions.appendChild(dashA);
        }).catch(function () {
          loadingBtn.textContent = 'Open my account to download';
        });
      } else if (user) {
        if (ctaTitle) ctaTitle.textContent = 'Subscribe to download Bricksmith';
        if (ctaDesc) ctaDesc.textContent = 'Signed in as ' + (user.displayName || '@' + user.username) + '. Pick any plan above to unlock the Windows & Mac app download — an active subscription is required to use Bricksmith.';
        var planLink = document.createElement('a');
        planLink.href = '#pricing';
        planLink.className = 'btn primary big';
        planLink.textContent = 'Choose a plan';
        var dashLink = document.createElement('a');
        dashLink.href = 'account.html';
        dashLink.className = 'btn big';
        dashLink.textContent = 'Open builder dashboard';
        ctaActions.appendChild(planLink);
        ctaActions.appendChild(dashLink);
      } else {
        if (ctaTitle) ctaTitle.textContent = 'Download Bricksmith for Windows & Mac';
        if (ctaDesc) ctaDesc.textContent = 'Pick a plan above to unlock the Bricksmith desktop app. Already subscribed? Log in to download Bricksmith right away — your plan and Bricksmith AI sync automatically.';
        var pBtn = document.createElement('a');
        pBtn.href = '#pricing';
        pBtn.className = 'btn primary big';
        pBtn.textContent = 'See plans';
        var lBtn = document.createElement('button');
        lBtn.type = 'button';
        lBtn.className = 'btn big';
        lBtn.textContent = 'Log in to download';
        lBtn.addEventListener('click', function () {
          Auth.openAuthModal('login', { onSuccess: refreshUI });
        });
        ctaActions.appendChild(pBtn);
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
              Auth.startCheckout(planId).catch(function (err) {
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

  // Interactive embedded Bricksmith desktop preview controls
  var demoFrame = document.getElementById('demo-frame');
  var demoTabs = document.querySelectorAll('[data-demo-jump]');
  var demoResetBtn = document.getElementById('demo-reset-btn');
  var demoStarted = false;
  var demoLoaded = false;

  function postDemo(msg) {
    if (!demoFrame || !demoFrame.contentWindow) return;
    try { demoFrame.contentWindow.postMessage(msg, window.location.origin); } catch (e) {}
  }

  if (demoFrame) {
    demoFrame.addEventListener('load', function () {
      demoLoaded = true;
      if (demoStarted) postDemo({ type: 'bs-demo-start-build' });
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting && !demoStarted) {
            demoStarted = true;
            if (demoLoaded) postDemo({ type: 'bs-demo-start-build' });
            io.disconnect();
            break;
          }
        }
      }, { threshold: 0.25 });
      io.observe(demoFrame);
    }
  }

  for (var t = 0; t < demoTabs.length; t++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        for (var j = 0; j < demoTabs.length; j++) demoTabs[j].classList.remove('active');
        btn.classList.add('active');
        demoStarted = true;
        postDemo({ type: 'bs-demo-jump', target: btn.getAttribute('data-demo-jump') });
      });
    })(demoTabs[t]);
  }

  if (demoResetBtn) {
    demoResetBtn.addEventListener('click', function () {
      for (var j = 0; j < demoTabs.length; j++) {
        demoTabs[j].classList.toggle('active', demoTabs[j].getAttribute('data-demo-jump') === 'build');
      }
      postDemo({ type: 'bs-demo-reset' });
    });
  }
})();
