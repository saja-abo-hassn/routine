import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { DesktopSidebar } from './DesktopSidebar';
import { WorkspaceLayout } from './WorkspaceLayout';

afterEach(async () => {
  cleanup();
  await setLanguage('en');
});

function renderLayout(children: React.ReactNode) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <WorkspaceLayout>{children}</WorkspaceLayout>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe('WorkspaceLayout', () => {
  it('shows all destinations, sidebar SVG icon + English brand text, no navbar logo, and localized credit', async () => {
    await setLanguage('en');
    const { container } = renderLayout(<h1>Workspace content</h1>);

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    for (const label of [
      'Dashboard',
      'Your Routine',
      'Health & Fitness',
      'Work & Focus',
      'Spiritual Space',
      'Self-Care',
      'Culture & Growth',
      'Friends',
      'Settings',
    ]) {
      expect(screen.getAllByRole('link', { name: label })).toHaveLength(2);
    }
    expect(screen.getAllByRole('link', { name: 'Your Routine' })[0]).toHaveAttribute(
      'href',
      '/routine',
    );

    const sidebarBrand = container.querySelector('.sidebar-brand');
    expect(sidebarBrand).not.toBeNull();
    expect(sidebarBrand?.querySelector('img')).toHaveAttribute('src', '/logo-icon.svg');
    expect(sidebarBrand?.querySelector('.sidebar-brand-text')?.textContent).toBe('Routine');
    expect(screen.queryByText('روتين')).not.toBeInTheDocument();

    // Navbar (top toolbar & mobile bottom nav) must not contain any brand logo image
    expect(container.querySelector('.workspace-toolbar img')).toBeNull();
    expect(container.querySelector('.mobile-bottom-nav img')).toBeNull();

    expect(
      screen.getByText('All Rights Reserved © Eng. Saja Mohammed Abu Hasan'),
    ).toBeInTheDocument();
  });

  it('localizes the sidebar brand text to Arabic only and hides text when collapsed', async () => {
    await setLanguage('ar');
    const { container } = renderLayout(<h1>المحتوى</h1>);

    expect(screen.getAllByRole('link', { name: 'لوحة التحكم' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'روتينك' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'روتينك' })[0]).toHaveAttribute('href', '/routine');
    expect(screen.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeInTheDocument();

    const sidebarBrand = container.querySelector('.sidebar-brand');
    expect(sidebarBrand?.querySelector('img')).toHaveAttribute('src', '/logo-icon.svg');
    expect(sidebarBrand?.querySelector('.sidebar-brand-text')?.textContent).toBe('روتين');
    expect(screen.queryByText('Routine')).not.toBeInTheDocument();

    expect(
      screen.getByText('جميع الحقوق محفوظة للمهندسة سجى محمد أبو حسن ©'),
    ).toBeInTheDocument();

    cleanup();
    const queryClient = new QueryClient();
    const collapsedView = render(
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <MemoryRouter>
            <DesktopSidebar collapsed />
          </MemoryRouter>
        </I18nextProvider>
      </QueryClientProvider>,
    );
    expect(collapsedView.container.querySelector('.sidebar-brand img')).toHaveAttribute(
      'src',
      '/logo-icon.svg',
    );
    expect(collapsedView.container.querySelector('.sidebar-brand-text')).toBeNull();
  });
});
