import { Page, expect } from '@playwright/test';

export async function waitForAppReady(page: Page) {
  await page.waitForLoadState('domcontentloaded');
}

export async function dismissToasts(page: Page) {
  await page.addLocatorHandler(
    page.locator('[data-sonner-toast], .Toastify__toast, [role="status"].toast, .MuiSnackbar-root'),
    async () => {
      const close = page.locator('[data-sonner-toast] [data-close], [data-sonner-toast] button[aria-label="Close"], .Toastify__close-button, .MuiSnackbar-root button');
      await close.first().click({ timeout: 2000 }).catch(() => {});
    },
    { times: 10, noWaitAfter: true }
  );
}

export async function login(page: Page, email: string = 'sarah@taskflow.io', password: string = 'password123') {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('password-input').fill(password);
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible({ timeout: 15000 });
}

export async function logout(page: Page) {
  await page.getByTestId('logout-button').click();
  await expect(page.getByTestId('login-page')).toBeVisible({ timeout: 10000 });
}

export async function navigateToDashboard(page: Page) {
  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
}

export async function navigateToProjects(page: Page) {
  await page.getByTestId('nav-projects').click();
  await expect(page.getByTestId('projects-page')).toBeVisible();
}

export async function openProjectByPrefix(page: Page, prefix: string) {
  await page.getByTestId(`project-card-${prefix}`).click();
  await expect(page.getByTestId('project-detail-page')).toBeVisible();
}

export async function checkForErrors(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const errorElements = Array.from(
      document.querySelectorAll('.error, [class*="error"], [id*="error"]')
    );
    return errorElements.map(el => el.textContent || '').filter(Boolean);
  });
}
