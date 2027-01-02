import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideRouter, Router } from '@angular/router';
import { Auth } from '../../core/auth/auth';
import { SideNav } from './side-nav';

async function setup(role: 'Admin' | 'Standard') {
  const signOut = jest.fn();
  const chosen = jest.fn();
  const auth = { user: () => ({ userId: 'u', email: 'me@x.com', displayName: 'Me', role, emailVerified: true }), signOut };
  await render(SideNav, {
    providers: [provideRouter([{ path: '**', children: [] }]), { provide: Auth, useValue: auth }],
    on: { chosen },
  });
  return { signOut, chosen };
}

describe('SideNav', () => {
  it('lists Admin, Settings, the email, the version and Sign out for an admin', async () => {
    await setup('Admin');
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
    expect(screen.getByText('me@x.com')).toBeInTheDocument();
    expect(screen.getByTestId('app-version')).toHaveTextContent('Version dev'); // environment.ts default
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('does not offer Admin to a standard user', async () => {
    await setup('Standard');
    expect(screen.queryByTestId('nav-admin')).not.toBeInTheDocument();
    expect(screen.getByTestId('nav-settings')).toBeInTheDocument();
  });

  it('says an item was chosen, and marks the page being shown', async () => {
    const { chosen } = await setup('Admin');
    await userEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(chosen).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/settings');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Admin' })).not.toHaveAttribute('aria-current');
  });

  it('signs out and goes to sign-in', async () => {
    const { signOut, chosen } = await setup('Standard');
    const navigate = jest.spyOn(TestBed.inject(Router), 'navigate');
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(chosen).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/redirecting']);
  });
});
