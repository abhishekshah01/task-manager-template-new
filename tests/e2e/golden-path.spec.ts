import { test, expect } from '@playwright/test';
import { dismissToasts } from '../fixtures/helpers';

/**
 * Golden Path Test - End-to-end user journey
 * Tests the complete flow from login to task management
 */
test.describe('Golden Path - Complete User Journey', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
  });

  test('complete user journey: login → dashboard → project → create task → manage task', async ({ page }) => {
    // Step 1: Login
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-page')).toBeVisible();
    
    await page.getByTestId('email-input').fill('sarah@taskflow.io');
    await page.getByTestId('password-input').fill('password123');
    await page.getByTestId('submit-button').click();
    
    // Step 2: Verify Dashboard loads with stats
    await expect(page.getByTestId('dashboard-page')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('dashboard-welcome')).toContainText('Welcome back');
    await expect(page.getByTestId('stats-grid')).toBeVisible();
    await expect(page.getByTestId('stat-total-tasks')).toBeVisible();
    
    // Step 3: Navigate to Projects
    await page.getByTestId('nav-projects').click();
    await expect(page.getByTestId('projects-page')).toBeVisible();
    await expect(page.getByTestId('project-card-MAR')).toBeVisible();
    
    // Step 4: Open a project
    await page.getByTestId('project-card-MAR').click();
    await expect(page.getByTestId('project-detail-page')).toBeVisible();
    await expect(page.getByTestId('project-name')).toContainText('Mobile App Redesign');
    await expect(page.getByTestId('kanban-board')).toBeVisible();
    
    // Step 5: Verify all Kanban columns exist
    await expect(page.getByTestId('column-todo')).toBeVisible();
    await expect(page.getByTestId('column-in_progress')).toBeVisible();
    await expect(page.getByTestId('column-in_review')).toBeVisible();
    await expect(page.getByTestId('column-done')).toBeVisible();
    
    // Step 6: Create a new task
    const taskTitle = `Golden Path Task ${Date.now()}`;
    await page.getByTestId('create-task-button').click();
    await expect(page.getByTestId('create-task-modal')).toBeVisible();
    
    await page.getByTestId('new-task-title').fill(taskTitle);
    await page.getByTestId('new-task-description').fill('Task created during golden path test');
    await page.getByTestId('new-task-priority').selectOption('high');
    await page.getByTestId('create-task-submit').click();
    
    await expect(page.getByTestId('create-task-modal')).not.toBeVisible({ timeout: 5000 });
    await expect(page.getByText(taskTitle).first()).toBeVisible({ timeout: 5000 });
    
    // Step 7: Open the task we just created
    await page.getByText(taskTitle).first().click();
    await expect(page.getByTestId('task-detail-modal')).toBeVisible();
    await expect(page.getByTestId('task-detail-title')).toHaveText(taskTitle);
    
    // Step 8: Add a comment
    const commentText = `Golden path comment ${Date.now()}`;
    await page.getByTestId('comment-input').fill(commentText);
    await page.getByTestId('comment-input').press('Enter');
    await expect(page.getByText(commentText)).toBeVisible({ timeout: 5000 });
    
    // Step 9: Edit the task
    await page.getByTestId('edit-task-button').click();
    await expect(page.getByTestId('edit-task-title')).toBeVisible();
    
    const updatedTitle = `${taskTitle} - Updated`;
    await page.getByTestId('edit-task-title').clear();
    await page.getByTestId('edit-task-title').fill(updatedTitle);
    await page.getByTestId('edit-task-status').selectOption('in_progress');
    await page.getByTestId('save-task-button').click();
    
    // Modal closes after save
    await expect(page.getByTestId('task-detail-modal')).not.toBeVisible({ timeout: 5000 });
    
    // Step 10: Switch to List View
    await page.getByTestId('list-view-btn').click();
    await expect(page.getByTestId('list-view')).toBeVisible();
    
    // Step 11: Switch back to Board View
    await page.getByTestId('board-view-btn').click();
    await expect(page.getByTestId('kanban-board')).toBeVisible();
    
    // Step 12: Open Sprint Modal
    await page.getByTestId('sprints-button').click();
    await expect(page.getByTestId('sprint-modal')).toBeVisible();
    // Close modal by clicking the X button in top-right corner
    await page.locator('[data-testid="sprint-modal"] button:has-text("×")').click();
    await expect(page.getByTestId('sprint-modal')).not.toBeVisible({ timeout: 5000 });
    
    // Step 13: Test Sprint Filter
    await page.getByTestId('sprint-filter-trigger').click();
    await expect(page.getByTestId('sprint-filter-dropdown')).toBeVisible();
    await page.getByTestId('filter-option-all').click();
    await expect(page.getByTestId('sprint-filter-dropdown')).not.toBeVisible();
    
    // Step 14: Navigate back to Dashboard via sidebar
    await page.getByTestId('nav-dashboard').click();
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    
    // Step 15: Logout
    await page.getByTestId('logout-button').click();
    await expect(page.getByTestId('login-page')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Signup Flow', () => {
  test.beforeEach(async ({ page }) => {
    await dismissToasts(page);
  });

  test('should signup new user and access dashboard', async ({ page }) => {
    const uniqueEmail = `testuser_${Date.now()}@example.com`;
    
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    
    // Switch to signup mode
    await page.getByTestId('toggle-auth-mode').click();
    await expect(page.getByTestId('name-input')).toBeVisible();
    
    // Fill signup form
    await page.getByTestId('name-input').fill('Test User');
    await page.getByTestId('email-input').fill(uniqueEmail);
    await page.getByTestId('password-input').fill('testpass123');
    await page.getByTestId('submit-button').click();
    
    // Should redirect to dashboard
    await expect(page.getByTestId('dashboard-page')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('dashboard-welcome')).toContainText('Welcome back');
  });
});
