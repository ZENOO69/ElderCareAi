import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SHOT_DIR = path.resolve(import.meta.dirname, '../output/screenshots');

function ensureShotDir() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
}

test.describe('CareSetu Accessible Extension — Responsive, WCAG 2.2 AA & Cross-Role Verification', () => {
  test.beforeAll(() => {
    ensureShotDir();
  });

  test('verifies default-OFF safety, 6 responsive widths, axe WCAG AA, and end-to-end flows', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Core CareSetu Unchanged/i })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '01-default-off-safe.png'), fullPage: false });

    await page.getByRole('button', { name: /Activate Accessible Care Tools/i }).first().click();
    await expect(page.getByRole('heading', { name: /Dadaji Arvind Sharma/i })).toBeVisible();

    const widths = [320, 360, 390, 768, 1024, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 840 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      );
      expect(overflow, `Horizontal overflow detected at width ${width}px`).toBe(false);
    }

    await page.setViewportSize({ width: 1280, height: 860 });
    const helpBtnBox = await page.getByRole('button', { name: /Ask Family for Everyday Help/i }).boundingBox();
    expect(helpBtnBox?.height ?? 0).toBeGreaterThanOrEqual(48);
    const sosBtnBox = await page.getByRole('button', { name: /URGENT SOS EMERGENCY/i }).boundingBox();
    expect(sosBtnBox?.height ?? 0).toBeGreaterThanOrEqual(56);

    await page.screenshot({ path: path.join(SHOT_DIR, '02-my-day-elder.png'), fullPage: true });

    const tabs: Array<[RegExp, string]> = [
      [/My Day/i, 'my_day'],
      [/Family Today/i, 'family_today'],
      [/Communication/i, 'comms_board'],
      [/Accessibility & Practice/i, 'accessibility'],
      [/Response Details/i, 'response_details'],
      [/Care Records & Devices/i, 'records_devices'],
    ];

    for (const [labelRegex, slug] of tabs) {
      await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: labelRegex }).click();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations, `Axe violations on ${slug}: ${JSON.stringify(results.violations)}`).toEqual([]);
    }

    await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: /Communication/i }).click();
    await page.getByRole('button', { name: 'Water' }).click();
    await expect(page.getByText(/1 short pulse/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '03-communication-board.png'), fullPage: true });

    await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: /Accessibility & Practice/i }).click();
    await page.screenshot({ path: path.join(SHOT_DIR, '04-accessibility-practice.png'), fullPage: false });

    await page.selectOption('#ext-actor-select', 'cg-a1');
    await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: /Family Today/i }).click();
    await page.getByRole('button', { name: /Offer Handover/i }).first().click();
    await expect(page.getByText(/Handover pending/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '05-family-today-handover.png'), fullPage: true });

    await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: /Response Details/i }).click();
    await page.getByRole('button', { name: /Start Practice Incident/i }).click();
    await page.getByRole('button', { name: /I Am Coming/i }).click();
    await page.getByRole('button', { name: /Simulate Missed Arrival/i }).click();
    await expect(page.getByText(/Follow-Up Reopened/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '06-response-details-timeline.png'), fullPage: true });

    await page.getByRole('navigation', { name: 'Extension Screens' }).getByRole('button', { name: /Care Records & Devices/i }).click();
    await page.getByRole('tab', { name: /AES-256 Backup & Test Area/i }).click();
    await page.getByRole('button', { name: /Run AES-256-GCM Export/i }).click();
    await expect(page.getByText(/Isolated Restore Verified: true/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '07-records-aes256-backup.png'), fullPage: true });

    await page.setViewportSize({ width: 640, height: 480 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    );
    expect(zoomOverflow, 'Horizontal overflow under 200% font zoom at 640px').toBe(false);

    await page.getByRole('button', { name: /Turn OFF & Return to Familiar Controls/i }).click();
    await expect(page.getByRole('heading', { name: /Core CareSetu Unchanged/i })).toBeVisible();
  });
});
