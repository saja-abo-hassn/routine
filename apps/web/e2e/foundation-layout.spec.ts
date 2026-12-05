import { expect, test } from '@playwright/test';

for (const language of ['en', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${language} ${theme} workspace layout fits the viewport`, async ({ page }, testInfo) => {
      await page.goto('/');
      if (language === 'ar') await page.getByRole('button', { name: 'العربية' }).click();
      if (theme === 'dark') await page.getByRole('button', { name: /Dark|داكن/ }).click();
      await page.goto('/dashboard');

      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const isPhone = testInfo.project.name === 'phone';
      const expectedNav = isPhone
        ? language === 'en'
          ? 'Mobile navigation'
          : 'التنقل للهواتف'
        : language === 'en'
          ? 'Main navigation'
          : 'التنقل الرئيسي';
      await expect(page.getByRole('navigation', { name: expectedNav })).toBeVisible();
      await expect(
        page.getByText(
          language === 'en' ? /Eng\. Saja Mohammed Abu Hassan/ : /المهندسة سجى محمد أبو حسن/,
        ),
      ).toBeVisible();

      const nav = page.getByRole('navigation', { name: expectedNav });
      const footer = page.locator('footer');
      const navBox = await nav.boundingBox();
      const footerBox = await footer.boundingBox();
      expect(navBox).not.toBeNull();
      expect(footerBox).not.toBeNull();
      if (isPhone && navBox && footerBox) {
        const overlapsVertically =
          navBox.y < footerBox.y + footerBox.height && navBox.y + navBox.height > footerBox.y;
        expect(overlapsVertically).toBe(false);
      }

      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    });
  }
}
