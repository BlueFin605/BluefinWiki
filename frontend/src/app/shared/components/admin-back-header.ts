import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * Shared back-navigation affordance for the Admin and Settings screens.
 *
 * A back chevron that always navigates to a fixed place (`backTo`, not
 * `history.back()`), paired with the screen's title.
 */
@Component({
  selector: 'wiki-admin-back-header',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      mat-icon-button
      type="button"
      [attr.aria-label]="backLabel()"
      (click)="router.navigateByUrl(backTo())"
    >
      <mat-icon>arrow_back</mat-icon>
    </button>
    <h1>{{ title() }}</h1>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    button {
      --mat-icon-button-state-layer-size: 48px;
    }
    h1 {
      margin: 0;
      font-size: 1.5rem;
    }
  `],
})
export class AdminBackHeader {
  protected readonly router = inject(Router);

  readonly title = input.required<string>();
  /** Where the chevron goes; the `/admin/...` screens go back to Admin. */
  readonly backTo = input('/pages');
  readonly backLabel = input('Back to pages');
}
