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
        heroAccountBtn.textContent = 'Download Bricksmith — Windows & Mac';
        heroAccountBtn.href = '#download';
        heroAccountBtn.onclick = null;
      } else if (user) {
        heroAccountBtn.textContent = 'Open Account & Downloads';
        heroAccountBtn.href = 'account.html';
        heroAccountBtn.onclick = null;
      } else {
        heroAccountBtn.textContent = 'Download Free — Windows & Mac';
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
          ? 'Your subscription is active. Download for Windows or Mac, sign in with your Bricksmith account, and Bricksmith AI syncs automatically.'
          : 'Signed in on the Free plan. Download for Windows or Mac, sign in inside the app, and connect your own AI key or subscription in Settings.';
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
        if (ctaDesc) ctaDesc.textContent = 'Create a free account to download the desktop app with your own AI key and Blender 3D included, or pick a paid plan from $4.99/mo.';
        var sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'btn primary big';
        sBtn.textContent = 'Download Free — Windows & Mac';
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
     WORKSTATION INTERACTIVE CONTROLS
     ========================================================= */

  // 1) Mobile navigation drawer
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

  // 2) Progressive subtle reveal observer (never leaves elements stuck hidden)
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length && !prefersReduced && ('IntersectionObserver' in window)) {
    var vh = window.innerHeight || 900;
    for (var j = 0; j < reveals.length; j++) {
      if (reveals[j].getBoundingClientRect().top < vh + 60) {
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

  // 3) Interactive Merged 4-Step Pipeline + 8-Agent Crew Workbench
  var workbench = document.getElementById('workbench');
  if (workbench) {
    var AGENTS = {
      designer: {
        phase: '01',
        name: 'Lead Designer',
        file: 'docs/DESIGN.md',
        status: 'Core loop locked',
        img: 'img/brainstorm.jpg?v=3',
        alt: 'Bricksmith Brainstorm workspace where the Lead Designer shapes the Lava Works Tycoon game loop',
        summary: 'Turns a rough pitch or guided interview into a structured game design, upgrade economy, and art direction informed by live Roblox discovery charts.',
        logs: [
          { kind: 'cmd', prefix: '01', text: 'read_market_trends(genres=["Tycoon", "Simulation"]) -> 117.2k CCU top benchmark' },
          { kind: 'code', prefix: '02', text: 'write_file docs/DESIGN.md  // Core loop: Collect lava -> Buy droppers -> Heat shields' },
          { kind: 'ok', prefix: '✓', text: 'Game design ready — awaiting user click on "Build now" or "Review blueprint"' },
        ],
      },
      architect: {
        phase: '02',
        name: 'System Architect',
        file: 'docs/contracts.md',
        status: '2 milestones · 4 tasks',
        img: 'img/blueprint.jpg?v=3',
        alt: 'Bricksmith Blueprint screen displaying DESIGN.md, art direction swatches, and ordered build milestones',
        summary: 'Splits DESIGN.md into RemoteEvent contracts, data schemas, and scoped milestones so builder agents never step on each other.',
        logs: [
          { kind: 'cmd', prefix: '01', text: 'plan_architecture(source="docs/DESIGN.md", target="Baseplate.rbxl")' },
          { kind: 'code', prefix: '02', text: 'write_file docs/contracts.md  // M1 Foundations (T1-T2) -> M2 Core loop (T3-T4)' },
          { kind: 'ok', prefix: '✓', text: 'Blueprint approved — 4 scoped sessions queued (0 unverified edits)' },
        ],
      },
      scripter: {
        phase: '03',
        name: 'Gameplay Scripter',
        file: 'ServerScriptService.Services.PlotService',
        status: 'Luau syntax ✓ · 0 errors',
        img: 'img/build.jpg?v=3',
        alt: 'Bricksmith Live Build screen streaming ServerScriptService.Services.PlotService directly into Roblox Studio',
        summary: 'Writes server-authoritative Luau modules directly into Roblox Studio via MCP, running syntax checks before any script lands.',
        logs: [
          { kind: 'cmd', prefix: 'MCP', text: 'read_file ReplicatedStorage.Shared.Config' },
          { kind: 'cmd', prefix: 'MCP', text: 'write_script ServerScriptService.Services.PlotService (142 lines)' },
          { kind: 'code', prefix: 'LUA', text: 'function PlotService:Claim(player) -- binds Owner attribute + dropper loop' },
          { kind: 'ok', prefix: '✓', text: 'Luau strict check passed · 0 errors, 0 warnings' },
        ],
      },
      ui: {
        phase: '03',
        name: 'UI Programmer',
        file: 'StarterGui.ShopHUD.ShopController',
        status: 'Desktop + Phone layouts ✓',
        img: 'img/build.jpg?v=3',
        alt: 'Bricksmith Live Build screen assembling responsive Roblox Studio HUD and shop UI scripts',
        summary: 'Builds responsive ScreenGuis, shop panels, and currency counters calibrated for PC, mobile touchscreens, and gamepad navigation.',
        logs: [
          { kind: 'cmd', prefix: 'MCP', text: 'create_gui StarterGui.ShopHUD (UIAspectRatioConstraint + SafeArea)' },
          { kind: 'code', prefix: 'LUA', text: 'write_script StarterGui.ShopHUD.ShopController // binds RemoteFunction.BuyUpgrade' },
          { kind: 'ok', prefix: '✓', text: 'Verified touch hit-targets >= 44px on 390x844 phone viewport' },
        ],
      },
      world: {
        phase: '03',
        name: 'Environment Artist',
        file: 'Workspace.VolcanoIsland',
        status: 'Terrain + Lighting synced',
        img: 'img/build.jpg?v=3',
        alt: 'Bricksmith building the Volcano Island terrain, lighting, and atmosphere inside Roblox Studio',
        summary: 'Constructs terrain, plot landmarks, skyboxes, and Atmosphere lighting inside Studio matching the Blueprint art direction palette.',
        logs: [
          { kind: 'cmd', prefix: 'MCP', text: 'build_terrain Workspace.VolcanoIsland (Basalt, Slate, Neon lava channels)' },
          { kind: 'code', prefix: 'MCP', text: 'set_lighting ClockTime=16.5 Brightness=2.4 Atmosphere.Glare=0.35' },
          { kind: 'ok', prefix: '✓', text: '8 player plots aligned to spawn plaza · Collision groups verified' },
        ],
      },
      blender: {
        phase: '03',
        name: 'Blender 3D Artist',
        file: 'blender/VolcanoForge.blend',
        status: 'Blender 5.3 Bridge ✓',
        img: 'img/build.jpg?v=3',
        alt: 'Bricksmith Blender 5.3 integration modeling custom 3D hero props and importing into Roblox Studio',
        summary: 'Launches Blender locally for hero props, models clean low-poly geometry with UVs, and imports assets into Roblox at exact stud scale.',
        logs: [
          { kind: 'cmd', prefix: '3D', text: 'blender_exec scripts/model_volcano_forge.py --tris-max 3800' },
          { kind: 'code', prefix: 'MCP', text: 'import_mesh ReplicatedStorage.Assets.VolcanoForge (scale: 12x10x12 studs)' },
          { kind: 'ok', prefix: '✓', text: 'Mesh imported · Anchored + PrimaryPart pivot set (included on Free plan)' },
        ],
      },
      reviewer: {
        phase: '03',
        name: 'Code Reviewer',
        file: 'review/Milestone2.audit',
        status: 'Security + Perf pass ✓',
        img: 'img/build.jpg?v=3',
        alt: 'Bricksmith Code Reviewer auditing server validation, remote security, and script performance',
        summary: 'Audits every milestone for exploit-proof server validation, memory leaks, and clean diffs instead of full-file rewrites.',
        logs: [
          { kind: 'cmd', prefix: 'AUD', text: 'inspect_remotes ServerScriptService.Services.*' },
          { kind: 'code', prefix: 'FIX', text: 'patch PlotService.luau:58 // enforce server-side price & cooldown check' },
          { kind: 'ok', prefix: '✓', text: '0 client-trust vulnerabilities · DataStore retry guard verified' },
        ],
      },
      playtester: {
        phase: '04',
        name: 'Playtester & Launch Lead',
        file: 'qa/CoreLoop + MarketCharts',
        status: 'Playtest 10s · 0 errors',
        img: 'img/market.jpg?v=3',
        alt: 'Bricksmith Market and Launch view with live Roblox discovery charts and game critic scores',
        summary: 'Walks the live core loop in Studio to auto-fix runtime errors, then runs Launch Kit thumbnails, shop setup, and live Roblox chart scoring.',
        logs: [
          { kind: 'cmd', prefix: 'QA', text: 'studio_playtest(duration="10s", actions=["ClaimPlot", "CollectLava", "BuyDropper"])' },
          { kind: 'code', prefix: 'MKT', text: 'score_game_against_charts() -> Retention hooks 9/10 · Store icons generated' },
          { kind: 'ok', prefix: '✓', text: 'Playtest passed (0 errors/warnings) · Ready to publish to Roblox' },
        ],
      },
    };

    var PHASE_DEFAULT_AGENT = {
      '01': 'designer',
      '02': 'architect',
      '03': 'scripter',
      '04': 'playtester',
    };

    var phaseBtns = workbench.querySelectorAll('[data-wb-phase]');
    var agentBtns = workbench.querySelectorAll('[data-wb-agent]');
    var inspAgent = document.getElementById('wb-insp-agent');
    var inspFile = document.getElementById('wb-insp-file');
    var inspBadge = document.getElementById('wb-insp-badge');
    var inspImg = document.getElementById('wb-insp-img');
    var inspCaption = document.getElementById('wb-insp-caption');
    var inspTerm = document.getElementById('wb-insp-term');

    function selectAgent(agentId) {
      var data = AGENTS[agentId];
      if (!data) return;

      for (var p = 0; p < phaseBtns.length; p++) {
        var pOn = phaseBtns[p].getAttribute('data-wb-phase') === data.phase;
        phaseBtns[p].classList.toggle('active', pOn);
        phaseBtns[p].setAttribute('aria-selected', pOn ? 'true' : 'false');
      }
      for (var a = 0; a < agentBtns.length; a++) {
        var aOn = agentBtns[a].getAttribute('data-wb-agent') === agentId;
        agentBtns[a].classList.toggle('active', aOn);
        agentBtns[a].setAttribute('aria-selected', aOn ? 'true' : 'false');
      }

      if (inspAgent) inspAgent.textContent = data.name;
      if (inspFile) inspFile.textContent = data.file;
      if (inspBadge) inspBadge.textContent = data.status;
      if (inspImg) {
        if (inspImg.getAttribute('src') !== data.img) inspImg.setAttribute('src', data.img);
        inspImg.setAttribute('alt', data.alt);
      }
      if (inspCaption) {
        inspCaption.textContent = '';
        var strong = document.createElement('strong');
        strong.textContent = data.name + ': ';
        inspCaption.appendChild(strong);
        inspCaption.appendChild(document.createTextNode(data.summary));
      }
      if (inspTerm) {
        inspTerm.textContent = '';
        for (var i = 0; i < data.logs.length; i++) {
          var item = data.logs[i];
          var row = document.createElement('div');
          row.className = 'wb-term-line ' + item.kind;
          var pref = document.createElement('span');
          pref.className = 'wb-term-prefix';
          pref.textContent = '[' + item.prefix + ']';
          var txt = document.createElement('span');
          txt.className = 'wb-term-text';
          txt.textContent = item.text;
          row.appendChild(pref);
          row.appendChild(txt);
          inspTerm.appendChild(row);
        }
      }
    }

    for (var i = 0; i < phaseBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var phase = btn.getAttribute('data-wb-phase');
          selectAgent(PHASE_DEFAULT_AGENT[phase] || 'scripter');
        });
      })(phaseBtns[i]);
    }
    for (var m = 0; m < agentBtns.length; m++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          selectAgent(btn.getAttribute('data-wb-agent'));
        });
      })(agentBtns[m]);
    }

    selectAgent('scripter');
  }

  // 4) Engine / Model Configuration Tabs
  var enginePanel = document.getElementById('engine-panel');
  if (enginePanel) {
    var epTabs = enginePanel.querySelectorAll('[data-ep-tab]');
    var epPanes = enginePanel.querySelectorAll('[data-ep-pane]');
    for (var eIdx = 0; eIdx < epTabs.length; eIdx++) {
      (function (tab) {
        tab.addEventListener('click', function () {
          var target = tab.getAttribute('data-ep-tab');
          for (var t = 0; t < epTabs.length; t++) {
            var active = epTabs[t].getAttribute('data-ep-tab') === target;
            epTabs[t].classList.toggle('active', active);
            epTabs[t].setAttribute('aria-selected', active ? 'true' : 'false');
          }
          for (var p = 0; p < epPanes.length; p++) {
            epPanes[p].hidden = epPanes[p].getAttribute('data-ep-pane') !== target;
          }
        });
      })(epTabs[eIdx]);
    }
  }

  // 5) Interactive Shorts Studio Shot-by-Shot Editor
  var shortsEditor = document.getElementById('shorts-editor');
  if (shortsEditor) {
    var shotBtns = shortsEditor.querySelectorAll('[data-shot-idx]');
    var shotStatus = document.getElementById('se-shot-status');
    var shortsVideo = document.getElementById('shorts-video');
    for (var s = 0; s < shotBtns.length; s++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          for (var x = 0; x < shotBtns.length; x++) {
            var on = shotBtns[x] === btn;
            shotBtns[x].classList.toggle('active', on);
            shotBtns[x].setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          var tc = btn.getAttribute('data-shot-tc') || '00:00.0';
          var num = btn.getAttribute('data-shot-idx') || '1';
          if (shotStatus) {
            shotStatus.textContent = 'Shot 0' + num + ' (' + tc + ') · Edit any line to re-render only this shot';
          }
          var seekSec = parseFloat(btn.getAttribute('data-shot-sec') || '0');
          if (shortsVideo && shortsVideo.readyState >= 1 && !isNaN(seekSec)) {
            try {
              shortsVideo.currentTime = Math.min(seekSec, Math.max(0, (shortsVideo.duration || 10) - 0.5));
            } catch (err) {}
          }
        });
      })(shotBtns[s]);
    }
  }
})();
