import { test, expect } from '@playwright/test';
import { login, navigateToProjects, openProjectByPrefix, dismissToasts } from '../fixtures/helpers';

test.describe('Projects Page', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
    await navigateToProjects(page);
  });

  test('should display projects grid', async ({ page }) => {
    await expect(page.getByTestId('projects-page')).toBeVisible();
    await expect(page.getByTestId('projects-grid')).toBeVisible();
    // Should show the 3 seed projects
    await expect(page.getByTestId('project-card-MAR')).toBeVisible();
    await expect(page.getByTestId('project-card-API')).toBeVisible();
    await expect(page.getByTestId('project-card-MKT')).toBeVisible();
  });

  test('should display new project button', async ({ page }) => {
    await expect(page.getByTestId('new-project-button')).toBeVisible();
  });

  test('should display create project card placeholder', async ({ page }) => {
    await expect(page.getByTestId('create-project-card')).toBeVisible();
  });

  test('should open create project modal', async ({ page }) => {
    await page.getByTestId('new-project-button').click();
    await expect(page.getByTestId('create-project-modal')).toBeVisible();
    await expect(page.getByTestId('project-name-input')).toBeVisible();
    await expect(page.getByTestId('project-prefix-input')).toBeVisible();
    await expect(page.getByTestId('project-description-input')).toBeVisible();
  });

  test('should create new project', async ({ page }) => {
    // Use a 5-char prefix (max length allowed)
    const uniquePrefix = `T${Date.now().toString().slice(-4)}`;
    
    await page.getByTestId('new-project-button').click();
    await expect(page.getByTestId('create-project-modal')).toBeVisible();
    
    await page.getByTestId('project-name-input').fill('E2E Test Project');
    await page.getByTestId('project-prefix-input').fill(uniquePrefix);
    await page.getByTestId('project-description-input').fill('Project created by E2E test');
    await page.getByTestId('create-project-submit').click();
    
    // Wait for modal to close
    await expect(page.getByTestId('create-project-modal')).not.toBeVisible({ timeout: 5000 });
    // Wait for success toast and page refresh
    await page.waitForLoadState('domcontentloaded');
    // Verify project appears in grid (prefix is uppercased by frontend)
    await expect(page.getByTestId(`project-card-${uniquePrefix.toUpperCase()}`)).toBeVisible({ timeout: 8000 });
  });

  test('should navigate to project detail', async ({ page }) => {
    await page.getByTestId('project-card-MAR').click();
    await expect(page.getByTestId('project-detail-page')).toBeVisible();
    await expect(page.getByTestId('project-name')).toContainText('Mobile App Redesign');
  });
});

test.describe('Project Detail - Kanban Board', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
    await navigateToProjects(page);
    await openProjectByPrefix(page, 'MAR');
  });

  test('should display kanban board with 4 columns', async ({ page }) => {
    await expect(page.getByTestId('kanban-board')).toBeVisible();
    await expect(page.getByTestId('column-todo')).toBeVisible();
    await expect(page.getByTestId('column-in_progress')).toBeVisible();
    await expect(page.getByTestId('column-in_review')).toBeVisible();
    await expect(page.getByTestId('column-done')).toBeVisible();
  });

  test('should display task cards on board', async ({ page }) => {
    // Should have task cards
    const taskCards = page.locator('[data-testid^="task-card-"]');
    await expect(taskCards.first()).toBeVisible({ timeout: 5000 });
  });

  test('should show create task button', async ({ page }) => {
    await expect(page.getByTestId('create-task-button')).toBeVisible();
  });

  test('should show sprints button', async ({ page }) => {
    await expect(page.getByTestId('sprints-button')).toBeVisible();
  });

  test('should show view toggle', async ({ page }) => {
    await expect(page.getByTestId('view-toggle')).toBeVisible();
    await expect(page.getByTestId('board-view-btn')).toBeVisible();
    await expect(page.getByTestId('list-view-btn')).toBeVisible();
  });
});

test.describe('Project Detail - List View', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
    await navigateToProjects(page);
    await openProjectByPrefix(page, 'MAR');
  });

  test('should switch to list view', async ({ page }) => {
    await page.getByTestId('list-view-btn').click();
    await expect(page.getByTestId('list-view')).toBeVisible();
  });

  test('should display task list with columns', async ({ page }) => {
    await page.getByTestId('list-view-btn').click();
    await expect(page.getByTestId('list-view')).toBeVisible();
    // List view should have task rows
    const taskRows = page.locator('[data-testid^="list-row-"]');
    await expect(taskRows.first()).toBeVisible({ timeout: 5000 });
  });

  test('should switch back to board view', async ({ page }) => {
    await page.getByTestId('list-view-btn').click();
    await expect(page.getByTestId('list-view')).toBeVisible();
    
    await page.getByTestId('board-view-btn').click();
    await expect(page.getByTestId('kanban-board')).toBeVisible();
  });
});

test.describe('Sprint Filter', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
    await login(page);
    await navigateToProjects(page);
    await openProjectByPrefix(page, 'MAR');
  });

  test('should show sprint filter trigger', async ({ page }) => {
    await expect(page.getByTestId('sprint-filter-trigger')).toBeVisible();
  });

  test('should open sprint filter dropdown', async ({ page }) => {
    await page.getByTestId('sprint-filter-trigger').click();
    await expect(page.getByTestId('sprint-filter-dropdown')).toBeVisible();
    await expect(page.getByTestId('filter-option-all')).toBeVisible();
    await expect(page.getByTestId('filter-option-backlog')).toBeVisible();
  });
});
