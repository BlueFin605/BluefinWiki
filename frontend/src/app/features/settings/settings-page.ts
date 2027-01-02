import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Auth } from '../../core/auth/auth';
import { isApiError } from '../../core/api/api.types';
import { AdminBackHeader } from '../../shared/components/admin-back-header';
import { AppVersion } from './app-version';

/** The signed-in person's own account, and which version of the app they are running. */
@Component({
  selector: 'wiki-settings-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    AdminBackHeader,
    AppVersion,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <header class="page-header">
        <wiki-admin-back-header title="Settings" />
      </header>
      @if (user(); as u) {
        <mat-card class="card">
          <h2>Account</h2>
          <div class="name-row">
            <mat-form-field appearance="outline" class="name-field" subscriptSizing="dynamic">
              <mat-label>Display Name</mat-label>
              <input
                matInput
                type="text"
                [ngModel]="displayNameDraft()"
                (ngModelChange)="displayNameDraft.set($event)"
              />
            </mat-form-field>
            <button
              mat-flat-button
              type="button"
              [disabled]="!canSave() || saving()"
              (click)="onSave()"
            >
              Save
            </button>
          </div>
          <dl>
            <dt>Email</dt>
            <dd>{{ u.email }}</dd>
            <dt>Role</dt>
            <dd>{{ u.role }}</dd>
          </dl>
        </mat-card>
      } @else {
        <p class="state">Not signed in.</p>
      }
      <mat-card class="card">
        <h2>About</h2>
        <wiki-app-version />
      </mat-card>
    </main>
  `,
  styles: [
    `
      :host { display: block; }
      .page { padding: 1.5rem 1rem; max-width: 640px; margin: 0 auto; }
      .page-header { display: flex; align-items: center; margin-bottom: 1rem; }
      .card { padding: 1.5rem; margin-bottom: 1rem; }
      h2 { margin: 0 0 1rem; font: var(--mat-sys-title-medium); }
      .name-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
      .name-field { flex: 1 1 12rem; max-width: 320px; }
      .name-row button { min-height: 48px; }
      dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 1rem; margin: 1rem 0 0; }
      dt { color: var(--mat-sys-on-surface-variant); }
      dd { margin: 0; overflow-wrap: anywhere; }
      .state { padding: 1rem; color: var(--mat-sys-on-surface-variant); }
    `,
  ],
})
export class SettingsPage {
  private readonly auth = inject(Auth);
  private readonly snack = inject(MatSnackBar);

  readonly user = this.auth.user;

  protected readonly displayNameDraft = signal('');
  protected readonly saving = signal(false);

  protected readonly canSave = computed(() => {
    const draft = this.displayNameDraft().trim();
    const current = this.user()?.displayName ?? '';
    return draft.length > 0 && draft !== current;
  });

  /**
   * Re-seeds the draft whenever the canonical user changes (initial load,
   * sign-in, or Auth.refreshUser() after a successful save). It does NOT
   * react to local typing, since that only touches displayNameDraft.
   */
  private readonly seedDraft = effect(() => {
    const u = this.user();
    if (u) this.displayNameDraft.set(u.displayName);
  });

  onSave(): void {
    void this.save();
  }

  private async save(): Promise<void> {
    if (!this.canSave() || this.saving()) return;
    const name = this.displayNameDraft().trim();
    this.saving.set(true);
    try {
      await this.auth.updateProfile(name);
      this.snack.open('Display name saved.', 'Dismiss', { duration: 4000 });
    } catch (err) {
      this.snack.open(this.toMessage(err, 'Failed to save the display name.'), 'Dismiss', {
        duration: 4000,
      });
    } finally {
      this.saving.set(false);
    }
  }

  private toMessage(err: unknown, fallback: string): string {
    // The registered errorInterceptor turns every HttpErrorResponse into a plain ApiError
    // object (not an Error instance) before it reaches here, so that's the shape a real
    // 400/500 from PUT /api/auth/profile actually arrives in. `instanceof Error` still
    // covers rejections that never pass through the interceptor (e.g. a thrown JS error).
    if (isApiError(err)) return err.message;
    if (err instanceof Error) return err.message;
    return fallback;
  }
}
