/* NAVSIM benchmark tabs and section navigation. */
(() => {
  'use strict';
  const root = document;

  root.querySelectorAll('.navsim-results').forEach(section => {
    const tabs = [...section.querySelectorAll('[data-benchmark-tab]')];
    function activate(tab) {
      tabs.forEach(item => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      section.querySelectorAll('[data-benchmark-panel]').forEach(panel => {
        panel.hidden = panel.dataset.benchmarkPanel !== tab.dataset.benchmarkTab;
      });
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        tabs[next].focus();
        tabs[next].click();
      });
    });
  });

  root.querySelectorAll('.section-menu a').forEach(link => {
    link.addEventListener('click', () => {
      link.closest('details').open = false;
    });
  });

})();
