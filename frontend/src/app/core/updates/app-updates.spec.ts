import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdates, RELOAD_PAGE } from './app-updates';

function setup(over: object = {}) {
  const sw = {
    isEnabled: true,
    versionUpdates: new Subject<{ type: string }>(),
    unrecoverable: new Subject<object>(),
    checkForUpdate: jest.fn().mockResolvedValue(false),
    activateUpdate: jest.fn().mockResolvedValue(true),
    ...over,
  };
  const reload = jest.fn();
  TestBed.configureTestingModule({ providers: [{ provide: SwUpdate, useValue: sw }, { provide: RELOAD_PAGE, useValue: reload }] });
  const updates = TestBed.inject(AppUpdates);
  updates.start();
  return { sw, reload, updates };
}

describe('AppUpdates', () => {
  afterEach(() => jest.useRealTimers());

  it('offers a new version once it is downloaded, and never reloads by itself', () => {
    const { sw, reload, updates } = setup();
    sw.versionUpdates.next({ type: 'VERSION_DETECTED' });
    expect(updates.offered()).toBe(false);
    sw.versionUpdates.next({ type: 'VERSION_READY' });
    expect(updates.offered()).toBe(true);
    expect(reload).not.toHaveBeenCalled();
  });

  it('switches to it and reloads when asked, even when switching fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { sw, reload, updates } = setup();
    await updates.update();
    expect(sw.activateUpdate).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
    sw.activateUpdate.mockRejectedValue(new Error('x'));
    await updates.update();
    expect(reload).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('stays quiet after later, until another version comes out', () => {
    const { sw, updates } = setup();
    sw.versionUpdates.next({ type: 'VERSION_READY' });
    updates.later();
    expect([updates.offered(), updates.ready()]).toEqual([false, true]);
    sw.versionUpdates.next({ type: 'VERSION_READY' });
    expect(updates.offered()).toBe(true);
  });

  it('looks on opening, on returning to the app, and every four hours', () => {
    jest.useFakeTimers();
    const { sw } = setup();
    expect(sw.checkForUpdate).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(sw.checkForUpdate).toHaveBeenCalledTimes(2);
    jest.advanceTimersByTime(4 * 60 * 60 * 1000);
    expect(sw.checkForUpdate).toHaveBeenCalledTimes(3);
  });

  it('offers a reload when the app can no longer run from its own files', () => {
    const { sw, updates } = setup();
    sw.unrecoverable.next({});
    expect(updates.offered()).toBe(true);
  });

  it('says it is up to date only when the site was really reached', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { sw, updates } = setup();
    // Angular answers false both for "nothing new" and for "could not reach the site"; only the first sends this event.
    await expect(updates.check()).rejects.toThrow('could not be checked for');
    sw.checkForUpdate.mockImplementation(() => {
      sw.versionUpdates.next({ type: 'NO_NEW_VERSION_DETECTED' });
      return Promise.resolve(false);
    });
    expect(await updates.check()).toBe(false);
    warn.mockRestore();
  });

  it('does nothing without a service worker', async () => {
    const { sw, updates } = setup({ isEnabled: false });
    expect(await updates.check()).toBe(false);
    expect(sw.checkForUpdate).not.toHaveBeenCalled();
  });
});
