/*
 * Search + filter for server-rendered lists (Writeups, Logs, Archives).
 * Without JavaScript every entry is still listed; the controls stay hidden.
 *
 * Markup contract (all inside [data-filter-root]):
 *   [data-filter-controls]            revealed once this script runs
 *   input[data-filter-search]         free-text search over each item's data-search
 *   select[data-filter="key"]         one value per key ('' = all)
 *   button[data-filter-btn="key"][data-value="v"]  toggle group, aria-pressed ('' = all)
 *   [data-item]                       an entry; data-<key>="a|b" lists its values
 *   [data-filter-group]               hidden when none of its items are visible
 *   [data-filter-count]               live result count
 *   [data-filter-empty]               shown when nothing matches
 *   [data-filter-clear]               resets everything
 *   [data-filter-index] a[href^="#"]  jump links, dimmed when their target group is hidden
 *   data-filter-params="a b" on the root  extra keys set only from the URL (no visible control),
 *                                     e.g. ?topic=… used by links from other pages
 * Filter state is mirrored to the query string (?q=…&category=…) so results can be linked.
 */
(function () {
  'use strict';

  function setup(root) {
    var search = root.querySelector('[data-filter-search]');
    var selects = Array.prototype.slice.call(root.querySelectorAll('select[data-filter]'));
    var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-filter-btn]'));
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-item]'));
    var groups = Array.prototype.slice.call(root.querySelectorAll('[data-filter-group]'));
    var countEl = root.querySelector('[data-filter-count]');
    var emptyEl = root.querySelector('[data-filter-empty]');
    var clears = Array.prototype.slice.call(root.querySelectorAll('[data-filter-clear]'));
    var indexLinks = Array.prototype.slice.call(root.querySelectorAll('[data-filter-index] a[href^="#"]'));
    var noun = root.getAttribute('data-filter-noun') || 'entry';
    var nouns = root.getAttribute('data-filter-nouns') || noun + 's';
    var total = items.length;

    Array.prototype.forEach.call(root.querySelectorAll('[data-filter-controls]'), function (el) {
      el.hidden = false;
    });

    var state = { q: '' };

    function buttonKeys() {
      var keys = [];
      buttons.forEach(function (b) {
        var k = b.getAttribute('data-filter-btn');
        if (keys.indexOf(k) < 0) keys.push(k);
      });
      return keys;
    }

    function allKeys() {
      var extra = (root.getAttribute('data-filter-params') || '').split(/\s+/).filter(Boolean);
      return selects.map(function (s) { return s.getAttribute('data-filter'); }).concat(buttonKeys(), extra);
    }

    function readUrl() {
      var params = new URLSearchParams(window.location.search);
      state.q = params.get('q') || '';
      allKeys().forEach(function (k) { state[k] = (params.get(k) || '').toLowerCase(); });
    }

    function writeUrl() {
      if (!window.history || !window.history.replaceState) return;
      var params = new URLSearchParams(window.location.search);
      params.delete('q');
      if (state.q) params.set('q', state.q);
      allKeys().forEach(function (k) {
        params.delete(k);
        if (state[k]) params.set(k, state[k]);
      });
      var qs = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    }

    function syncControls() {
      if (search) search.value = state.q;
      selects.forEach(function (s) {
        var k = s.getAttribute('data-filter');
        var wanted = state[k] || '';
        var exists = Array.prototype.some.call(s.options, function (o) { return o.value === wanted; });
        if (!exists) state[k] = '';
        s.value = state[k] || '';
      });
      buttons.forEach(function (b) {
        var k = b.getAttribute('data-filter-btn');
        var exists = buttons.some(function (x) {
          return x.getAttribute('data-filter-btn') === k && x.getAttribute('data-value') === state[k];
        });
        if (!exists) state[k] = '';
        b.setAttribute('aria-pressed', String((b.getAttribute('data-value') || '') === (state[k] || '')));
      });
    }

    function isActive() {
      if (state.q.trim()) return true;
      return allKeys().some(function (k) { return !!state[k]; });
    }

    function matches(item, terms, keys) {
      for (var i = 0; i < keys.length; i++) {
        var want = state[keys[i]];
        if (!want) continue;
        var have = (item.getAttribute('data-' + keys[i]) || '').split('|');
        if (have.indexOf(want) < 0) return false;
      }
      if (terms.length) {
        var hay = item.getAttribute('data-search') || '';
        for (var j = 0; j < terms.length; j++) {
          if (hay.indexOf(terms[j]) < 0) return false;
        }
      }
      return true;
    }

    function apply() {
      var keys = allKeys();
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;

      items.forEach(function (item) {
        var ok = matches(item, terms, keys);
        item.hidden = !ok;
        if (ok) shown++;
      });

      groups.forEach(function (g) {
        g.hidden = !g.querySelector('[data-item]:not([hidden])');
      });

      indexLinks.forEach(function (a) {
        var target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
        var off = !!(target && target.hidden);
        a.classList.toggle('is-empty', off);
        if (off) {
          a.setAttribute('aria-disabled', 'true');
          a.setAttribute('tabindex', '-1');
        } else {
          a.removeAttribute('aria-disabled');
          a.removeAttribute('tabindex');
        }
      });

      var active = isActive();
      if (countEl) {
        countEl.textContent = active
          ? 'Showing ' + shown + ' of ' + total + ' ' + (total === 1 ? noun : nouns)
          : total + ' ' + (total === 1 ? noun : nouns);
        var status = countEl.closest('.jr-status');
        if (status) status.classList.toggle('is-idle', !active);
      }
      if (emptyEl) emptyEl.hidden = shown !== 0;
      clears.forEach(function (c) {
        if (!emptyEl || !emptyEl.contains(c)) c.hidden = !active;
      });
      writeUrl();
    }

    if (search) {
      search.addEventListener('input', function () {
        state.q = search.value;
        apply();
      });
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && search.value) {
          e.preventDefault();
          search.value = '';
          state.q = '';
          apply();
        }
      });
    }

    selects.forEach(function (s) {
      s.addEventListener('change', function () {
        state[s.getAttribute('data-filter')] = s.value;
        apply();
      });
    });

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        state[b.getAttribute('data-filter-btn')] = b.getAttribute('data-value') || '';
        syncControls();
        apply();
      });
    });

    clears.forEach(function (c) {
      c.addEventListener('click', function () {
        state.q = '';
        allKeys().forEach(function (k) { state[k] = ''; });
        syncControls();
        apply();
        if (search) search.focus();
      });
    });

    readUrl();
    syncControls();
    apply();
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filter-root]'), setup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
