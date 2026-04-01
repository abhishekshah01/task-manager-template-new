import { test, expect } from '@playwright/test';
import { login, logout, navigateToDashboard, navigateToProjects, dismissToasts } from '../fixtures/helpers';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
  });

  test('should display login page correctly', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-page')).toBeVisible();
    await expect(page.getByTestId('auth-form')).toBeVisible();
    await expect(page.getByTestId('auth-title')).toHaveText('TaskManager');
    await expect(page.getByTestId('email-input')).toBeVisible();
    await expect(page.getByTestId('password-input')).toBeVisible();
    await expect(page.getByTestId('submit-button')).toBeVisible();
    await expect(page.getByTestId('toggle-auth-mode')).toBeVisible();
  });

  test('should login with valid credentials', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('email-input').fill('sarah@taskflow.io');
    await page.getByTestId('password-input').fill('password123');
    await page.getByTestId('submit-button').click();
    await expect(page.getByTestId('dashboard-page')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('dashboard-welcome')).toContainText('Welcome back');
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('email-input').fill('sarah@taskflow.io');
    await page.getByTestId('password-input').fill('wrongpassword');
    await page.getByTestId('submit-button').click();
    // Should show error toast
    await expect(page.locator('[data-sonner-toast]')).toBeVisible({ timeout: 5000 });
    // Should still be on login page
    await expect(page.getByTestId('login-page')).toBeVisible();
  });

  test('should toggle between login and signup modes', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    // Initially in login mode, name input should not be visible
    await expect(page.getByTestId('name-input')).not.toBeVisible();
    
    // Toggle to signup
    await page.getByTestId('toggle-auth-mode').click();
    await expect(page.getByTestId('name-input')).toBeVisible();
    
    // Toggle back to login
    await page.getByTestId('toggle-auth-mode').click();
    await expect(page.getByTestId('name-input')).not.toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    await login(page);
    await expect(page.getByTestId('sidebar')).toBeVisible();
    await page.getByTestId('logout-button').click();
    await expect(page.getByTestId('login-page')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
  });

  test('should display dashboard with stats', async ({ page }) => {
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await expect(page.getByTestId('stats-grid')).toBeVisible();
    // Check stat cards exist
    await expect(page.getByTestId('stat-total-tasks')).toBeVisible();
    await expect(page.getByTestId('stat-to-do')).toBeVisible();
    await expect(page.getByTestId('stat-in-progress')).toBeVisible();
    await expect(page.getByTestId('stat-done')).toBeVisible();
  });

  test('should display recent tasks', async ({ page }) => {
    await expect(page.getByTestId('recent-tasks-list')).toBeVisible();
  });

  test('should display projects list', async ({ page }) => {
    await expect(page.getByTestId('projects-list')).toBeVisible();
  });

  test('should navigate to projects page via View all', async ({ page }) => {
    await page.getByTestId('view-all-projects').click();
    await expect(page.getByTestId('projects-page')).toBeVisible();
  });
});

test.describe('Sidebar Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
  });

  test('should display sidebar with brand', async ({ page }) => {
    await expect(page.getByTestId('sidebar')).toBeVisible();
    await expect(page.getByTestId('sidebar-brand')).toHaveText('TaskManager');
  });

  test('should navigate to dashboard', async ({ page }) => {
    await navigateToProjects(page);
    await navigateToDashboard(page);
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });

  test('should navigate to projects', async ({ page }) => {
    await navigateToProjects(page);
    await expect(page.getByTestId('projects-page')).toBeVisible();
  });

  test('should show projects in sidebar', async ({ page }) => {
    // Should have project shortcuts in sidebar
    await expect(page.getByTestId('sidebar-project-MAR')).toBeVisible();
  });
});
