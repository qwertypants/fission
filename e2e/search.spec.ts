import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('search navigates chords, scales and transposed presets without autoplay', async ({ page }) => {
  await page.goto('/?key=C&scale=major');
  const open = page.getByRole('button', { name: 'Search music', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Search music' });
  const input = dialog.getByRole('searchbox');
  await open.click();
  await expect(input).toBeFocused();
  await expect(dialog).toContainText('Try Cmaj7');
  await input.fill('C major seventh');
  await input.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(open).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Sevenths' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('region', { name: 'Chord anatomy' })).toContainText('Cmaj7');
  await open.click();
  await input.fill('F♯ minor');
  await dialog.getByRole('region', { name: 'Scales', exact: true }).getByRole('button', { name: /F♯ natural minor/ }).click();
  await expect(page.getByLabel('Key and scale')).toHaveValue('F#:minor');
  await expect(page.getByRole('tab', { name: 'Scale', exact: true })).toHaveAttribute('aria-selected', 'true');
  await open.click();
  await input.fill('bittersweet Db');
  await input.press('Enter');
  await expect(page.getByLabel('Key and scale')).toHaveValue('Db:major');
  await expect(page.getByRole('heading', { name: 'Bittersweet', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/progression=bittersweet/);
  await expect(page.getByRole('button', { name: 'Play progression', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Play progression', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stop progression' })).toBeVisible();
  await open.click();
  await input.fill('bittersweet Db');
  await input.press('Enter');
  await expect(page.getByRole('button', { name: 'Play progression', exact: true })).toBeVisible();
});

test('search supports shortcuts, focus containment, empty states and both themes', async ({ page }) => {
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Search music', exact: true });
  const dialog = page.getByRole('dialog');
  for (const modifier of ['Control', 'Meta']) {
    await open.focus();
    await page.keyboard.press(`${modifier}+k`);
    await expect(dialog.getByRole('searchbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(open).toBeFocused();
  }
  for (const theme of ['dark', 'light']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.getByRole('button', { name: `Switch to ${theme} theme` }).click();
    await open.click();
    await dialog.getByRole('searchbox').fill('xyz');
    await expect(dialog).toContainText('No matches');
    await dialog.getByRole('searchbox').fill('C');
    await expect(dialog).toContainText('Refine your search');
    await dialog.getByRole('searchbox').press('ArrowUp');
    await expect(dialog.locator('.search-result').last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close search' })).toBeFocused();
    expect((await new AxeBuilder({ page }).include('.search-dialog').analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const bounds = await dialog.boundingBox();
    expect(bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.screenshot({ path: `test-results/search-${theme}-${test.info().project.name}.png` });
    await dialog.getByRole('button', { name: 'Close search' }).click();
  }
});

test('search works after an offline reload', async ({ context, page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Search music', exact: true }).click();
  await page.getByRole('searchbox').fill('coming home Bb');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByRole('heading', { name: 'Coming Home', exact: true })).toBeVisible();
  await expect(page.getByLabel('Key and scale')).toHaveValue('Bb:major');
});
