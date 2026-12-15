/* NAVSIM benchmark tabs, scene selection, and section navigation. */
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

  // BEV options are populated by bev-player.js before this script runs.
  root.querySelectorAll('.scene-select').forEach(select => {
    const count = select.options.length;
    if (count < 2) return;

    if (select.id !== 'hugsim-scene') {
      for (const option of select.options) {
        option.textContent += ` of ${count}`;
      }
    }

    function stepButton(text, step) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.setAttribute('aria-label', `${text} ${select.getAttribute('aria-label')}`);
      button.setAttribute('aria-controls', select.id);
      button.addEventListener('click', () => {
        select.selectedIndex = (select.selectedIndex + step + count) % count;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      return button;
    }

    select.before(stepButton('Previous', -1));
    select.after(stepButton('Next', 1));
  });

  root.querySelectorAll('.section-menu a').forEach(link => {
    link.addEventListener('click', () => {
      link.closest('details').open = false;
    });
  });

})();
