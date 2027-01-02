import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { environment } from '../../../environments/environment';
import { AppUpdates } from '../../core/updates/app-updates';

/** Which version is running, and a way to look for a newer one. */
@Component({
  selector: 'wiki-app-version',
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p data-testid="app-version">
      Version {{ version || 'not recorded' }}@if (builtOn) {, built {{ builtOn }}}
    </p>
    @if (updates.ready()) {
      <p>A new version is ready. Updating loses anything you have not saved.</p>
      <button mat-flat-button type="button" data-testid="update-from-settings" (click)="updates.update()">Update</button>
    } @else {
      <button
        mat-stroked-button
        type="button"
        data-testid="check-for-updates"
        [disabled]="checking()"
        (click)="check()"
      >
        Check for updates
      </button>
    }
    <p role="status" data-testid="update-check">{{ result() }}</p>
  `,
  styles: `
    :host { display: block; }
    p { margin: 0 0 0.75rem; color: var(--mat-sys-on-surface-variant); }
    p[role='status'] { margin: 0.5rem 0 0; }
    button { min-height: 48px; }
  `,
})
export class AppVersion {
  protected readonly updates = inject(AppUpdates);
  protected readonly version = environment.buildVersion;
  protected readonly builtOn = environment.builtOn;
  protected readonly checking = signal(false);
  protected readonly result = signal('');

  protected async check(): Promise<void> {
    // Where there is no service worker (a dev server), a reload already fetches the newest files.
    if (!this.updates.canCheck) {
      this.result.set('This copy does not keep old versions: reload the page to get the latest.');
      return;
    }
    this.checking.set(true);
    this.result.set('Checking...');
    try {
      this.result.set((await this.updates.check()) ? '' : 'You have the latest version.');
    } catch (err: unknown) {
      console.warn('Could not look for a new version', err);
      this.result.set('Could not check. Are you online?');
    } finally {
      this.checking.set(false);
    }
  }
}
