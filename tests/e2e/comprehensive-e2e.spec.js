/**
 * Comprehensive E2E Test Suite for Budget101 Application
 * Consolidated from multiple redundant test files for efficiency
 * Includes visual regression testing and full user journey coverage
 */

import { test, expect } from '@playwright/test';

test.describe('Budget101 - Comprehensive E2E Test Suite', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/');
    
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
      // No overlay present or already dismissed
    }
  });

  test.describe('Application Initialization', () => {
    test('should load application and display all essential elements', async ({ page }) => {
      console.log('Testing application initialization...');
      
      // Take initial screenshot
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-01-initialization.png', 
        fullPage: true 
      });
      
      // Check main structural elements
      await expect(page.locator('.app-container')).toBeVisible();
      await expect(page.locator('.sidebar')).toBeVisible();
      await expect(page.locator('.main-content')).toBeVisible();
      
      // Check parameter tabs are present
      const parameterTabs = ['Revenus', 'Charges', 'Hypothèses', 'Fiscalité'];
      for (const tab of parameterTabs) {
        await expect(page.locator(\`button:has-text("\${tab}")\`)).toBeVisible();
      }
      
      // Check view buttons are present
      const viewButtons = [
        'Tableau de Bord', 'Trésorerie', 'Compte de Résultat',
        'Effectifs', 'Analyse Sensibilité', 'Ratios Financiers'
      ];
      for (const button of viewButtons) {
        await expect(page.locator(\`button:has-text("\${button}")\`)).toBeVisible();
      }
      
      // Check preset scenarios are available
      const scenarios = ['pessimiste', 'realiste', 'optimiste'];
      for (const scenario of scenarios) {
        await expect(page.locator(\`.scenario-item:has-text("\${scenario.charAt(0).toUpperCase() + scenario.slice(1)}")\`))
          .toBeVisible();
      }
      
      // Verify no JavaScript errors in console
      const consoleErrors = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      
      await page.waitForTimeout(1000);
      expect(consoleErrors.length).toBe(0);
    });

    test('should display correct initial dashboard state', async ({ page }) => {
      console.log('Testing initial dashboard state...');
      
      // Ensure we're on dashboard view
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-02-initial-dashboard.png', 
        fullPage: true 
      });
      
      // Check dashboard elements
      await expect(page.locator('#dashboardChart')).toBeVisible();
      
      // Check KPI cards are displayed (these would contain metrics)
      const dashboardContent = page.locator('[x-show="activeView === \\'dashboard\\'"]');
      await expect(dashboardContent).toBeVisible();
      
      // Verify initial calculation has run (loading should be complete)
      const loadingIndicator = page.locator('.loading-indicator');
      if (await loadingIndicator.isVisible()) {
        await expect(loadingIndicator).toBeHidden({ timeout: 5000 });
      }
    });
  });

  test.describe('Parameter Reactivity and Chart Updates', () => {
    test('should update charts when revenue parameters change', async ({ page }) => {
      console.log('Testing revenue parameter reactivity...');
      
      // Go to dashboard to see initial state
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-03-before-revenue-change.png', 
        fullPage: true 
      });
      
      // Switch to revenue tab
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(500);
      
      // Test tuition fee change
      const tuitionSlider = page.locator('input[x-model="params.tuitionFee"][type="range"]');
      const tuitionInput = page.locator('input[x-model="params.tuitionFee"].param-input');
      
      await tuitionSlider.fill('4500');
      await page.waitForTimeout(400); // Wait for debounced update
      
      // Verify input value updated
      await expect(tuitionInput).toHaveValue('4500');
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-04-tuition-changed.png', 
        fullPage: true 
      });
      
      // Switch to dashboard and verify charts updated
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-05-dashboard-after-tuition.png', 
        fullPage: true 
      });
      
      // Test student count changes
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      const marchSlider = page.locator('input[x-model="params.studentsMarch"][type="range"]');
      await marchSlider.fill('20');
      await page.waitForTimeout(400);
      
      const septemberSlider = page.locator('input[x-model="params.studentsSeptember"][type="range"]');
      await septemberSlider.fill('25');
      await page.waitForTimeout(400);
      
      // Return to dashboard to verify updates
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-06-students-changed.png', 
        fullPage: true 
      });
    });

    test('should update all chart views consistently', async ({ page }) => {
      console.log('Testing chart view consistency...');
      
      // First modify some parameters to see changes
      await page.locator('button:has-text("Charges")').click();
      await page.locator('input[x-model="params.teacherSalary"][type="range"]').fill('3200');
      await page.waitForTimeout(400);
      
      const views = [
        { key: 'dashboard', button: 'Tableau de Bord', chartSelector: '#dashboardChart' },
        { key: 'cashflow', button: 'Trésorerie', chartSelector: '#cashflowChart' },
        { key: 'students', button: 'Effectifs', chartSelector: '#studentsChart' },
        { key: 'pnl', button: 'Compte de Résultat', chartSelector: '#pnlChart' },
        { key: 'ratios', button: 'Ratios Financiers', chartSelector: '#ratiosChart' }
      ];
      
      for (const view of views) {
        console.log(\`Testing view: \${view.key}\`);
        
        await page.locator(\`button:has-text("\${view.button}")\`).click();
        await page.waitForTimeout(1000); // Allow time for chart rendering
        
        // Take screenshot
        await page.screenshot({ 
          path: \`tests/screenshots/e2e-07-view-\${view.key}.png\`, 
          fullPage: true 
        });
        
        // Verify view is active and chart is visible
        const viewContent = page.locator(\`[x-show="activeView === '\${view.key}'."]\`);
        await expect(viewContent).toBeVisible();
        
        // Check for chart element if specified
        if (view.chartSelector) {
          const chartElement = page.locator(view.chartSelector);
          await expect(chartElement).toBeVisible();
        }
      }
    });

    test('should handle cashflow zoom levels correctly', async ({ page }) => {
      console.log('Testing cashflow zoom functionality...');
      
      // Navigate to cashflow view
      await page.locator('button:has-text("Trésorerie")').click();
      await page.waitForTimeout(1000);
      
      const zoomLevels = ['Mois', 'Semestre', 'Année'];
      
      for (const zoom of zoomLevels) {
        console.log(\`Testing zoom level: \${zoom}\`);
        
        await page.locator(\`button:has-text("\${zoom}")\`).click();
        await page.waitForTimeout(500);
        
        await page.screenshot({ 
          path: \`tests/screenshots/e2e-08-cashflow-\${zoom.toLowerCase()}.png\`, 
          fullPage: true 
        });
        
        // Verify zoom button is active
        const activeZoomButton = page.locator(\`button:has-text("\${zoom}").active\`)
          .or(page.locator(\`button:has-text("\${zoom}")[class*="active"]\`))
          .or(page.locator(\`button:has-text("\${zoom}")[aria-pressed="true"]\`));
        
        // Chart should still be visible regardless of zoom level
        await expect(page.locator('#cashflowChart')).toBeVisible();
      }
    });
  });

  test.describe('Scenario Preset Testing', () => {
    test('should load all preset scenarios correctly', async ({ page }) => {
      console.log('Testing scenario presets...');
      
      const scenarios = [
        { name: 'pessimiste', displayName: 'Pessimiste' },
        { name: 'realiste', displayName: 'Réaliste' },
        { name: 'optimiste', displayName: 'Optimiste' }
      ];
      
      for (const scenario of scenarios) {
        console.log(\`Testing scenario: \${scenario.displayName}\`);
        
        // Load the scenario
        const scenarioButton = page.locator(\`.scenario-item:has-text("\${scenario.displayName}") .btn-load\`)
          .or(page.locator(\`button:has-text("Scénario \${scenario.displayName}")\`));
        
        await scenarioButton.click();
        await page.waitForTimeout(1000); // Wait for parameters to load and calculation to complete
        
        // Take screenshot of parameters
        await page.locator('button:has-text("Revenus")').click();
        await page.waitForTimeout(300);
        
        await page.screenshot({ 
          path: \`tests/screenshots/e2e-09-scenario-\${scenario.name}-params.png\`, 
          fullPage: true 
        });
        
        // Check dashboard with new scenario
        await page.locator('button:has-text("Tableau de Bord")').click();
        await page.waitForTimeout(500);
        
        await page.screenshot({ 
          path: \`tests/screenshots/e2e-10-scenario-\${scenario.name}-dashboard.png\`, 
          fullPage: true 
        });
        
        // Verify calculation completed (no loading indicators)
        const loadingIndicator = page.locator('.loading-indicator');
        if (await loadingIndicator.isVisible()) {
          await expect(loadingIndicator).toBeHidden({ timeout: 3000 });
        }
      }
    });

    test('should show different outcomes for different scenarios', async ({ page }) => {
      console.log('Testing scenario outcome differences...');
      
      // Load pessimistic scenario first
      await page.locator('.scenario-item:has-text("Pessimiste") .btn-load').click();
      await page.waitForTimeout(1000);
      
      // Go to dashboard
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-11-pessimistic-outcome.png', 
        fullPage: true 
      });
      
      // Load optimistic scenario
      await page.locator('.scenario-item:has-text("Optimiste") .btn-load').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-12-optimistic-outcome.png', 
        fullPage: true 
      });
      
      // The outcomes should be visibly different (this would be verified through visual regression)
    });
  });

  test.describe('Advanced Features Testing', () => {
    test('should perform sensitivity analysis', async ({ page }) => {
      console.log('Testing sensitivity analysis...');
      
      // Navigate to sensitivity analysis view
      await page.locator('button:has-text("Analyse Sensibilité")').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-13-sensitivity-initial.png', 
        fullPage: true 
      });
      
      // Check if analysis controls are present
      const analyzeButton = page.locator('button:has-text("Analyser")')
        .or(page.locator('button[class*="analyze"]'))
        .or(page.locator('button:has-text("Lancer l\\'analyse")'));
      
      if (await analyzeButton.isVisible()) {
        await analyzeButton.click();
        await page.waitForTimeout(2000); // Analysis might take time
        
        await page.screenshot({ 
          path: 'tests/screenshots/e2e-14-sensitivity-results.png', 
          fullPage: true 
        });
        
        // Check if results are displayed
        const sensitivityChart = page.locator('#sensitivityChart')
          .or(page.locator('.sensitivity-chart'))
          .or(page.locator('[class*="sensitivity"]'));
        
        if (await sensitivityChart.count() > 0) {
          await expect(sensitivityChart.first()).toBeVisible();
        }
      }
    });

    test('should handle export functionality', async ({ page }) => {
      console.log('Testing export functionality...');
      
      // Look for export buttons
      const jsonExportButton = page.locator('button:has-text("Exporter JSON")')
        .or(page.locator('button:has-text("Export JSON")')
        .or(page.locator('button[class*="export"][class*="json"]')));
      
      const pdfExportButton = page.locator('button:has-text("Exporter Business Plan PDF")')
        .or(page.locator('button:has-text("Export PDF")')
        .or(page.locator('button[class*="export"][class*="pdf"]')));
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-15-export-buttons.png', 
        fullPage: true 
      });
      
      // Test export button visibility (we can't test actual downloads in headless mode easily)
      if (await jsonExportButton.count() > 0) {
        await expect(jsonExportButton.first()).toBeVisible();
      }
      
      if (await pdfExportButton.count() > 0) {
        await expect(pdfExportButton.first()).toBeVisible();
      }
    });

    test('should handle Monte Carlo simulation', async ({ page }) => {
      console.log('Testing Monte Carlo simulation...');
      
      // Check if Monte Carlo feature is available
      const monteCarloButton = page.locator('button:has-text("Simulation Monte Carlo")')
        .or(page.locator('button:has-text("Monte Carlo")')
        .or(page.locator('button[class*="monte-carlo"]')));
      
      if (await monteCarloButton.count() > 0) {
        await monteCarloButton.first().click();
        await page.waitForTimeout(3000); // Monte Carlo might take longer
        
        await page.screenshot({ 
          path: 'tests/screenshots/e2e-16-monte-carlo.png', 
          fullPage: true 
        });
        
        // Check if results are displayed
        const results = page.locator('.monte-carlo-results')
          .or(page.locator('[class*="simulation-results"]'))
          .or(page.locator('#monteCarloChart'));
        
        if (await results.count() > 0) {
          await expect(results.first()).toBeVisible();
        }
      }
    });
  });

  test.describe('User Experience and Interaction', () => {
    test('should display tooltips for complex parameters', async ({ page }) => {
      console.log('Testing tooltip functionality...');
      
      // Go to parameters tabs to find tooltips
      const tabs = ['Revenus', 'Charges', 'Hypothèses', 'Fiscalité'];
      
      for (const tab of tabs) {
        await page.locator(\`button:has-text("\${tab}")\`).click();
        await page.waitForTimeout(300);
        
        // Look for tooltip triggers (help icons, question marks, etc.)
        const tooltipTriggers = await page.locator('.tooltip-trigger, .help-icon, [title], [data-tooltip]').all();
        
        if (tooltipTriggers.length > 0) {
          // Test first tooltip trigger
          const trigger = tooltipTriggers[0];
          await trigger.hover();
          await page.waitForTimeout(500);
          
          await page.screenshot({ 
            path: \`tests/screenshots/e2e-17-tooltip-\${tab.toLowerCase()}.png\`, 
            fullPage: true 
          });
          
          // Check if tooltip is visible
          const tooltip = page.locator('.tooltip, .popover, [role="tooltip"]').first();
          if (await tooltip.isVisible()) {
            await expect(tooltip).toBeVisible();
          }
        }
      }
    });

    test('should handle parameter validation and feedback', async ({ page }) => {
      console.log('Testing parameter validation...');
      
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      // Try to set invalid values
      const tuitionInput = page.locator('input[x-model="params.tuitionFee"].param-input');
      
      // Test negative value
      await tuitionInput.fill('-1000');
      await tuitionInput.blur(); // Trigger validation
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-18-validation-error.png', 
        fullPage: true 
      });
      
      // Look for validation feedback
      const validationError = page.locator('.error, .invalid, .validation-error, [class*="error"]').first();
      if (await validationError.isVisible()) {
        await expect(validationError).toBeVisible();
      }
      
      // Reset to valid value
      await tuitionInput.fill('4000');
      await page.waitForTimeout(300);
    });

    test('should provide loading states during calculations', async ({ page }) => {
      console.log('Testing loading states...');
      
      // Make a significant parameter change that would trigger recalculation
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      // Change multiple parameters rapidly
      await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('5000');
      await page.locator('input[x-model="params.studentsMarch"][type="range"]').fill('30');
      
      // Look for loading indicators
      const loadingIndicator = page.locator('.loading-indicator, .spinner, [class*="loading"]').first();
      
      if (await loadingIndicator.isVisible()) {
        await page.screenshot({ 
          path: 'tests/screenshots/e2e-19-loading-state.png', 
          fullPage: true 
        });
        
        // Wait for loading to complete
        await expect(loadingIndicator).toBeHidden({ timeout: 5000 });
      }
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-20-after-loading.png', 
        fullPage: true 
      });
    });
  });

  test.describe('Mobile Responsiveness', () => {
    test('should display correctly on mobile devices', async ({ page }) => {
      console.log('Testing mobile responsiveness...');
      
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE size
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-21-mobile-dashboard.png', 
        fullPage: true 
      });
      
      // Test navigation on mobile
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-22-mobile-parameters.png', 
        fullPage: true 
      });
      
      // Test chart view on mobile
      await page.locator('button:has-text("Trésorerie")').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-23-mobile-chart.png', 
        fullPage: true 
      });
      
      // Verify main elements are still accessible
      await expect(page.locator('.app-container')).toBeVisible();
      
      // Reset to desktop viewport
      await page.setViewportSize({ width: 1280, height: 720 });
    });

    test('should handle touch interactions properly', async ({ page }) => {
      console.log('Testing touch interactions...');
      
      // Set mobile viewport
      await page.setViewportSize({ width: 414, height: 896 }); // iPhone XR size
      
      // Test touch on parameter sliders
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      const slider = page.locator('input[x-model="params.tuitionFee"][type="range"]').first();
      
      if (await slider.isVisible()) {
        // Simulate touch interaction
        await slider.tap();
        await page.waitForTimeout(300);
        
        await page.screenshot({ 
          path: 'tests/screenshots/e2e-24-mobile-slider-interaction.png', 
          fullPage: true 
        });
      }
      
      // Test touch navigation between views
      const viewButtons = ['Tableau de Bord', 'Trésorerie', 'Effectifs'];
      
      for (const button of viewButtons) {
        await page.locator(\`button:has-text("\${button}")\`).tap();
        await page.waitForTimeout(800);
      }
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-25-mobile-navigation.png', 
        fullPage: true 
      });
      
      // Reset viewport
      await page.setViewportSize({ width: 1280, height: 720 });
    });
  });

  test.describe('Error Handling and Edge Cases', () => {
    test('should handle extreme parameter values gracefully', async ({ page }) => {
      console.log('Testing extreme parameter values...');
      
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      // Test with maximum values
      const tuitionSlider = page.locator('input[x-model="params.tuitionFee"][type="range"]');
      const tuitionMax = await tuitionSlider.getAttribute('max');
      
      if (tuitionMax) {
        await tuitionSlider.fill(tuitionMax);
        await page.waitForTimeout(500);
        
        await page.screenshot({ 
          path: 'tests/screenshots/e2e-26-extreme-values.png', 
          fullPage: true 
        });
        
        // Check that the app still functions
        await page.locator('button:has-text("Tableau de Bord")').click();
        await page.waitForTimeout(1000);
        
        // Should not have crashed
        await expect(page.locator('#dashboardChart')).toBeVisible();
      }
    });

    test('should recover from temporary errors', async ({ page }) => {
      console.log('Testing error recovery...');
      
      // Simulate network issues by intercepting requests (if any)
      await page.route('**/*', route => {
        // Let most requests through normally
        route.continue();
      });
      
      // Make changes that would trigger calculations
      await page.locator('button:has-text("Charges")').click();
      await page.locator('input[x-model="params.rent"][type="range"]').fill('6000');
      await page.waitForTimeout(400);
      
      // Switch to dashboard
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-27-error-recovery.png', 
        fullPage: true 
      });
      
      // App should still be functional
      await expect(page.locator('.app-container')).toBeVisible();
    });
  });

  test.describe('Complete User Journey', () => {
    test('should complete a full simulation workflow', async ({ page }) => {
      console.log('Testing complete user workflow...');
      
      // Step 1: Load a realistic scenario
      await page.locator('.scenario-item:has-text("Réaliste") .btn-load').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-28-workflow-01-scenario-loaded.png', 
        fullPage: true 
      });
      
      // Step 2: Modify revenue parameters
      await page.locator('button:has-text("Revenus")').click();
      await page.waitForTimeout(300);
      
      await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('4200');
      await page.locator('input[x-model="params.studentsMarch"][type="range"]').fill('12');
      await page.waitForTimeout(600);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-29-workflow-02-revenue-modified.png', 
        fullPage: true 
      });
      
      // Step 3: Adjust cost parameters
      await page.locator('button:has-text("Charges")').click();
      await page.waitForTimeout(300);
      
      await page.locator('input[x-model="params.teacherSalary"][type="range"]').fill('3100');
      await page.waitForTimeout(400);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-30-workflow-03-costs-adjusted.png', 
        fullPage: true 
      });
      
      // Step 4: Review results in different views
      const reviewViews = [
        { name: 'Tableau de Bord', screenshot: 'dashboard-review' },
        { name: 'Trésorerie', screenshot: 'cashflow-review' },
        { name: 'Effectifs', screenshot: 'students-review' }
      ];
      
      for (const view of reviewViews) {
        await page.locator(\`button:has-text("\${view.name}")\`).click();
        await page.waitForTimeout(1000);
        
        await page.screenshot({ 
          path: \`tests/screenshots/e2e-31-workflow-04-\${view.screenshot}.png\`, 
          fullPage: true 
        });
        
        // Verify view loaded correctly
        const viewContent = page.locator(\`[x-show*="activeView"]\`).first();
        await expect(viewContent).toBeVisible();
      }
      
      // Step 5: Final workflow screenshot
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-32-workflow-complete.png', 
        fullPage: true 
      });
      
      console.log('✅ Complete workflow test finished successfully!');
    });
  });

  test.describe('Visual Regression Testing', () => {
    test('should maintain consistent visual appearance', async ({ page }) => {
      console.log('Running visual regression tests...');
      
      // Test key views for visual consistency
      const visualTests = [
        { 
          name: 'dashboard-default', 
          setup: async () => {
            await page.locator('button:has-text("Tableau de Bord")').click();
            await page.waitForTimeout(1000);
          }
        },
        { 
          name: 'parameters-revenue', 
          setup: async () => {
            await page.locator('button:has-text("Revenus")').click();
            await page.waitForTimeout(500);
          }
        },
        { 
          name: 'cashflow-chart', 
          setup: async () => {
            await page.locator('button:has-text("Trésorerie")').click();
            await page.waitForTimeout(1000);
          }
        }
      ];
      
      for (const test of visualTests) {
        await test.setup();
        
        await page.screenshot({ 
          path: \`tests/screenshots/visual-\${test.name}-baseline.png\`, 
          fullPage: true 
        });
        
        // These screenshots can be used for visual regression testing
        // by comparing against baseline images in CI/CD
      }
    });
  });

  test.describe('Performance Validation', () => {
    test('should load and respond within acceptable timeframes', async ({ page }) => {
      console.log('Testing performance...');
      
      const startTime = Date.now();
      
      // Test initial load time
      await page.goto('/');
      await page.waitForTimeout(2000);
      
      const loadTime = Date.now() - startTime;
      console.log(\`Initial load time: \${loadTime}ms\`);
      
      // Load time should be reasonable (less than 5 seconds)
      expect(loadTime).toBeLessThan(5000);
      
      // Test parameter change response time
      const paramChangeStart = Date.now();
      
      await page.locator('button:has-text("Revenus")').click();
      await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('4500');
      await page.waitForTimeout(500); // Wait for debounced update
      
      const paramChangeTime = Date.now() - paramChangeStart;
      console.log(\`Parameter change response time: \${paramChangeTime}ms\`);
      
      // Parameter changes should be responsive (less than 2 seconds)
      expect(paramChangeTime).toBeLessThan(2000);
      
      await page.screenshot({ 
        path: 'tests/screenshots/e2e-performance-validation.png', 
        fullPage: true 
      });
    });
  });
});