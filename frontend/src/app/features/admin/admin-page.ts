import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AdminBackHeader } from '../../shared/components/admin-back-header';

interface AdminTile {
  title: string;
  description: string;
  icon: string;
  link: string;
}

const TILES: AdminTile[] = [
  {
    title: 'Page Types',
    description: 'Define structured page schemas with properties and hierarchy rules.',
    icon: 'category',
    link: '/admin/page-types',
  },
  {
    title: 'User Management',
    description: 'Manage members, roles, and account status.',
    icon: 'group',
    link: '/admin/users',
  },
  {
    title: 'Invitations',
    description: 'Create and manage invitation codes for new members.',
    icon: 'mail',
    link: '/admin/invitations',
  },
  {
    title: 'Rebuild Page Index',
    description: 'Recover from a stale or corrupt page index by rescanning S3.',
    icon: 'refresh',
    link: '/admin/rebuild-page-index',
  },
];

/** Managing things that belong to everyone. Admins only (see `adminGuard`). */
@Component({
  selector: 'wiki-admin-page',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatIconModule, AdminBackHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <header class="page-header">
        <wiki-admin-back-header title="Admin" />
      </header>
      <div class="grid">
        @for (tile of tiles; track tile.link) {
          <a [routerLink]="tile.link" class="tile" [attr.aria-label]="tile.title">
            <mat-card>
              <div class="tile-body">
                <mat-icon>{{ tile.icon }}</mat-icon>
                <div class="tile-text">
                  <h2>{{ tile.title }}</h2>
                  <p>{{ tile.description }}</p>
                </div>
              </div>
            </mat-card>
          </a>
        }
      </div>
    </main>
  `,
  styles: [
    `
      :host { display: block; }
      .page { padding: 1.5rem; max-width: 900px; margin: 0 auto; }
      .page-header { display: flex; align-items: center; margin-bottom: 1rem; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }
      .tile { text-decoration: none; color: inherit; display: block; }
      .tile mat-card { padding: 1rem; transition: background 0.15s; }
      .tile:hover mat-card { background: var(--mat-sys-surface-container); }
      .tile-body { display: flex; align-items: center; gap: 1rem; }
      .tile-text h2 { margin: 0; font-size: 1.1rem; }
      .tile-text p { margin: 0.25rem 0 0; color: var(--mat-sys-on-surface-variant); font-size: 0.875rem; }
      mat-icon { flex: none; font-size: 2rem; width: 2rem; height: 2rem; color: var(--mat-sys-primary); }
    `,
  ],
})
export class AdminPage {
  protected readonly tiles = TILES;
}
