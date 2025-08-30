import { test, expect } from '@playwright/test';

test.describe('Chart Refresh After Scenario Changes', () => {
  test('Charts should refresh properly when switching views after scenario load', async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:8000');
    
    // Wait for initial load
    await page.waitForTimeout(2000);
    
    // Create a test scenario
    console.log('Creating test scenario...');
    
    // Open scenario management
    const scenarioButton = page.locator('button:has-text("Scénarios")');
    if (await scenarioButton.isVisible()) {
      await scenarioButton.click();
    }
    
    // Change some parameters first
    await page.evaluate(() => {
      const app = document.querySelector('[x-data]').__x.$data;
      app.params.tuitionFee = 5000;
      app.params.studentsMarch = 25;
      app.params.studentsSeptember = 30;
    });
    
    // Wait for simulation to complete
    await page.waitForTimeout(1000);
    
    // Save the scenario
    const saveButton = page.locator('button:has-text("Sauvegarder")');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      await page.fill('input[x-model="newScenarioName"]', 'Test Scenario');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
    }
    
    // Reset parameters to default
    await page.evaluate(() => {
      const app = document.querySelector('[x-data]').__x.$data;
      app.params.tuitionFee = 4000;
      app.params.studentsMarch = 15;
      app.params.studentsSeptember = 20;
    });
    
    await page.waitForTimeout(1000);
    
    // Test each view
    const views = ['dashboard', 'cashflow', 'pnl', 'students', 'ratios'];
    
    for (const view of views) {
      console.log(`Testing ${view} view...`);
      
      // Switch to the view
      await page.click(`button:has-text("${getViewLabel(view)}")`);
      await page.waitForTimeout(500);
      
      // Check that chart canvas exists
      const canvasId = getCanvasId(view);
      if (canvasId) {
        const canvas = page.locator(`canvas#${canvasId}`);
        await expect(canvas).toBeVisible();
        
        // Load the saved scenario
        const loadButton = page.locator('button.btn-load').first();
        if (await loadButton.isVisible()) {
          console.log(`  Loading scenario in ${view} view...`);
          await loadButton.click();
          await page.waitForTimeout(2000); // Wait for scenario to load and charts to refresh
          
          // Verify chart is still visible and not blank
          await expect(canvas).toBeVisible();
          
          // Check if chart has been rendered (canvas should have content)
          const hasContent = await page.evaluate((id) => {
            const canvas = document.getElementById(id);
            if (!canvas) return false;
            const ctx = canvas.getContext('2d');
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            // Check if canvas has non-transparent pixels
            for (let i = 3; i < imageData.data.length; i += 4) {
              if (imageData.data[i] > 0) return true;
            }
            return false;
          }, canvasId);
          
          expect(hasContent).toBeTruthy();
          console.log(`  ✓ Chart in ${view} view refreshed properly`);
        }
      }
      
      // For students view, check both charts
      if (view === 'students') {
        const staffCanvas = page.locator('canvas#staffChart');
        await expect(staffCanvas).toBeVisible();
      }
    }
    
    console.log('✅ All charts refresh properly after scenario changes!');
  });
  
  test('Charts should refresh when switching between views', async ({ page }) => {
    await page.goto('http://localhost:8000');
    await page.waitForTimeout(2000);
    
    const views = ['dashboard', 'cashflow', 'pnl', 'students', 'ratios'];
    
    // Switch through all views twice to test refresh
    for (let round = 0; round < 2; round++) {
      console.log(`Round ${round + 1} of view switching...`);
      
      for (const view of views) {
        await page.click(`button:has-text("${getViewLabel(view)}")`);
        await page.waitForTimeout(800);
        
        const canvasId = getCanvasId(view);
        if (canvasId) {
          const canvas = page.locator(`canvas#${canvasId}`);
          await expect(canvas).toBeVisible();
          
          // Verify chart has content
          const hasContent = await page.evaluate((id) => {
            const canvas = document.getElementById(id);
            if (!canvas) return false;
            const ctx = canvas.getContext('2d');
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            for (let i = 3; i < imageData.data.length; i += 4) {
              if (imageData.data[i] > 0) return true;
            }
            return false;
          }, canvasId);
          
          expect(hasContent).toBeTruthy();
        }
      }
    }
    
    console.log('✅ Charts refresh properly when switching views!');
  });
});

function getViewLabel(view) {
  const labels = {
    'dashboard': 'Tableau de Bord',
    'cashflow': 'Trésorerie',
    'pnl': 'Compte de Résultat',
    'students': 'Effectifs',
    'ratios': 'Ratios Financiers'
  };
  return labels[view] || view;
}

function getCanvasId(view) {
  const canvasIds = {
    'dashboard': 'dashboardChart',
    'cashflow': 'cashflowChart',
    'pnl': 'pnlChart',
    'students': 'studentsChart',
    'ratios': 'ratiosChart'
  };
  return canvasIds[view];
}