import { render, screen } from '@testing-library/angular';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { AdminPage } from './admin-page';

const providers = () => [provideNoopAnimations(), provideRouter([])];

describe('AdminPage', () => {
  it('renders the admin tiles, without an account tile', async () => {
    await render(AdminPage, { providers: providers() });
    expect(screen.getByRole('link', { name: /page types/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /user management/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /invitations/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /rebuild page index/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /profile/i })).not.toBeInTheDocument();
  });

  it('each admin tile links to the expected admin URL', async () => {
    await render(AdminPage, { providers: providers() });
    expect(screen.getByRole('link', { name: /page types/i }).getAttribute('href')).toBe('/admin/page-types');
    expect(screen.getByRole('link', { name: /user management/i }).getAttribute('href')).toBe('/admin/users');
    expect(screen.getByRole('link', { name: /invitations/i }).getAttribute('href')).toBe('/admin/invitations');
    expect(screen.getByRole('link', { name: /rebuild page index/i }).getAttribute('href')).toBe('/admin/rebuild-page-index');
  });

  it('keeps a visible title and a back-to-pages affordance (global toolbar removed)', async () => {
    await render(AdminPage, { providers: providers() });
    expect(screen.getByRole('heading', { level: 1, name: /admin/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to pages/i })).toBeInTheDocument();
  });
});
