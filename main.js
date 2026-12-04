(function () {
  var cfg = window.BRICKSMITH || {};
  var links = cfg.BUY || {};
  var Auth = window.BricksmithAuth;
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  function setHeroCtaLabel(el, mainText, subText) {
    var mainSpan = el.querySelector('.btn-shine-label');
    var subSpan = el.querySelector('.btn-shine-sub');
    if (mainSpan) {
      mainSpan.textContent = mainText;
      if (subSpan) {
        subSpan.textContent = subText || '';
        subSpan.hidden = !subText;
      }
    } else {
      el.textContent = mainText;
    }
  }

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
        setHeroCtaLabel(heroAccountBtn, 'Download Bricksmith', 'Windows & Mac');
        heroAccountBtn.href = '#download';
        heroAccountBtn.onclick = null;
      } else if (user) {
        setHeroCtaLabel(heroAccountBtn, 'Open My Account', 'Download app');
        heroAccountBtn.href = 'account.html';
        heroAccountBtn.onclick = null;
      } else {
        setHeroCtaLabel(heroAccountBtn, 'Start Building Free', "It's free!");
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

  // 1) Scroll progress bar + sticky header scrolled state
  var progressBar = document.querySelector('.scroll-progress');
  var topHeader = document.querySelector('header.top');
  function onScroll() {
    var st = window.scrollY || document.documentElement.scrollTop || 0;
    if (topHeader) topHeader.classList.toggle('scrolled', st > 24);
    if (progressBar) {
      var max = (document.documentElement.scrollHeight - window.innerHeight) || 1;
      var pct = Math.min(100, Math.max(0, (st / max) * 100));
      progressBar.style.width = pct + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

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

  // 3) Scroll Reveal Observer (progressive enhancement: elements in/above viewport reveal instantly)
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length && !prefersReduced && ('IntersectionObserver' in window)) {
    var vh = window.innerHeight || 900;
    for (var j = 0; j < reveals.length; j++) {
      var rect = reveals[j].getBoundingClientRect();
      if (rect.top < vh + 60) {
        reveals[j].classList.add('is-visible');
      }
    }
    document.documentElement.classList.add('has-reveal');
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add('is-visible');
          io.unobserve(entries[i].target);
        }
      }
    }, { rootMargin: '0px 0px 80px 0px', threshold: 0.01 });
    for (var k = 0; k < reveals.length; k++) {
      if (!reveals[k].classList.contains('is-visible')) io.observe(reveals[k]);
    }
  }

  // 4) Hero Mouse-Parallax for Floating Showcase Tiles
  var heroStage = document.querySelector('.hero-stage');
  var heroTiles = document.querySelectorAll('.hero-tile');
  if (heroStage && heroTiles.length && !prefersReduced) {
    var targetX = 0, targetY = 0, curX = 0, curY = 0, rafId = 0;
    function tickParallax() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      for (var i = 0; i < heroTiles.length; i++) {
        var depth = parseFloat(heroTiles[i].getAttribute('data-depth') || '16');
        heroTiles[i].style.setProperty('--px', (curX * depth).toFixed(2) + 'px');
        heroTiles[i].style.setProperty('--py', (curY * depth).toFixed(2) + 'px');
      }
      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        rafId = requestAnimationFrame(tickParallax);
      } else {
        rafId = 0;
      }
    }
    heroStage.addEventListener('mousemove', function (e) {
      var rect = heroStage.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(tickParallax);
    }, { passive: true });
    heroStage.addEventListener('mouseleave', function () {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(tickParallax);
    });
  }

  // 5) Spotlight Hover Glow Tracker on Cards
  if (!prefersReduced) {
    var glowCards = document.querySelectorAll('.card');
    for (var c = 0; c < glowCards.length; c++) {
      (function (card) {
        card.addEventListener('mousemove', function (e) {
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
          card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
        }, { passive: true });
      })(glowCards[c]);
    }
  }

  // 6) Interactive 3D Perspective Showcase Carousel
  var carousel = document.getElementById('showcase-carousel');
  if (carousel) {
    var slides = carousel.querySelectorAll('.showcase-slide');
    var dots = carousel.querySelectorAll('.carousel-dot');
    var prevBtn = carousel.querySelector('[data-carousel-prev]');
    var nextBtn = carousel.querySelector('[data-carousel-next]');
    var currentIdx = 0;
    var autoTimer = null;
    var total = slides.length;

    function renderCarousel(idx) {
      currentIdx = (idx + total) % total;
      var prevIdx = (currentIdx - 1 + total) % total;
      var nextIdx = (currentIdx + 1) % total;
      for (var i = 0; i < total; i++) {
        slides[i].classList.remove('is-active', 'is-prev', 'is-next');
        if (i === currentIdx) slides[i].classList.add('is-active');
        else if (i === prevIdx) slides[i].classList.add('is-prev');
        else if (i === nextIdx) slides[i].classList.add('is-next');
        slides[i].setAttribute('aria-hidden', i === currentIdx ? 'false' : 'true');
      }
      for (var d = 0; d < dots.length; d++) {
        var on = d === currentIdx;
        dots[d].classList.toggle('active', on);
        dots[d].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    function startAuto() {
      if (prefersReduced) return;
      stopAuto();
      autoTimer = setInterval(function () { renderCarousel(currentIdx + 1); }, 5500);
    }
    function stopAuto() {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { renderCarousel(currentIdx - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { renderCarousel(currentIdx + 1); startAuto(); });

    for (var k = 0; k < dots.length; k++) {
      (function (idx) {
        dots[idx].addEventListener('click', function () { renderCarousel(idx); startAuto(); });
      })(k);
    }
    for (var s = 0; s < slides.length; s++) {
      (function (idx) {
        slides[idx].addEventListener('click', function (e) {
          if (e.target.closest('a')) return;
          if (idx !== currentIdx) {
            renderCarousel(idx);
            startAuto();
          }
        });
      })(s);
    }

    // Touch swipe support
    var touchStartX = 0;
    carousel.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches[0]) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    carousel.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        renderCarousel(dx < 0 ? currentIdx + 1 : currentIdx - 1);
        startAuto();
      }
    }, { passive: true });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    renderCarousel(0);
    startAuto();
  }

  // 7) Live Animated 8-Agent Crew Terminal + Roster Highlight
  var termLines = document.querySelectorAll('#crew-terminal .term-line');
  var agentTiles = document.querySelectorAll('[data-agent-idx]');
  var termStatus = document.getElementById('crew-term-status');
  if (termLines.length) {
    var step = 0;
    var statuses = [
      'Designer writing DESIGN.md…',
      'Architect locking contracts & tasks…',
      'Scripter streaming Luau into Studio MCP…',
      'Blender Artist exporting VolcanoForge.fbx…',
      'Playtester walking core loop · 0 errors ✓',
      'Launch Lead generating thumbnails & Shorts ✓',
    ];
    function paintCrewStep(idx) {
      for (var i = 0; i < termLines.length; i++) {
        termLines[i].classList.toggle('active', i === idx);
        termLines[i].classList.toggle('done', i < idx);
      }
      for (var a = 0; a < agentTiles.length; a++) {
        var ai = parseInt(agentTiles[a].getAttribute('data-agent-idx'), 10);
        agentTiles[a].classList.toggle('is-running', ai === idx);
      }
      if (termStatus) termStatus.textContent = statuses[idx % statuses.length];
    }
    paintCrewStep(0);
    if (!prefersReduced) {
      setInterval(function () {
        step = (step + 1) % termLines.length;
        paintCrewStep(step);
      }, 2400);
    }
  }
})();
