/* Types out any element marked [data-typewriter] once, then leaves a blinking caret.
   The full text stays in the DOM (aria-label + a hidden remainder that reserves its
   width), so nothing shifts and screen readers read it whole. Used on Home and About. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function run(el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var typed = document.createElement('span');
    var caret = document.createElement('span');
    var rest = document.createElement('span');
    typed.setAttribute('aria-hidden', 'true');
    caret.className = 'tw-caret';
    caret.setAttribute('aria-hidden', 'true');
    rest.className = 'tw-rest';
    rest.setAttribute('aria-hidden', 'true');
    rest.textContent = text;
    el.append(typed, caret, rest);
    el.classList.add('is-typing');
    var i = 0;
    (function step() {
      i++;
      typed.textContent = text.slice(0, i);
      rest.textContent = text.slice(i);
      if (i < text.length) {
        // an uneven rhythm reads as typing rather than a ticker; pause after punctuation
        var ch = text.charAt(i - 1);
        setTimeout(step, /[,.]/.test(ch) ? 260 : 55 + Math.random() * 55);
      } else {
        el.classList.remove('is-typing');
      }
    })();
  }

  function init() { document.querySelectorAll('[data-typewriter]').forEach(run); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
