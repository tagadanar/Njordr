import { test, expect } from '@playwright/test';

test.describe('Budget 101 - Screenshot Tests for Parameter Reactivity', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:8000');
    
    // Wait for Alpine.js to initialize
    await page.waitForTimeout(2000);
    
    // Dismiss validation overlay if present
    try {
      const overlay = page.locator('.validation-overlay');
      if (await overlay.isVisible()) {
        await overlay.click();
        await page.waitForTimeout(300);
      }
    } catch (error) {
      console.log('No validation overlay to dismiss or already dismissed');
    }
  });

  test('Complete Parameter Reactivity Screenshots', async ({ page }) => {
    console.log('Taking comprehensive screenshots of parameter changes...');
    
    // 1. Initial state
    await page.screenshot({ 
      path: 'tests/screenshots/final-01-initial-state.png', 
      fullPage: true 
    });
    
    // 2. Test Revenue Parameters
    await page.locator('button:has-text("Revenus")').click({ force: true });
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-02-revenus-tab.png', 
      fullPage: true 
    });
    
    // Change tuition fee
    await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('5000');
    await page.waitForTimeout(400);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-03-tuition-changed.png', 
      fullPage: true 
    });
    
    // 3. Check Dashboard impact
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-04-dashboard-updated.png', 
      fullPage: true 
    });
    
    // 4. Test Cashflow Chart
    await page.locator('button:has-text("Trésorerie")').click();
    await page.waitForTimeout(1500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-05-cashflow-chart.png', 
      fullPage: true 
    });
    
    // Test zoom levels
    await page.locator('button:has-text("Année")').click();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-06-cashflow-yearly.png', 
      fullPage: true 
    });
    
    // 5. Test Student Chart
    await page.locator('button:has-text("Effectifs")').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-07-students-chart.png', 
      fullPage: true 
    });
    
    // 6. Test P&L Table
    await page.locator('button:has-text("Compte de Résultat")').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-08-pnl-table.png', 
      fullPage: true 
    });
    
    // 7. Test Different Parameter Categories
    // Charges tab
    await page.locator('button:has-text("Charges")').click();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-09-charges-tab.png', 
      fullPage: true 
    });
    
    // Change teacher salary
    await page.locator('input[x-model="params.teacherSalary"][type="range"]').fill('3500');
    await page.waitForTimeout(400);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-10-teacher-salary-changed.png', 
      fullPage: true 
    });
    
    // 8. Test Scenario Presets
    // Find the scenario item containing "Optimiste" and click its load button
    await page.locator('.scenario-item:has-text("Optimiste") .btn-load').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-11-optimistic-preset.png', 
      fullPage: true 
    });
    
    // Check dashboard with optimistic scenario
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-12-optimistic-dashboard.png', 
      fullPage: true 
    });
    
    // Check cashflow with optimistic scenario
    await page.locator('button:has-text("Trésorerie")').click();
    await page.waitForTimeout(1500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-13-optimistic-cashflow.png', 
      fullPage: true 
    });
    
    // 9. Test Sensitivity Analysis View
    await page.locator('button:has-text("Analyse Sensibilité")').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-14-sensitivity-view.png', 
      fullPage: true 
    });
    
    // 10. Test Ratios View
    await page.locator('button:has-text("Ratios Financiers")').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/final-15-ratios-view.png', 
      fullPage: true 
    });
    
    console.log('✅ All screenshots captured successfully!');
  });

  test('Mobile Responsive Screenshots', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.screenshot({ 
      path: 'tests/screenshots/mobile-01-dashboard.png', 
      fullPage: true 
    });
    
    // Test parameter changes on mobile
    await page.locator('button:has-text("Revenus")').click();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/mobile-02-params.png', 
      fullPage: true 
    });
    
    console.log('✅ Mobile screenshots captured!');
  });

});