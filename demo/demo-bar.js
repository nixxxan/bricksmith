(function () {
  var params = new URLSearchParams(window.location.search);
  var bar = document.getElementById('demo-bar');
  if (params.get('embed') === '1' && bar) {
    bar.hidden = true;
  }
  var jumps = document.querySelectorAll('[data-jump]');
  for (var i = 0; i < jumps.length; i++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        for (var j = 0; j < jumps.length; j++) jumps[j].classList.remove('on');
        btn.classList.add('on');
        if (window.__bsDemoNav) window.__bsDemoNav(btn.getAttribute('data-jump'));
      });
    })(jumps[i]);
  }
  var resetBtn = document.getElementById('demo-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (window.__bsDemo) window.__bsDemo.reset();
    });
  }
})();
