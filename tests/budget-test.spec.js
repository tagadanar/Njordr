import { test, expect } from '@playwright/test';

test.describe('Budget 101 Application Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Enable console logging
    page.on('console', msg => console.log(`Console ${msg.type()}: ${msg.text()}`));
    page.on('pageerror', error => console.log(`Page Error: ${error.message}`));
    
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

  test('Initial Page Load and Screenshot', async ({ page }) => {
    // Take initial screenshot
    await page.screenshot({ path: 'tests/screenshots/01-initial-load.png', fullPage: true });
    
    // Check if main elements are present
    await expect(page.locator('.app-container')).toBeVisible();
    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.locator('.main-content')).toBeVisible();
    
    // Check for console errors
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.waitForTimeout(1000);
    
    console.log('Errors on initial load:', errors);
  });

  test('Tab Navigation Test', async ({ page }) => {
    // Test each tab
    const tabs = ['revenus', 'charges', 'hypotheses', 'fiscalite'];
    
    for (const tab of tabs) {
      console.log(`Testing tab: ${tab}`);
      
      // Click on tab
      const tabButton = page.locator(`button:has-text("${tab.charAt(0).toUpperCase() + tab.slice(1)}")`);
      await tabButton.click({ force: true });
      await page.waitForTimeout(500);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/02-tab-${tab}.png`, 
        fullPage: true 
      });
      
      // Check if tab content is visible
      const tabPanel = page.locator(`[x-show="activeTab === '${tab}'"]`);
      await expect(tabPanel).toBeVisible();
    }
  });

  test('View Navigation Test', async ({ page }) => {
    const views = [
      { key: 'dashboard', text: 'Tableau de Bord' },
      { key: 'cashflow', text: 'Trésorerie' },
      { key: 'pnl', text: 'Compte de Résultat' },
      { key: 'students', text: 'Effectifs' },
      { key: 'sensitivity', text: 'Analyse Sensibilité' },
      { key: 'ratios', text: 'Ratios Financiers' }
    ];
    
    for (const view of views) {
      console.log(`Testing view: ${view.key}`);
      
      // Click on view button
      const viewButton = page.locator(`button:has-text("${view.text}")`);
      await viewButton.click({ force: true });
      await page.waitForTimeout(1000);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/03-view-${view.key}.png`, 
        fullPage: true 
      });
      
      // Check if view content is visible
      const viewContent = page.locator(`[x-show="activeView === '${view.key}'"]`);
      await expect(viewContent).toBeVisible();
    }
  });

  test('Parameter Interaction Test', async ({ page }) => {
    // Go to revenus tab
    await page.locator('button:has-text("Revenus")').click();
    await page.waitForTimeout(500);
    
    // Test tuition fee slider
    const tuitionSlider = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await tuitionSlider.fill('5000');
    await page.waitForTimeout(500);
    
    // Take screenshot after parameter change
    await page.screenshot({ 
      path: 'tests/screenshots/04-parameter-change.png', 
      fullPage: true 
    });
    
    // Check if input value updated
    const tuitionInput = page.locator('input[x-model="params.tuitionFee"].param-input');
    await expect(tuitionInput).toHaveValue('5000');
  });

  test('Preset Loading Test', async ({ page }) => {
    const presets = ['pessimiste', 'realiste', 'optimiste'];
    
    for (const preset of presets) {
      console.log(`Testing preset: ${preset}`);
      
      // Click preset button
      const presetButton = page.locator(`button:has-text("Scénario ${preset.charAt(0).toUpperCase() + preset.slice(1)}")`);
      await presetButton.click();
      await page.waitForTimeout(1000);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/05-preset-${preset}.png`, 
        fullPage: true 
      });
      
      // Go back to dashboard to see if values updated
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: `tests/screenshots/05-preset-${preset}-dashboard.png`, 
        fullPage: true 
      });
    }
  });

  test('Chart Rendering Test', async ({ page }) => {
    // Test dashboard chart
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(2000);
    
    const dashboardChart = page.locator('#dashboardChart');
    await expect(dashboardChart).toBeVisible();
    
    await page.screenshot({ 
      path: 'tests/screenshots/06-dashboard-chart.png', 
      fullPage: true 
    });
    
    // Test cashflow chart
    await page.locator('button:has-text("Trésorerie")').click();
    await page.waitForTimeout(2000);
    
    const cashflowChart = page.locator('#cashflowChart');
    await expect(cashflowChart).toBeVisible();
    
    await page.screenshot({ 
      path: 'tests/screenshots/06-cashflow-chart.png', 
      fullPage: true 
    });
  });

  test('Export Functions Test', async ({ page }) => {
    // Test JSON export button
    const exportButton = page.locator('button:has-text("Exporter JSON")');
    await expect(exportButton).toBeVisible();
    
    // Note: Can't test actual download in headless mode easily
    await page.screenshot({ 
      path: 'tests/screenshots/07-export-buttons.png', 
      fullPage: true 
    });
    
    // Test PDF export button
    const pdfButton = page.locator('button:has-text("Exporter Business Plan PDF")');
    await expect(pdfButton).toBeVisible();
  });

  test('Sensitivity Analysis Test', async ({ page }) => {
    // Go to sensitivity view
    await page.locator('button:has-text("Analyse Sensibilité")').click();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/08-sensitivity-initial.png', 
      fullPage: true 
    });
    
    // Try to run sensitivity analysis
    const analyzeButton = page.locator('button:has-text("Analyser")');
    await expect(analyzeButton).toBeVisible();
    await analyzeButton.click();
    await page.waitForTimeout(2000);
    
    await page.screenshot({ 
      path: 'tests/screenshots/08-sensitivity-results.png', 
      fullPage: true 
    });
  });

  test('Monte Carlo Simulation Test', async ({ page }) => {
    // Go to sensitivity view
    await page.locator('button:has-text("Analyse Sensibilité")').click();
    await page.waitForTimeout(1000);
    
    // Try Monte Carlo simulation
    const monteCarloButton = page.locator('button:has-text("Simulation Monte Carlo")');
    await expect(monteCarloButton).toBeVisible();
    await monteCarloButton.click();
    await page.waitForTimeout(5000); // Give it time to complete
    
    await page.screenshot({ 
      path: 'tests/screenshots/09-monte-carlo.png', 
      fullPage: true 
    });
  });

  test('Full Workflow Test', async ({ page }) => {
    console.log('Running full workflow test...');
    
    // 1. Load realistic preset
    // Find the scenario item containing "Réaliste" and click its load button
    await page.locator('.scenario-item:has-text("Réaliste") .btn-load').click();
    await page.waitForTimeout(1000);
    
    // 2. Modify some parameters
    await page.locator('button:has-text("Revenus")').click();
    const tuitionSlider = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await tuitionSlider.fill('4500');
    await page.waitForTimeout(500);
    
    // 3. Check different views
    const views = ['dashboard', 'cashflow', 'students'];
    for (const view of views) {
      const viewText = {
        'dashboard': 'Tableau de Bord',
        'cashflow': 'Trésorerie', 
        'students': 'Effectifs'
      };
      
      await page.locator(`button:has-text("${viewText[view]}")`).click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: `tests/screenshots/10-workflow-${view}.png`, 
        fullPage: true 
      });
    }
    
    console.log('Full workflow test completed');
  });

});