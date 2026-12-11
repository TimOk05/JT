import { test, expect } from '@playwright/test';
import axe from 'axe-core';

for (const width of [320, 390, 768, 1440]) {
  test(`loads cleanly at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('requestfailed', request => errors.push(request.url()));
    page.on('response', response => {
      if (!response.ok()) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.goto('./');
    const assets = await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(image => image.src).map(image => image.decode()));
      return {
        titleFont: document.fonts.check('800 32px "Barlow Condensed"'),
        bodyFont: document.fonts.check('400 16px "Space Grotesk"'),
        overflow: document.documentElement.scrollWidth > innerWidth
      };
    });
    expect(assets).toEqual({ titleFont: true, bodyFont: true, overflow: false });
    expect(errors).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('JT THEBARBER.');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow');
  });
}

test('the mobile menu supports keyboard dismissal and scrolls to the chosen section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole('navigation').getByRole('link', { name: 'Find JT' }).click();
  await expect(page).toHaveURL(/#studio$/);
  await expect(page.getByRole('navigation')).toBeHidden();
  const top = await page.locator('#studio').evaluate(section => section.getBoundingClientRect().top);
  const headerBottom = await page.locator('.masthead').evaluate(header => header.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(headerBottom);
});

test('enlarged work can be browsed with controls and keys', async ({ page }) => {
  await page.goto('./');
  const firstWork = page.locator('[data-work]').first();
  await firstWork.focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Portfolio photo' });
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('heading')).toHaveText('Line-up with braids');
  await page.keyboard.press('ArrowLeft');
  await expect(viewer.getByRole('heading')).toHaveText('Taper with locs');
  await viewer.getByRole('button', { name: 'Previous' }).click();
  await expect(viewer.getByRole('heading')).toHaveText('Taper with texture');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(firstWork).toBeFocused();
});

test('the enquiry validates, preselects a service, copies locally and stays editable', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const externalRequests = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:')) externalRequests.push(request.url());
  });
  await page.goto('./');
  await page.getByRole('link', { name: 'Enquire about a taper or fade' }).click();
  await expect(page.getByLabel('What are you after?')).toHaveValue('Taper or fade');
  const idea = page.getByLabel('What do you have in mind?');
  const submit = page.getByRole('button', { name: 'Preview my enquiry' });
  const preview = page.getByRole('dialog', { name: 'Your enquiry draft' });
  await submit.click();
  await expect(idea).toBeFocused();
  await expect(preview).toBeHidden();
  await idea.fill('   ');
  await submit.click();
  await expect(preview).toBeHidden();
  expect(await idea.evaluate(input => input.validity.customError)).toBe(true);
  await idea.fill('A low taper, keeping the length on top.');
  await page.getByLabel('Preferred day').fill('Saturday afternoon');
  await submit.click();
  await expect(preview.getByText('Nothing has been sent.', { exact: false })).toBeVisible();
  const value = await preview.getByRole('textbox').inputValue();
  expect(value).toContain('Saturday afternoon');
  expect(value).toContain('A low taper, keeping the length on top.');
  await preview.getByRole('button', { name: 'Copy enquiry' }).click();
  await expect(preview.getByRole('status')).toHaveText('Copied. Nothing has been sent.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r\n/g, "\n")).toBe(value);
  await preview.getByRole('button', { name: 'Edit draft' }).click();
  await expect(idea).toHaveValue('A low taper, keeping the length on top.');
  await expect(page.getByRole('link', { name: 'JT’s booking links' })).toHaveAttribute('href', 'https://linktr.ee/jt_hqlondon');
  expect(externalRequests).toEqual([]);
});

test('diagonal reveal plays on demand and restores the static artwork', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const strips = page.locator('.photo-strip');
  await expect(strips).toHaveCount(12);
  await expect(strips).toHaveCount(0);
  const replay = page.getByRole('button', { name: 'Replay photo reveal' });
  await replay.click();
  await expect(strips).toHaveCount(12);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeHidden();
  await expect(strips).toHaveCount(0);
  await expect(page.locator('.art-portrait img')).toBeVisible();
});

test('axe checks the main layout and mobile navigation', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.addScriptTag({ content: axe.source });
    const audit = () => page.evaluate(async () => {
      const result = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
      return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
    });
    expect(await audit()).toEqual([]);
    if (width === 390) {
      await page.getByRole('button', { name: 'Menu' }).click();
      expect(await audit()).toEqual([]);
    }
  }
});
