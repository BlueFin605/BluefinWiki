import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

/** Reloads the page. A token so tests can replace it. */
export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', { providedIn: 'root', factory: () => () => location.reload() });

const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

/**
 * Knows when a newer version has been deployed. It never reloads on its own, because a half-filled form would be lost:
 * the person is offered the update and chooses. Does nothing where there is no service worker, such as `ng serve`.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdates {
  private readonly sw = inject(SwUpdate, { optional: true });
  private readonly reloadPage = inject(RELOAD_PAGE);
  private readonly destroyRef = inject(DestroyRef);
  private readonly postponed = signal(false);
  private started = false;

  readonly canCheck = this.sw?.isEnabled ?? false;
  /** A newer version is downloaded and waiting. */
  readonly ready = signal(false);
  /** The person should be asked now: they have not already said later. */
  readonly offered = computed(() => this.ready() && !this.postponed());

  /** Looks for a new version now, whenever the app is returned to, and every few hours while it stays open. */
  start(): void {
    if (this.started || !this.sw?.isEnabled) return;
    this.started = true;
    this.sw.versionUpdates.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ type }) => {
      if (type === 'VERSION_READY') this.offer();
    });
    // The browser threw away files this version still needs. Only a reload fixes that.
    this.sw.unrecoverable.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.offer());

    const look = (): void => void this.check().catch((err: unknown) => console.warn('Could not look for a new version', err));
    const onReturn = (): void => {
      if (document.visibilityState === 'visible') look();
    };
    document.addEventListener('visibilitychange', onReturn);
    const timer = setInterval(look, CHECK_EVERY_MS);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', onReturn);
      clearInterval(timer);
    });
    look();
  }

  /**
   * True when a newer version is waiting. Fails when the site cannot be reached or the new version cannot be downloaded:
   * Angular answers false for those too, so "nothing new" counts only when its own event says so.
   */
  async check(): Promise<boolean> {
    if (!this.sw?.isEnabled) return this.ready();
    let upToDate = false;
    const events = this.sw.versionUpdates.subscribe(({ type }) => (upToDate ||= type === 'NO_NEW_VERSION_DETECTED'));
    try {
      if (await this.sw.checkForUpdate()) this.offer();
    } finally {
      events.unsubscribe();
    }
    if (!this.ready() && !upToDate) throw new Error('A new version could not be checked for or downloaded');
    return this.ready();
  }

  async update(): Promise<void> {
    try {
      await this.sw?.activateUpdate();
    } catch (err: unknown) {
      console.warn('The new version could not be switched to directly', err); // Reloading picks it up anyway.
    }
    this.reloadPage();
  }

  /** Stays quiet until another version comes out. The Settings page still offers this one. */
  later(): void {
    this.postponed.set(true);
  }

  private offer(): void {
    this.ready.set(true);
    this.postponed.set(false);
  }
}
