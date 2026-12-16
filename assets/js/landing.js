/* Homepage behaviour. Kept deliberately small:
   1. header background once the page scrolls
   2. mobile menu (button, Escape, outside click, link click) */
(function () {
  var header = document.querySelector('[data-header]');
  var button = document.querySelector('[data-menu-btn]');
  var nav = document.querySelector('[data-nav]');
  if (!header) return;

  // 1. Scrolled state: a sentinel at the top of the page avoids a scroll listener
  var sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
  document.body.prepend(sentinel);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-scrolled', !entries[0].isIntersecting);
    }).observe(sentinel);
  }

  // 2. Mobile menu
  function setOpen(open) {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
  }
  if (button && nav) {
    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) {
        setOpen(false);
        button.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('is-open') && !header.contains(e.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 48.0625rem)').addEventListener('change', function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  // Footer year stays current even if the site isn't rebuilt that year
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
