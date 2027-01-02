import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AppUpdates } from './app-updates';

/**
 * Says a new version is out and offers it. It sits above the app, in the flow of
 * the page, so it pushes the app down rather than covering the editor or its
 * buttons, and it never takes focus. The status region is always in the page, so
 * a screen reader announces it when it fills.
 */
@Component({
  selector: 'wiki-update-bar',
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (updates.offered()) {
        <div class="bar" data-testid="update-bar">
          <span>A new version is ready. Updating loses anything you have not saved.</span>
          <span class="buttons">
            <button mat-flat-button type="button" data-testid="update-now" (click)="updates.update()">Update</button>
            <button mat-button type="button" data-testid="update-later" (click)="updates.later()">Later</button>
          </span>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 16px;
      padding: max(4px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) 4px max(16px, env(safe-area-inset-left));
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .buttons { display: flex; gap: 8px; margin-left: auto; }
    .buttons button { min-height: 48px; }
  `,
})
export class UpdateBar {
  protected readonly updates = inject(AppUpdates);
}
