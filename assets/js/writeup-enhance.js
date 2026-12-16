(function () {
  function init() {
    document.body.classList.add('writeup-active');
    buildOutline();
    initCodeDropdowns();
    initActiveTracking();
    initMobileToc();
  }

  function initCodeDropdowns() {
    var content = document.querySelector('article.post-article .content');
    if (!content) return;

    var dropdownLanguages = [
      'c', 'cpp', 'csharp', 'css', 'go', 'html', 'java', 'javascript',
      'json', 'kotlin', 'php', 'python', 'ruby', 'rust', 'sql', 'swift',
      'typescript', 'xml', 'yaml'
    ];

    content.querySelectorAll('.highlighter-rouge').forEach(function (block) {
      if (block.parentElement && block.parentElement.tagName === 'DETAILS') return;

      var language = Array.from(block.classList)
        .concat(Array.from(block.querySelectorAll('[class]'))
          .flatMap(function (element) { return Array.from(element.classList); }))
        .find(function (className) {
          return className.indexOf('language-') === 0;
        });
      var languageName = language && language.slice('language-'.length);

      if (!dropdownLanguages.includes(languageName)) return;

      var details = document.createElement('details');
      details.className = 'post-code-dropdown';

      var summary = document.createElement('summary');
      summary.textContent = 'Show ' + languageName + ' code';
      details.appendChild(summary);
      block.parentNode.insertBefore(details, block);
      details.appendChild(block);
    });
  }

  function slugCount(map, base) {
    if (!map.has(base)) { map.set(base, 0); return base; }
    var n = map.get(base) + 1;
    map.set(base, n);
    return base + '-' + n;
  }

  function buildOutline() {
    var nav = document.getElementById('writeup-toc-nav');
    var content = document.querySelector('article.post-article .content');
    if (!nav || !content) return;

    var headings = Array.from(content.querySelectorAll('h2, h3'))
      .filter(function (h) { return !h.hasAttribute('data-toc-skip'); });

    if (headings.length < 2) {
      var panel = document.getElementById('writeup-toc-panel');
      if (panel) panel.style.display = 'none';
      return;
    }

    var usedIds = new Map();
    var list = document.createElement('ul');
    list.className = 'wtoc-list';
    var currentH2Item = null;
    var currentSubList = null;

    headings.forEach(function (heading) {
      if (!heading.id) {
        var base = heading.textContent.trim().toLowerCase()
          .replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
        heading.id = slugCount(usedIds, base || 'section');
      }

      var a = document.createElement('a');
      a.href = '#' + heading.id;
      a.className = 'wtoc-link';
      a.textContent = heading.textContent.trim();
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var target = document.getElementById(heading.id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.replaceState(null, '', '#' + heading.id);
        }
        closeMobileDrawer();
      });

      var li = document.createElement('li');
      li.className = 'wtoc-item';
      li.appendChild(a);

      if (heading.tagName === 'H2') {
        list.appendChild(li);
        currentH2Item = li;
        currentSubList = null;
      } else {
        if (!currentH2Item) { list.appendChild(li); return; }
        if (!currentSubList) {
          currentSubList = document.createElement('ul');
          currentSubList.className = 'wtoc-list wtoc-sub';
          currentH2Item.appendChild(currentSubList);
        }
        currentSubList.appendChild(li);
      }
    });

    nav.appendChild(list);
  }

  function initActiveTracking() {
    var nav = document.getElementById('writeup-toc-nav');
    var content = document.querySelector('article.post-article .content');
    if (!nav || !content) return;

    var headings = Array.from(content.querySelectorAll('h2, h3'))
      .filter(function (h) { return !h.hasAttribute('data-toc-skip'); });
    if (headings.length < 2) return;

    var links = nav.querySelectorAll('.wtoc-link');
    var linkMap = {};
    links.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      linkMap[id] = link;
    });

    var currentActive = null;

    var observer = new IntersectionObserver(function (entries) {
      var visible = [];
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          visible.push(entry);
        }
      });

      if (visible.length > 0) {
        visible.sort(function (a, b) {
          return a.boundingClientRect.top - b.boundingClientRect.top;
        });
        setActive(visible[0].target.id);
      }
    }, {
      rootMargin: '-80px 0px -65% 0px',
      threshold: 0
    });

    headings.forEach(function (h) { observer.observe(h); });

    function setActive(id) {
      if (currentActive === id) return;
      currentActive = id;

      links.forEach(function (l) { l.classList.remove('active'); });

      if (linkMap[id]) {
        linkMap[id].classList.add('active');
        var panel = document.getElementById('writeup-toc-panel');
        if (panel && linkMap[id].offsetTop > panel.clientHeight * 0.6) {
          panel.scrollTo({ top: linkMap[id].offsetTop - 80, behavior: 'smooth' });
        }
      }

      var mobileLinks = document.querySelectorAll('.writeup-mobile-toc-drawer .wtoc-link');
      mobileLinks.forEach(function (l) {
        l.classList.toggle('active', l.getAttribute('href') === '#' + id);
      });
    }
  }

  var mobileDrawerOpen = false;

  function initMobileToc() {
    var nav = document.getElementById('writeup-toc-nav');
    if (!nav || !nav.querySelector('.wtoc-link')) return;

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'writeup-mobile-toc-toggle';
    toggle.setAttribute('aria-label', 'On this page');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<i class="fa-solid fa-list-ul" aria-hidden="true"></i>';

    var overlay = document.createElement('div');
    overlay.className = 'writeup-mobile-toc-overlay';

    var drawer = document.createElement('div');
    drawer.className = 'writeup-mobile-toc-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'On this page');

    var header = document.createElement('div');
    header.className = 'wtoc-drawer-header';
    header.innerHTML = '<span class="wtoc-drawer-title">On this page</span>' +
      '<button type="button" class="wtoc-drawer-close" aria-label="Close">&times;</button>';
    drawer.appendChild(header);

    var cloned = nav.cloneNode(true);
    cloned.removeAttribute('id');
    drawer.appendChild(cloned);

    cloned.querySelectorAll('.wtoc-link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var id = link.getAttribute('href').slice(1);
        var target = document.getElementById(id);
        if (target) {
          closeMobileDrawer();
          setTimeout(function () {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            history.replaceState(null, '', '#' + id);
          }, 150);
        }
      });
    });

    document.body.appendChild(toggle);
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    toggle.addEventListener('click', function () {
      if (mobileDrawerOpen) { closeMobileDrawer(); }
      else { openMobileDrawer(); }
    });
    overlay.addEventListener('click', closeMobileDrawer);
    header.querySelector('.wtoc-drawer-close').addEventListener('click', closeMobileDrawer);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileDrawerOpen) closeMobileDrawer();
    });

    function openMobileDrawer() {
      mobileDrawerOpen = true;
      overlay.classList.add('visible');
      drawer.classList.add('visible');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.style.display = 'none';
      var first = drawer.querySelector('.wtoc-drawer-close');
      if (first) first.focus();
    }
  }

  function closeMobileDrawer() {
    var wasOpen = mobileDrawerOpen;
    mobileDrawerOpen = false;
    var overlay = document.querySelector('.writeup-mobile-toc-overlay');
    var drawer = document.querySelector('.writeup-mobile-toc-drawer');
    var toggle = document.querySelector('.writeup-mobile-toc-toggle');
    var hadFocus = !!(drawer && drawer.contains(document.activeElement));
    if (overlay) overlay.classList.remove('visible');
    if (drawer) drawer.classList.remove('visible');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      if (window.innerWidth < 1200) toggle.style.display = '';
      if (wasOpen && hadFocus) toggle.focus();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
