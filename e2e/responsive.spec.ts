import { expect, test, type Page } from '@playwright/test';
import { seedRoleSession } from './helpers/auth';

const VIEWPORT_WIDTHS = [320, 375, 390, 414, 768, 1024, 1440] as const;
const TOP_LEVEL_ROUTES = [
  '/dashboard',
  '/schedule',
  '/patients',
  '/staff',
  '/treatments',
  '/inventory',
  '/lab',
  '/lab/laboratories',
  '/access',
  '/access/audit-logs',
  '/settings',
] as const;
const CARD_AND_FORM_ROUTES = [
  '/patients',
  '/staff',
  '/treatments',
  '/lab',
  '/lab/laboratories',
  '/access',
  '/settings',
] as const;

async function expectMainContentFits(page: Page, route: string) {
  await page.goto(route);
  await expect(page.locator('main h1').first()).toBeVisible();

  const overflow = await page.locator('main').evaluate(
    (main) => main.scrollWidth - main.clientWidth,
  );
  expect(overflow, `${route} has horizontal main overflow`).toBeLessThanOrEqual(1);
}

async function expectVisibleControlsFit(page: Page, route: string) {
  await page.goto(route);
  await expect(page.locator('main h1').first()).toBeVisible();

  const controlsOutsideViewport = await page.locator('main').evaluate((main) => {
    const controls = main.querySelectorAll<HTMLElement>(
      'button, a, input, select, textarea',
    );

    return Array.from(controls)
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          style.display !== 'none'
          && style.visibility !== 'hidden'
          && rect.width > 0
          && rect.height > 0
        );
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          name: (
            element.getAttribute('aria-label')
            || element.textContent
            || element.getAttribute('placeholder')
            || element.tagName
          ).trim(),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
        };
      })
      .filter(({ left, right }) => left < -1 || right > window.innerWidth + 1);
  });

  expect(controlsOutsideViewport, `${route} has clipped controls`).toEqual([]);
}

test.describe('Responsive application shell and core workflows', () => {
  for (const width of VIEWPORT_WIDTHS) {
    test(`${width}px keeps core workflows inside the viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await seedRoleSession(page, 'admin');

      for (const route of TOP_LEVEL_ROUTES) {
        await expectMainContentFits(page, route);
      }
      for (const route of CARD_AND_FORM_ROUTES) {
        await expectVisibleControlsFit(page, route);
      }

      await page.goto('/schedule');
      await page.getByRole('button', { name: 'New Appointment' }).click();
      const dialog = page.locator('[data-slot="dialog-content"]');
      await expect(dialog).toBeVisible();
      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).not.toBeNull();
      expect(dialogBox!.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(width);
      expect(dialogBox!.height).toBeLessThanOrEqual(900);

      await page.goto('/access/audit-logs');

      if (width < 1024) {
        await expect(page.locator('[aria-current="page"]')).toHaveCount(0);
        await expect(
          page.getByRole('button', { name: 'Abrir menu de navegacion' }),
        ).toBeVisible();
        await page
          .getByRole('button', { name: 'Abrir menu de navegacion' })
          .click();
        await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
      } else {
        await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
        await expect(page.locator('aside')).toBeVisible();
        await expect(
          page.getByRole('button', { name: 'Abrir menu de navegacion' }),
        ).toBeHidden();
      }
    });
  }
});
