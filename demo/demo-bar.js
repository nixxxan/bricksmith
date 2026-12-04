(function () {
  var params = new URLSearchParams(window.location.search);
  var bar = document.getElementById('demo-bar');
  if (params.get('embed') === '1' && bar) {
    bar.hidden = true;
  }
  var jumps = document.querySelectorAll('[data-jump]');
  function setActiveJump(name) {
    for (var j = 0; j < jumps.length; j++) {
      jumps[j].classList.toggle('on', jumps[j].getAttribute('data-jump') === name);
    }
  }
  for (var i = 0; i < jumps.length; i++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-jump');
        setActiveJump(target);
        if (window.__bsDemoNav) window.__bsDemoNav(target);
      });
    })(jumps[i]);
  }
  var initialView = params.get('view');
  if (initialView) {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (typeof window.__bsDemoNav === 'function') {
        clearInterval(timer);
        setTimeout(function () {
          setActiveJump(initialView);
          window.__bsDemoNav(initialView);
        }, 250);
      } else if (tries > 40) {
        clearInterval(timer);
      }
    }, 100);
  }
  var resetBtn = document.getElementById('demo-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (window.__bsDemo) window.__bsDemo.reset();
    });
  }
})();
