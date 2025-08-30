import { test, expect } from '@playwright/test';

test.describe('Parameter Reactivity and Chart Redraw Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Enable console logging
    page.on('console', msg => console.log(`Console ${msg.type()}: ${msg.text()}`));
    page.on('pageerror', error => console.log(`Page Error: ${error.message}`));
    
    // Navigate to the application
    await page.goto('/');
    
    // Wait for Alpine.js to initialize and first calculation
    await page.waitForTimeout(3000);
  });

  test('All Revenue Parameters Update Charts', async ({ page }) => {
    console.log('Testing revenue parameter reactivity...');
    
    // Go to dashboard to see KPIs
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(500);
    
    // Take initial screenshot
    await page.screenshot({ path: 'tests/screenshots/react-01-initial.png', fullPage: true });
    
    // Go to revenus tab
    await page.locator('button:has-text("Revenus")').click();
    await page.waitForTimeout(500);
    
    const parameterTests = [
      { name: 'tuitionFee', value: '5000', label: 'Frais de scolarité' },
      { name: 'studentsMarch', value: '20', label: 'Étudiants Mars' },
      { name: 'studentsSeptember', value: '25', label: 'Étudiants Septembre' }
    ];
    
    for (const param of parameterTests) {
      console.log(`Testing parameter: ${param.name}`);
      
      // Change parameter
      const slider = page.locator(`input[x-model="params.${param.name}"][type="range"]`);
      await slider.fill(param.value);
      
      // Wait for debounced update
      await page.waitForTimeout(400);
      
      // Go to dashboard to check if KPIs updated
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/react-02-${param.name}.png`, 
        fullPage: true 
      });
      
      // Verify the input value persisted
      await page.locator('button:has-text("Revenus")').click();
      const input = page.locator(`input[x-model="params.${param.name}"].param-input`);
      await expect(input).toHaveValue(param.value);
    }
  });

  test('Chart View Changes Update Correctly', async ({ page }) => {
    console.log('Testing chart view updates...');
    
    const views = [
      { key: 'dashboard', button: 'Tableau de Bord' },
      { key: 'cashflow', button: 'Trésorerie' },
      { key: 'students', button: 'Effectifs' },
      { key: 'ratios', button: 'Ratios Financiers' }
    ];
    
    // First modify some parameters
    await page.locator('button:has-text("Revenus")').click();
    await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('4500');
    await page.waitForTimeout(400);
    
    // Test each view
    for (const view of views) {
      console.log(`Testing view: ${view.key}`);
      
      await page.locator(`button:has-text("${view.button}")`).click();
      await page.waitForTimeout(1000);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/react-03-view-${view.key}.png`, 
        fullPage: true 
      });
      
      // Check if charts/content are present
      const viewContent = page.locator(`[x-show="activeView === '${view.key}'"]`);
      await expect(viewContent).toBeVisible();
    }
  });

  test('Cashflow Zoom Levels Work', async ({ page }) => {
    console.log('Testing cashflow zoom levels...');
    
    // Go to cashflow view
    await page.locator('button:has-text("Trésorerie")').click();
    await page.waitForTimeout(1000);
    
    const zoomLevels = ['Année', 'Semestre', 'Mois'];
    
    for (const zoom of zoomLevels) {
      console.log(`Testing zoom level: ${zoom}`);
      
      // Click zoom button
      await page.locator(`button:has-text("${zoom}")`).click();
      await page.waitForTimeout(500);
      
      // Take screenshot
      await page.screenshot({ 
        path: `tests/screenshots/react-04-zoom-${zoom.toLowerCase()}.png`, 
        fullPage: true 
      });
    }
  });

  test('Loading States During Parameter Changes', async ({ page }) => {
    console.log('Testing loading states...');
    
    // Go to revenus tab
    await page.locator('button:has-text("Revenus")').click();
    await page.waitForTimeout(500);
    
    // Rapidly change parameters to trigger loading state
    const slider = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await slider.fill('3500');
    
    // Check if loading indicator appears (might be very brief)
    const loadingIndicator = page.locator('.loading-indicator');
    
    // Wait for calculation to complete
    await page.waitForTimeout(500);
    
    // Loading should be gone
    await expect(loadingIndicator).toBeHidden();
    
    // Take final screenshot
    await page.screenshot({ 
      path: 'tests/screenshots/react-05-after-loading.png', 
      fullPage: true 
    });
  });

  test('Preset Loading Updates All Charts', async ({ page }) => {
    console.log('Testing preset loading impact on charts...');
    
    const presets = ['pessimiste', 'optimiste'];
    
    for (const preset of presets) {
      console.log(`Testing preset: ${preset}`);
      
      // Load preset
      const presetButton = page.locator(`button:has-text("Scénario ${preset.charAt(0).toUpperCase() + preset.slice(1)}")`);
      await presetButton.click();
      await page.waitForTimeout(1000);
      
      // Check dashboard
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: `tests/screenshots/react-06-preset-${preset}-dashboard.png`, 
        fullPage: true 
      });
      
      // Check cashflow
      await page.locator('button:has-text("Trésorerie")').click();
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: `tests/screenshots/react-06-preset-${preset}-cashflow.png`, 
        fullPage: true 
      });
    }
  });

  test('All Parameter Categories Work', async ({ page }) => {
    console.log('Testing all parameter categories...');
    
    const tabs = [
      { tab: 'charges', params: ['permanentTeachers', 'teacherSalary', 'rent'] },
      { tab: 'hypotheses', params: ['initialCapital', 'retentionRate', 'annualGrowth'] },
      { tab: 'fiscalite', params: ['socialCharges', 'reducedCorpTax'] }
    ];
    
    for (const category of tabs) {
      console.log(`Testing ${category.tab} parameters...`);
      
      // Go to tab
      const tabButton = page.locator(`button:has-text("${category.tab.charAt(0).toUpperCase() + category.tab.slice(1)}")`);
      await tabButton.click();
      await page.waitForTimeout(500);
      
      // Test a few key parameters from this category
      for (const paramName of category.params.slice(0, 2)) { // Test first 2 params
        const slider = page.locator(`input[x-model="params.${paramName}"][type="range"]`);
        const input = page.locator(`input[x-model="params.${paramName}"].param-input`);
        
        if (await slider.count() > 0) {
          // Get current value and modify it slightly
          const currentValue = await input.inputValue();
          const newValue = Math.max(0, parseInt(currentValue) + 100);
          
          await slider.fill(newValue.toString());
          await page.waitForTimeout(400);
        }
      }
      
      // Take screenshot after modifications
      await page.screenshot({ 
        path: `tests/screenshots/react-07-category-${category.tab}.png`, 
        fullPage: true 
      });
      
      // Check dashboard to see impact
      await page.locator('button:has-text("Tableau de Bord")').click();
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: `tests/screenshots/react-07-category-${category.tab}-impact.png`, 
        fullPage: true 
      });
    }
  });

});