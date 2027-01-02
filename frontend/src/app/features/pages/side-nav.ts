import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../environments/environment';
import { Auth } from '../../core/auth/auth';

/**
 * The app's own items, under the page tree in the side panel: Admin (admins
 * only), Settings, then who is signed in, the version and Sign out. It is the
 * only place in the app with these links and with Sign out.
 */
@Component({
  selector: 'wiki-side-nav',
  imports: [RouterLink, RouterLinkActive, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="App">
      @if (isAdmin()) {
        <a
          class="item"
          routerLink="/admin"
          routerLinkActive="current"
          ariaCurrentWhenActive="page"
          data-testid="nav-admin"
          (click)="chosen.emit()"
        >
          <mat-icon aria-hidden="true">admin_panel_settings</mat-icon>
          Admin
        </a>
      }
      <a
        class="item"
        routerLink="/settings"
        routerLinkActive="current"
        ariaCurrentWhenActive="page"
        data-testid="nav-settings"
        (click)="chosen.emit()"
      >
        <mat-icon aria-hidden="true">settings</mat-icon>
        Settings
      </a>
      <div class="account">
        <div class="who">
          <span class="email" [title]="email()">{{ email() }}</span>
          @if (version) {
            <span class="version" data-testid="app-version">Version {{ version }}</span>
          }
        </div>
        <button mat-button type="button" data-testid="sign-out" (click)="signOut()">Sign out</button>
      </div>
    </nav>
  `,
  styles: `
    :host { display: block; flex: none; border-top: 1px solid var(--mat-sys-outline-variant); }
    .item {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 48px;
      padding: 0 16px;
      color: var(--mat-sys-on-surface);
      font: var(--mat-sys-label-large);
      text-decoration: none;
    }
    .item:hover { background: var(--mat-sys-surface-container); }
    .item:focus-visible { outline: 2px solid var(--mat-sys-primary); outline-offset: -2px; }
    .item.current { background: var(--mat-sys-secondary-container); color: var(--mat-sys-on-secondary-container); }
    .account {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 8px 8px 16px;
      border-top: 1px solid var(--mat-sys-outline-variant);
    }
    .who { display: flex; flex-direction: column; flex: 1; min-width: 0; font: var(--mat-sys-body-small); }
    .email, .version { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .version { color: var(--mat-sys-on-surface-variant); }
    button { flex: none; min-height: 48px; }
  `,
})
export class SideNav {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** An item was chosen: below 1024px the panel holding this closes. */
  readonly chosen = output<void>();

  protected readonly version = environment.buildVersion;
  protected readonly email = computed(() => this.auth.user()?.email ?? '');
  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'Admin');

  protected signOut(): void {
    this.chosen.emit();
    this.auth.signOut();
    // Straight to sign-in: going to "/" lands back on the pages route that is
    // already open, whose guard does not run again.
    void this.router.navigate(['/redirecting']);
  }
}
