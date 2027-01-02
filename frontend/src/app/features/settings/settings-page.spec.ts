import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { signal, type WritableSignal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';
import { Auth } from '../../core/auth/auth';
import { AppUpdates } from '../../core/updates/app-updates';
import { SettingsPage } from './settings-page';

interface StubUser {
  userId: string;
  email: string;
  displayName: string;
  role: 'Admin' | 'Standard';
  emailVerified: boolean;
}

function defaultStubUser(): StubUser {
  return {
    userId: 'u',
    email: 'me@x.com',
    displayName: 'Me',
    role: 'Standard',
    emailVerified: true,
  };
}

/**
 * Auth stub whose `user` is a real signal so `updateProfile` mocks can patch
 * it, mirroring how the real Auth.refreshUser() updates auth.user() after a
 * successful PUT. `userSignal` is exposed for assertions.
 */
function authStub(over: {
  user?: StubUser | null;
  updateProfile?: jest.Mock;
}): Partial<Auth> & { userSignal: WritableSignal<StubUser | null> } {
  const initial = over.user === undefined ? defaultStubUser() : over.user;
  const userSignal = signal<StubUser | null>(initial);
  const updateProfile =
    over.updateProfile ??
    jest.fn((displayName: string) => {
      const current = userSignal();
      if (current) userSignal.set({ ...current, displayName });
    });
  return {
    user: userSignal,
    updateProfile,
    userSignal,
  };
}

function providers(stub: Partial<Auth>) {
  return [
    provideNoopAnimations(),
    provideRouter([]),
    { provide: Auth, useValue: stub },
  ];
}

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  TestBed.tick();
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe('SettingsPage', () => {
  it('renders the current user info', async () => {
    const stub = authStub({});
    await render(SettingsPage, { providers: providers(stub) });
    expect(screen.getByLabelText(/display name/i)).toHaveValue('Me');
    expect(screen.getByText('me@x.com')).toBeInTheDocument();
    expect(screen.getByText('Standard')).toBeInTheDocument();
  });

  it('shows a "not signed in" message when user is null', async () => {
    const stub = authStub({ user: null });
    await render(SettingsPage, { providers: providers(stub) });
    expect(screen.getByText(/not signed in/i)).toBeInTheDocument();
  });

  it('has Account and About, and no Sign out (that is in the side panel)', async () => {
    await render(SettingsPage, { providers: providers(authStub({})) });
    expect(screen.getByRole('heading', { level: 2, name: 'Account' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'About' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
  });

  it('keeps a visible title and a back-to-pages affordance (global toolbar removed)', async () => {
    await render(SettingsPage, { providers: providers(authStub({})) });
    expect(screen.getByRole('heading', { level: 1, name: /settings/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to pages/i })).toBeInTheDocument();
  });
});

describe('SettingsPage - display name form', () => {
  it('disables Save when the name is blank/whitespace or unchanged, enables it when changed', async () => {
    const stub = authStub({});
    await render(SettingsPage, { providers: providers(stub) });
    const input = screen.getByLabelText(/display name/i);
    const save = screen.getByRole('button', { name: /^save$/i });
    const user = userEvent.setup();

    // Unchanged (still "Me").
    expect(save).toBeDisabled();

    // Blank.
    await user.clear(input);
    await settle();
    expect(save).toBeDisabled();

    // Whitespace only.
    await user.type(input, '   ');
    await settle();
    expect(save).toBeDisabled();

    // Changed to a real value.
    await user.clear(input);
    await user.type(input, 'New Name');
    await settle();
    expect(save).toBeEnabled();
  });

  it('Save PUTs the new name via Auth.updateProfile, shows a success toast, and auth.user() updates', async () => {
    const stub = authStub({});
    await render(SettingsPage, { providers: providers(stub) });
    const snack = TestBed.inject(MatSnackBar);
    const openSpy = jest.spyOn(snack, 'open');
    const input = screen.getByLabelText(/display name/i);
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, 'New Name');
    await settle();
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await settle();

    expect(stub.updateProfile).toHaveBeenCalledWith('New Name');
    expect(openSpy).toHaveBeenCalledWith('Display name saved.', 'Dismiss', { duration: 4000 });
    expect(stub.userSignal()?.displayName).toBe('New Name');
  });

  it('shows the server error message on failure (ApiError-shaped rejection from the interceptor chain) and keeps the entered value', async () => {
    // This mirrors what Auth.updateProfile() actually rejects with in production: the
    // errorInterceptor turns every HttpErrorResponse into a plain ApiError object, not an
    // Error instance. See frontend/src/app/core/api/error-interceptor.ts.
    const updateProfile = jest.fn().mockRejectedValue({
      status: 400,
      code: 'validation_error',
      message: 'Display name already taken',
      requestId: 'req-123',
    });
    const stub = authStub({ updateProfile });
    await render(SettingsPage, { providers: providers(stub) });
    const snack = TestBed.inject(MatSnackBar);
    const openSpy = jest.spyOn(snack, 'open');
    const input = screen.getByLabelText(/display name/i);
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, 'Taken Name');
    await settle();
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await settle();

    expect(openSpy).toHaveBeenCalledWith('Display name already taken', 'Dismiss', { duration: 4000 });
    expect(input).toHaveValue('Taken Name');
    expect(stub.userSignal()?.displayName).toBe('Me');
  });

  it('shows the error message on failure (plain Error rejection, e.g. a network failure before the interceptor runs) and keeps the entered value', async () => {
    const updateProfile = jest.fn().mockRejectedValue(new Error('Failed to fetch'));
    const stub = authStub({ updateProfile });
    await render(SettingsPage, { providers: providers(stub) });
    const snack = TestBed.inject(MatSnackBar);
    const openSpy = jest.spyOn(snack, 'open');
    const input = screen.getByLabelText(/display name/i);
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, 'Taken Name');
    await settle();
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await settle();

    expect(openSpy).toHaveBeenCalledWith('Failed to fetch', 'Dismiss', { duration: 4000 });
    expect(input).toHaveValue('Taken Name');
    expect(stub.userSignal()?.displayName).toBe('Me');
  });
});


describe('SettingsPage - version and updates', () => {
  function updatesStub(over: object = {}) {
    return { canCheck: true, ready: signal(false), check: jest.fn().mockResolvedValue(false), update: jest.fn(), ...over };
  }

  async function open(updates: ReturnType<typeof updatesStub>) {
    await render(SettingsPage, { providers: [...providers(authStub({})), { provide: AppUpdates, useValue: updates }] });
  }

  it('shows the version', async () => {
    await open(updatesStub());
    expect(screen.getByTestId('app-version')).toHaveTextContent('Version dev');
  });

  it('shows the day it was built, when that is known', async () => {
    const before = environment.builtOn;
    environment.builtOn = '2027-01-02';
    try {
      await open(updatesStub());
      expect(screen.getByTestId('app-version')).toHaveTextContent('Version dev, built 2027-01-02');
    } finally {
      environment.builtOn = before;
    }
  });

  it('says to reload, and does not check, where old versions are not kept', async () => {
    const updates = updatesStub({ canCheck: false });
    await open(updates);
    await userEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(screen.getByTestId('update-check')).toHaveTextContent('reload the page to get the latest');
    expect(updates.check).not.toHaveBeenCalled();
  });

  it('checks on request and says when this is the latest version', async () => {
    const updates = updatesStub();
    await open(updates);
    await userEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await settle();
    expect(updates.check).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('update-check')).toHaveTextContent('You have the latest version.');
  });

  it('says when it could not check', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await open(updatesStub({ check: jest.fn().mockRejectedValue(new Error('offline')) }));
    await userEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await settle();
    expect(screen.getByTestId('update-check')).toHaveTextContent('Could not check. Are you online?');
    warn.mockRestore();
  });

  it('offers a waiting version, and updates only when asked', async () => {
    const updates = updatesStub({ ready: signal(true) });
    await open(updates);
    expect(updates.update).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(updates.update).toHaveBeenCalledTimes(1);
  });
});
