import { routes } from './app.routes';
import { adminGuard } from './core/auth/admin-guard';
import { authGuard } from './core/auth/auth-guard';

const route = (path: string) => routes.find((r) => r.path === path);

describe('app.routes', () => {
  it('opens /settings to everyone signed in', () => {
    expect(route('settings')?.canActivate).toEqual([authGuard]);
  });

  it('keeps /admin and the screens under it for admins', () => {
    for (const path of ['admin', 'admin/users', 'admin/invitations', 'admin/page-types', 'admin/rebuild-page-index']) {
      expect(route(path)?.canActivate).toEqual([authGuard, adminGuard]);
    }
  });

  it('sends the old /profile address to /settings', () => {
    expect(route('profile')?.redirectTo).toBe('settings');
  });

  it('registers /403 and /redirecting', () => {
    expect(routes.some((r) => r.path === '403')).toBe(true);
    expect(routes.some((r) => r.path === 'redirecting')).toBe(true);
  });
});
