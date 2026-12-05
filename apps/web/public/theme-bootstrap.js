(() => {
  try {
    const storedUi = JSON.parse(localStorage.getItem('routine-ui') || 'null');
    const storedPref = JSON.parse(localStorage.getItem('routine-preferences') || 'null');
    const lang =
      storedUi?.state?.language === 'ar' || storedPref?.state?.language === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  } catch {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }
})();
