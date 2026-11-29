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
      if (user) {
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
      if (user) {
        if (ctaTitle) ctaTitle.textContent = 'Signed in as ' + (user.displayName || '@' + user.username) + '.';
        if (ctaDesc) {
          var planText = '';
          if (user.plan && user.plan !== 'free' && Auth.PLAN_META[user.plan]) {
            planText = 'You are subscribed to the ' + Auth.PLAN_META[user.plan].name + ' plan. ';
          } else if (!cfg.STRIPE_CHECKOUT && user.waitlistPlan && Auth.PLAN_META[user.waitlistPlan]) {
            planText = 'You have reserved the ' + Auth.PLAN_META[user.waitlistPlan].name + ' plan. ';
          }
          ctaDesc.textContent = planText + 'Jump into your builder dashboard to manage your game ideas, profile, and Bricksmith AI licence.';
        }
        var dashLink = document.createElement('a');
        dashLink.href = 'account.html';
        dashLink.className = 'btn primary big';
        dashLink.textContent = 'Open builder dashboard';
        ctaActions.appendChild(dashLink);
      } else {
        if (ctaTitle) ctaTitle.textContent = 'Make your Bricksmith account today.';
        if (ctaDesc) ctaDesc.textContent = 'Keep your Roblox game ideas in one place, link your Roblox username, reserve a plan before checkout opens, and manage your Bricksmith AI licence key from any device.';
        var sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'btn primary big';
        sBtn.textContent = 'Create free account';
        sBtn.addEventListener('click', function () {
          Auth.openAuthModal('signup', { onSuccess: refreshUI });
        });
        var lBtn = document.createElement('button');
        lBtn.type = 'button';
        lBtn.className = 'btn big';
        lBtn.textContent = 'Log in';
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
})();
