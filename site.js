(function () {
  'use strict';

  var doc = document;

  var header = doc.querySelector('[data-header]');
  var navToggle = doc.querySelector('[data-nav-toggle]');
  var navLabel = doc.querySelector('[data-nav-label]');
  var nav = doc.getElementById('primary-nav');
  var desktopQuery = window.matchMedia('(min-width: 900px)');

  function setNav(open) {
    if (!header || !navToggle) return;
    header.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (navLabel) navLabel.textContent = open ? 'Close' : 'Menu';
  }

  if (header && navToggle && nav) {
    navToggle.addEventListener('click', function () {
      setNav(!header.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (link && header.classList.contains('is-open')) setNav(false);
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('is-open')) {
        setNav(false);
        navToggle.focus();
      }
    });

    doc.addEventListener('click', function (event) {
      if (header.classList.contains('is-open') && !header.contains(event.target)) setNav(false);
    });

    var onDesktopChange = function () {
      if (desktopQuery.matches) setNav(false);
    };

    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onDesktopChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onDesktopChange);
  }

  var copyStatus = doc.getElementById('copy-status');

  function fallbackCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    doc.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = doc.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    doc.body.removeChild(area);
    return ok;
  }

  function selectContents(target) {
    try {
      var range = doc.createRange();
      range.selectNodeContents(target);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (err) {
      // Selection is a best-effort fallback when the clipboard is blocked.
    }
  }

  function clearCopyTimer(button) {
    if (button._copyTimer) {
      window.clearTimeout(button._copyTimer);
      button._copyTimer = null;
    }
  }

  function finishCopy(button, target, ok) {
    var baseLabel = button.getAttribute('data-copy-default') || 'Copy';
    var copyName = button.getAttribute('data-copy-name') || baseLabel;
    button.classList.remove('is-busy');
    if (ok) {
      button.textContent = 'Copied';
      button.classList.add('is-copied');
      button.classList.remove('is-error');
      if (copyStatus) copyStatus.textContent = copyName + ': copied to clipboard.';
    } else {
      button.textContent = 'Copy failed';
      button.classList.add('is-error');
      button.classList.remove('is-copied');
      selectContents(target);
      if (copyStatus) copyStatus.textContent = 'Copy failed. The text is selected so you can copy it manually.';
    }
    clearCopyTimer(button);
    button._copyTimer = window.setTimeout(function () {
      button.textContent = baseLabel;
      button.classList.remove('is-copied', 'is-error', 'is-busy');
      button._copyTimer = null;
    }, 2200);
  }

  function runCopy(button) {
    var selector = button.getAttribute('data-copy');
    var target = selector ? doc.querySelector(selector) : null;
    if (!target) {
      button.textContent = 'Copy failed';
      button.classList.add('is-error');
      if (copyStatus) copyStatus.textContent = 'Copy failed. The text target was not found.';
      clearCopyTimer(button);
      button._copyTimer = window.setTimeout(function () {
        button.textContent = button.getAttribute('data-copy-default') || 'Copy';
        button.classList.remove('is-error', 'is-busy');
        button._copyTimer = null;
      }, 2200);
      return;
    }

    var text = target.textContent;
    clearCopyTimer(button);
    button.classList.remove('is-copied', 'is-error');
    button.classList.add('is-busy');
    button.textContent = 'Copying...';

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () {
          finishCopy(button, target, true);
        },
        function () {
          finishCopy(button, target, fallbackCopy(text));
        }
      );
    } else {
      finishCopy(button, target, fallbackCopy(text));
    }
  }

  Array.prototype.forEach.call(doc.querySelectorAll('.copy-btn'), function (button) {
    button.addEventListener('click', function () {
      runCopy(button);
    });
  });

  Array.prototype.forEach.call(doc.querySelectorAll('[data-tabs]'), function (container) {
    var tablist = container.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(container.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(container.querySelectorAll('[role="tabpanel"]'));
    if (!tablist || !tabs.length || !panels.length) return;

    function activate(tab, moveFocus) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        var panel = doc.getElementById(item.getAttribute('aria-controls'));
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.setAttribute('tabindex', selected ? '0' : '-1');
        if (panel) {
          panel.hidden = !selected;
          if (selected) panel.setAttribute('data-active', 'true');
          else panel.removeAttribute('data-active');
        }
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab) {
      var selected = tab.getAttribute('aria-selected') === 'true';
      var panel = doc.getElementById(tab.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !selected;
        if (selected) panel.setAttribute('data-active', 'true');
        else panel.removeAttribute('data-active');
      }
      tab.addEventListener('click', function () {
        activate(tab, false);
      });
    });

    tablist.addEventListener('keydown', function (event) {
      var index = tabs.indexOf(doc.activeElement);
      if (index < 0) return;
      var next = null;

      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (event.key === 'Home') next = tabs[0];
      else if (event.key === 'End') next = tabs[tabs.length - 1];
      else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate(tabs[index], true);
        return;
      }

      if (next) {
        event.preventDefault();
        activate(next, true);
      }
    });
  });

  var benchList = doc.getElementById('bench-bars');
  var benchName = doc.getElementById('bench-workload-name');
  var benchDesc = doc.getElementById('bench-workload-desc');
  var benchStatus = doc.getElementById('bench-status');
  var benchDataEl = doc.getElementById('bench-data');
  var workloadInputs = doc.querySelectorAll('input[name="workload"]');
  var dataset = null;

  if (benchDataEl) {
    try {
      dataset = JSON.parse(benchDataEl.textContent);
    } catch (err) {
      dataset = null;
    }
  }

  var seriesClass = {
    wangc: 'bench-fill--amber',
    arm64: 'bench-fill--teal',
    control: 'bench-fill--sage'
  };

  function findWorkload(id) {
    if (!dataset || !Array.isArray(dataset.workloads)) return null;
    for (var i = 0; i < dataset.workloads.length; i += 1) {
      if (dataset.workloads[i].id === id) return dataset.workloads[i];
    }
    return null;
  }

  function showBenchMessage(kind, message) {
    if (!benchList) return;
    benchList.textContent = '';
    var item = doc.createElement('li');
    item.className = 'bench-message bench-message--' + kind;
    if (kind === 'error') item.setAttribute('role', 'alert');
    item.textContent = message;
    benchList.appendChild(item);
    if (benchStatus) benchStatus.textContent = message;
  }

  function numberText(value) {
    return Number(value).toFixed(2);
  }

  function isValidNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function renderBench(id) {
    if (!benchList || !benchName || !benchDesc) return;
    if (!dataset) {
      showBenchMessage('error', 'Benchmark data could not be loaded. Reload the page to try again.');
      return;
    }

    var workload = findWorkload(id);
    if (!workload) {
      showBenchMessage('error', 'Benchmark data for this workload is unavailable. Choose another workload.');
      return;
    }

    benchName.textContent = workload.name;
    benchDesc.textContent = workload.desc;

    var rows = Array.isArray(workload.rows) ? workload.rows : [];
    var values = [];
    rows.forEach(function (row) {
      if (isValidNumber(row.min)) values.push(row.min);
    });

    if (!rows.length || !values.length) {
      showBenchMessage('empty', 'No measurements are recorded for this workload.');
      return;
    }

    var max = Math.max.apply(null, values);
    benchList.textContent = '';

    rows.forEach(function (row) {
      var hasMin = isValidNumber(row.min);
      var item = doc.createElement('li');
      item.className = 'bench-row' + (hasMin ? '' : ' bench-row--missing');

      var labelWrap = doc.createElement('div');
      labelWrap.className = 'bench-row-label';
      var backend = doc.createElement('span');
      backend.className = 'bench-backend';
      backend.textContent = row.backend;
      labelWrap.appendChild(backend);
      if (row.note) {
        var note = doc.createElement('span');
        note.className = 'bench-backend-note';
        note.textContent = row.note;
        labelWrap.appendChild(note);
      }
      item.appendChild(labelWrap);

      var track = doc.createElement('div');
      track.className = 'bench-track' + (hasMin ? '' : ' bench-track--empty');
      track.setAttribute('aria-hidden', 'true');
      if (hasMin) {
        var fill = doc.createElement('span');
        fill.className = 'bench-fill ' + (seriesClass[row.series] || 'bench-fill--sage');
        fill.style.width = ((row.min / max) * 100).toFixed(2) + '%';
        track.appendChild(fill);
      }
      item.appendChild(track);

      var numbers = doc.createElement('div');
      numbers.className = 'bench-numbers';
      if (hasMin) {
        var main = doc.createElement('span');
        main.className = 'bench-main';
        var strong = doc.createElement('strong');
        strong.textContent = numberText(row.min);
        main.appendChild(strong);
        main.appendChild(doc.createTextNode(' ms '));
        var tag = doc.createElement('span');
        tag.className = 'bench-tag';
        tag.textContent = 'min';
        main.appendChild(tag);
        numbers.appendChild(main);
        if (isValidNumber(row.median)) {
          var sub = doc.createElement('span');
          sub.className = 'bench-sub';
          sub.textContent = 'median ' + numberText(row.median) + ' ms';
          numbers.appendChild(sub);
        }
      } else {
        var notRun = doc.createElement('span');
        notRun.className = 'bench-notrun';
        notRun.textContent = 'not run';
        numbers.appendChild(notRun);
      }
      item.appendChild(numbers);
      benchList.appendChild(item);
    });

    if (benchStatus) {
      benchStatus.textContent = 'Showing ' + workload.name + ': ' + workload.desc + '. Lower is faster.';
    }
  }

  if (benchList && benchName && benchDesc && workloadInputs.length) {
    Array.prototype.forEach.call(workloadInputs, function (input) {
      input.addEventListener('change', function () {
        if (input.checked) renderBench(input.value);
      });
    });

    var checkedInput = doc.querySelector('input[name="workload"]:checked');
    renderBench(checkedInput ? checkedInput.value : 'str_scan');
  }

  var pkgGrid = doc.getElementById('pkg-grid');
  var pkgSearch = doc.getElementById('pkg-search');
  var pkgCount = doc.getElementById('pkg-count');
  var pkgEmpty = doc.getElementById('pkg-empty');
  var filterBtns = Array.prototype.slice.call(doc.querySelectorAll('[data-filter]'));

  if (pkgGrid && filterBtns.length) {
    var activeFilter = 'all';
    var pkgRows = Array.prototype.slice.call(pkgGrid.querySelectorAll('.pkg-row'));

    function applyPkgFilter() {
      var q = pkgSearch ? pkgSearch.value.trim().toLowerCase() : '';
      var shown = 0;
      pkgRows.forEach(function (row) {
        var cat = row.getAttribute('data-pkg-cat') || '';
        var text = (row.textContent || '').toLowerCase();
        var okCat = activeFilter === 'all' || cat === activeFilter;
        var okQ = !q || text.indexOf(q) >= 0;
        var vis = okCat && okQ;
        row.hidden = !vis;
        if (vis) shown += 1;
      });
      if (pkgCount) {
        pkgCount.textContent = 'Showing ' + shown + ' of ' + pkgRows.length + ' pure-Wang packages.';
      }
      if (pkgEmpty) {
        pkgEmpty.hidden = shown !== 0;
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        filterBtns.forEach(function (other) {
          other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
        });
        applyPkgFilter();
      });
    });

    if (pkgSearch) {
      pkgSearch.addEventListener('input', applyPkgFilter);
    }

    applyPkgFilter();
  }
})();
