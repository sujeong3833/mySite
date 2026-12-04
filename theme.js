(() => {
  const storageKey = 'saha-site-theme';
  const root = document.documentElement;

  try {
    root.dataset.theme = localStorage.getItem(storageKey) === 'light' ? 'light' : 'dark';
  } catch {
    root.dataset.theme = 'dark';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('theme-toggle');

    function applyTheme(theme) {
      root.dataset.theme = theme;
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }

    applyTheme(root.dataset.theme);
    toggle.hidden = false;

    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
      try {
        localStorage.setItem(storageKey, theme);
      } catch {
        // The current page can still switch themes when storage is unavailable.
      }
    });

    window.addEventListener('storage', (event) => {
      if (event.key === storageKey || event.key === null) {
        applyTheme(event.newValue === 'light' ? 'light' : 'dark');
      }
    });
  });
})();
