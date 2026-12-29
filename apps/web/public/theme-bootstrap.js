(() => {
  const VALID_MODES = ['light', 'sunset', 'dark', 'auto'];
  const META_COLORS = {
    light: '#F8F7FC',
    sunset: '#FDF1E8',
    dark: '#0B1326',
  };

  function resolveTheme(mode) {
    if (mode === 'auto') {
      const hour = new Date().getHours();
      if (hour >= 6 && hour < 17) return 'light';
      if (hour >= 17 && hour < 20) return 'sunset';
      return 'dark';
    }
    return mode === 'sunset' || mode === 'dark' ? mode : 'light';
  }

  try {
    const storedUi = JSON.parse(localStorage.getItem('routine-ui') || 'null');
    const storedPref = JSON.parse(localStorage.getItem('routine-preferences') || 'null');
    const lang =
      storedUi?.state?.language === 'ar' || storedPref?.state?.language === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    const rawTheme = storedPref?.state?.theme;
    const mode = VALID_MODES.includes(rawTheme) ? rawTheme : 'light';
    const resolved = resolveTheme(mode);
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeMode = mode;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && META_COLORS[resolved]) {
      meta.setAttribute('content', META_COLORS[resolved]);
    }
  } catch {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.documentElement.dataset.theme = 'light';
    document.documentElement.dataset.themeMode = 'light';
  }
})();
