import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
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
  it('shows all destinations, an accessible navigation landmark, and the localized credit', async () => {
    await setLanguage('en');
    renderLayout(<h1>Workspace content</h1>);

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    for (const label of [
      'Dashboard',
      'Your Routine',
      'Health & Fitness',
      'Work & Focus',
      'Spiritual Space',
      'Self-Care',
      'Culture & Growth',
    ]) {
      expect(screen.getAllByRole('link', { name: label })).toHaveLength(2);
    }
    expect(screen.getAllByRole('link', { name: 'Your Routine' })[0]).toHaveAttribute(
      'href',
      '/routine',
    );
    const logos = screen.getAllByRole('img', { name: 'Routine' });
    expect(logos).toHaveLength(3);
    for (const logo of logos) {
      expect(logo).toHaveAttribute('src', '/logo.png');
    }
    expect(screen.queryByText('Routine')).not.toBeInTheDocument();
    expect(
      screen.getByText('All Rights Reserved © Eng. Saja Mohammed Abu Hasan'),
    ).toBeInTheDocument();
  });

  it('localizes the destination labels and credit in Arabic', async () => {
    await setLanguage('ar');
    renderLayout(<h1>المحتوى</h1>);

    expect(screen.getAllByRole('link', { name: 'لوحة التحكم' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'روتينك' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'روتينك' })[0]).toHaveAttribute('href', '/routine');
    expect(screen.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Routine' })).toHaveLength(3);
    expect(screen.queryByText('روتين')).not.toBeInTheDocument();
    expect(
      screen.getByText('جميع الحقوق محفوظة للمهندسة سجى محمد أبو حسن ©'),
    ).toBeInTheDocument();
  });
});
