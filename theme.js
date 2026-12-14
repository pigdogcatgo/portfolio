(() => {
  const root = document.documentElement;
  const systemPreference = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;

  try {
    preference = localStorage.getItem('site-theme');
  } catch {
    // The control still works for the current page if storage is unavailable.
  }

  function applyTheme(button) {
    const dark = preference === 'dark' || (preference !== 'light' && systemPreference.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    button?.setAttribute('aria-pressed', String(dark));
  }

  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    applyTheme(button);
    button.hidden = false;

    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('site-theme', preference);
      } catch {
        // Keep the in-memory setting when storage is unavailable.
      }
      applyTheme(button);
    });

    systemPreference.addEventListener('change', () => applyTheme(button));
  });
})();
