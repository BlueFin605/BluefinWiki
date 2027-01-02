import { execSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer, request as proxyRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, type Page } from '@playwright/test';

/**
 * The dev server has no service worker, so this file builds the app with one
 * (`service-worker-test` in angular.json: local sign-in, no live addresses) and
 * serves it itself, passing `/api` on to the local backend.
 */
const FRONTEND = fileURLToPath(new URL('../../frontend', import.meta.url));
const DIST = join(FRONTEND, 'dist/service-worker-test/browser');
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

let server: Server;
let origin: string;
let original: string;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.setTimeout(240_000);
  execSync('npx ng build --configuration service-worker-test', { cwd: FRONTEND, stdio: 'pipe' });
  original = readFileSync(join(DIST, 'ngsw.json'), 'utf8');

  server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (path.startsWith('/api/')) {
      const onward = proxyRequest(
        { host: 'localhost', port: 3000, method: req.method, path: (req.url ?? '').slice(4), headers: req.headers },
        (reply) => {
          res.writeHead(reply.statusCode ?? 502, reply.headers);
          reply.pipe(res);
        },
      );
      onward.on('error', () => res.writeHead(502).end());
      req.pipe(onward);
      return;
    }
    const name = extname(path) ? path : '/index.html';
    readFile(join(DIST, name)).then(
      (body) => {
        res.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
        res.end(body);
      },
      () => res.writeHead(404).end(),
    );
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://localhost:${(server.address() as AddressInfo).port}`;
});

test.afterAll(() => {
  server?.closeAllConnections();
  server?.close();
});

test.afterEach(() => writeFileSync(join(DIST, 'ngsw.json'), original));

function deployNewVersion(): void {
  const manifest = JSON.parse(original) as { timestamp: number };
  writeFileSync(join(DIST, 'ngsw.json'), JSON.stringify({ ...manifest, timestamp: Date.now() }));
}

/** Opens the app and waits until the service worker is in charge of it. */
async function openInstalled(page: Page): Promise<void> {
  await page.goto(`${origin}/settings`);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
}

test('offers a new version, and moves to it only when asked', async ({ page }) => {
  await openInstalled(page);
  await page.getByTestId('check-for-updates').click();
  await expect(page.getByTestId('update-check')).toHaveText('You have the latest version.');

  deployNewVersion();
  await page.getByTestId('check-for-updates').click();
  await expect(page.getByTestId('update-bar')).toContainText('Updating loses anything you have not saved.');

  await page.getByTestId('update-later').click();
  await expect(page.getByTestId('update-bar')).toHaveCount(0);

  const reloaded = page.waitForEvent('load');
  await page.getByTestId('update-from-settings').click();
  await reloaded;
  await page.getByTestId('check-for-updates').click();
  await expect(page.getByTestId('update-check')).toHaveText('You have the latest version.');
  await expect(page.getByTestId('update-bar')).toHaveCount(0);
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`at ${viewport.width}px the message leaves the editor and its buttons clear`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openInstalled(page);
    await page.getByRole('button', { name: 'Back to pages' }).click();
    await page.getByRole('button', { name: 'New page' }).click();
    await page.getByLabel('Title').fill(`E2E update ${Date.now()}`);
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page).toHaveURL(/\/edit$/);
    const guid = new URL(page.url()).pathname.split('/')[2];
    const editor = page.locator('.cm-content');
    await editor.click();
    await page.keyboard.type('half-written words');

    deployNewVersion();
    // Returning to the app is one of the moments it looks.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const bar = page.getByTestId('update-bar');
    await expect(bar).toBeVisible();
    await expect(editor).toBeFocused();
    await expect(editor).toContainText('half-written words');

    const barBox = (await bar.boundingBox())!;
    const barBottom = barBox.y + barBox.height;
    expect((await page.locator('mat-toolbar.topbar').boundingBox())!.y).toBeGreaterThanOrEqual(barBottom - 1);
    const save = page.getByRole('button', { name: 'Save', exact: true });
    expect((await save.boundingBox())!.y).toBeGreaterThanOrEqual(barBottom);
    const formatting = (await page.locator('wiki-markdown-toolbar').boundingBox())!;
    expect(formatting.y).toBeGreaterThanOrEqual(barBottom);
    expect(formatting.y + formatting.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);

    await page.request.delete(`http://localhost:3000/pages/${guid}`);
  });
}
