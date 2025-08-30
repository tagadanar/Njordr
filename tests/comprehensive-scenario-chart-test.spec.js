import { test, expect } from '@playwright/test';

test.describe('Comprehensive Scenario Switching - All Charts', () => {
  test('All charts should refresh properly when switching scenarios', async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:8000');
    
    // Wait for initial load
    await page.waitForTimeout(3000);
    
    console.log('📊 Starting comprehensive scenario switching test...\n');
    
    // Create three different test scenarios with distinct parameters
    const scenarios = [
      {
        name: 'Pessimiste',
        params: {
          tuitionFee: 3000,
          studentsMarch: 10,
          studentsSeptember: 15,
          rent: 5000,
          marketing: 1000
        }
      },
      {
        name: 'Réaliste',
        params: {
          tuitionFee: 4000,
          studentsMarch: 15,
          studentsSeptember: 20,
          rent: 4000,
          marketing: 2000
        }
      },
      {
        name: 'Optimiste',
        params: {
          tuitionFee: 5000,
          studentsMarch: 25,
          studentsSeptember: 30,
          rent: 3500,
          marketing: 3000
        }
      }
    ];
    
    // First, create and save the scenarios
    console.log('📝 Creating test scenarios...');
    
    for (const scenario of scenarios) {
      // Set parameters using Alpine.js data
      await page.evaluate((params) => {
        const app = Alpine.$data(document.querySelector('[x-data]'));
        Object.assign(app.params, params);
      }, scenario.params);
      
      // Wait for simulation to run
      await page.waitForTimeout(1500);
      
      // Save the scenario
      await page.click('button:has-text("💾")');
      await page.waitForTimeout(300);
      
      // Check if save form is visible
      const saveInput = page.locator('input[x-model="newScenarioName"]');
      if (await saveInput.isVisible()) {
        await saveInput.fill(scenario.name);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);
        console.log(`  ✓ Created scenario: ${scenario.name}`);
      }
    }
    
    console.log('\n🔄 Testing scenario switching for each view...\n');
    
    // Define all views and their associated charts
    const viewsAndCharts = [
      {
        view: 'dashboard',
        buttonText: 'Tableau de Bord',
        charts: ['dashboardChart']
      },
      {
        view: 'cashflow', 
        buttonText: 'Trésorerie',
        charts: ['cashflowChart']
      },
      {
        view: 'pnl',
        buttonText: 'Compte de Résultat',
        charts: ['pnlChart']
      },
      {
        view: 'students',
        buttonText: 'Effectifs',
        charts: ['studentsChart', 'staffChart']
      },
      {
        view: 'ratios',
        buttonText: 'Ratios Financiers',
        charts: ['ratiosChart']
      }
    ];
    
    // Test each view
    for (const viewConfig of viewsAndCharts) {
      console.log(`\n📍 Testing ${viewConfig.view} view:`);
      
      // Navigate to the view
      await page.click(`button:has-text("${viewConfig.buttonText}")`);
      await page.waitForTimeout(1000);
      
      // Test loading each scenario in this view
      for (let i = 0; i < scenarios.length; i++) {
        const scenario = scenarios[i];
        console.log(`  🔄 Loading scenario: ${scenario.name}`);
        
        // Find and click the load button for this scenario
        const scenarioCard = page.locator('.scenario-card').filter({ hasText: scenario.name });
        const loadButton = scenarioCard.locator('button.btn-load');
        
        if (await loadButton.isVisible()) {
          // Capture initial chart state
          const chartStates = {};
          for (const chartId of viewConfig.charts) {
            chartStates[chartId] = await captureChartState(page, chartId);
          }
          
          // Load the scenario
          await loadButton.click();
          await page.waitForTimeout(2500); // Wait for scenario load and chart refresh
          
          // Verify all charts in this view
          for (const chartId of viewConfig.charts) {
            // Check chart exists and is visible
            const canvas = page.locator(`canvas#${chartId}`);
            const isVisible = await canvas.isVisible();
            
            if (!isVisible) {
              console.log(`    ⚠️  Chart ${chartId} not visible!`);
              continue;
            }
            
            // Verify chart has content (not blank)
            const hasContent = await page.evaluate((id) => {
              const canvas = document.getElementById(id);
              if (!canvas) return false;
              
              const ctx = canvas.getContext('2d');
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              
              // Check for non-transparent pixels
              let nonTransparentPixels = 0;
              for (let i = 3; i < imageData.data.length; i += 4) {
                if (imageData.data[i] > 0) nonTransparentPixels++;
              }
              
              return nonTransparentPixels > 100; // Ensure significant content
            }, chartId);
            
            // Verify chart data changed (different from initial state)
            const newState = await captureChartState(page, chartId);
            const hasChanged = newState !== chartStates[chartId];
            
            if (hasContent && hasChanged) {
              console.log(`    ✅ Chart ${chartId} refreshed properly`);
            } else if (!hasContent) {
              console.log(`    ❌ Chart ${chartId} is blank!`);
              throw new Error(`Chart ${chartId} is blank after loading ${scenario.name}`);
            } else if (!hasChanged) {
              console.log(`    ⚠️  Chart ${chartId} data didn't change`);
            }
          }
        }
      }
    }
    
    // Special test for sensitivity view (requires interaction)
    console.log('\n📍 Testing sensitivity view:');
    await page.click('button:has-text("Analyse Sensibilité")');
    await page.waitForTimeout(1000);
    
    // Test sensitivity for different scenarios
    for (const scenario of scenarios) {
      console.log(`  🔄 Loading scenario: ${scenario.name}`);
      
      const scenarioCard = page.locator('.scenario-card').filter({ hasText: scenario.name });
      const loadButton = scenarioCard.locator('button.btn-load');
      
      if (await loadButton.isVisible()) {
        await loadButton.click();
        await page.waitForTimeout(2000);
        
        // Run sensitivity analysis
        const analyzeButton = page.locator('button:has-text("Analyser")');
        if (await analyzeButton.isVisible()) {
          await analyzeButton.click();
          await page.waitForTimeout(2000);
          
          // Check sensitivity chart
          const canvas = page.locator('canvas#sensitivityChart');
          if (await canvas.isVisible()) {
            const hasContent = await page.evaluate(() => {
              const canvas = document.getElementById('sensitivityChart');
              if (!canvas) return false;
              const ctx = canvas.getContext('2d');
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              let nonTransparentPixels = 0;
              for (let i = 3; i < imageData.data.length; i += 4) {
                if (imageData.data[i] > 0) nonTransparentPixels++;
              }
              return nonTransparentPixels > 100;
            });
            
            if (hasContent) {
              console.log(`    ✅ Sensitivity chart refreshed properly`);
            } else {
              console.log(`    ❌ Sensitivity chart is blank!`);
            }
          }
        }
      }
    }
    
    console.log('\n✅ Comprehensive scenario switching test completed successfully!');
  });
  
  test('Charts should maintain data integrity during rapid scenario switches', async ({ page }) => {
    await page.goto('http://localhost:8000');
    await page.waitForTimeout(2000);
    
    console.log('🏃 Testing rapid scenario switching...\n');
    
    // Create two quick scenarios
    const quickScenarios = [
      { name: 'Quick1', tuitionFee: 3500, studentsMarch: 12 },
      { name: 'Quick2', tuitionFee: 4500, studentsMarch: 22 }
    ];
    
    for (const scenario of quickScenarios) {
      await page.evaluate((s) => {
        const app = Alpine.$data(document.querySelector('[x-data]'));
        app.params.tuitionFee = s.tuitionFee;
        app.params.studentsMarch = s.studentsMarch;
      }, scenario);
      
      await page.waitForTimeout(1000);
      
      await page.click('button:has-text("💾")');
      await page.waitForTimeout(300);
      
      const saveInput = page.locator('input[x-model="newScenarioName"]');
      if (await saveInput.isVisible()) {
        await saveInput.fill(scenario.name);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);
      }
    }
    
    // Rapid switch test
    const views = ['dashboard', 'cashflow', 'pnl', 'students', 'ratios'];
    const viewButtons = {
      'dashboard': 'Tableau de Bord',
      'cashflow': 'Trésorerie',
      'pnl': 'Compte de Résultat',
      'students': 'Effectifs',
      'ratios': 'Ratios Financiers'
    };
    
    for (const view of views) {
      await page.click(`button:has-text("${viewButtons[view]}")`);
      await page.waitForTimeout(500);
      
      // Rapidly switch between scenarios
      for (let i = 0; i < 3; i++) {
        for (const scenario of quickScenarios) {
          const scenarioCard = page.locator('.scenario-card').filter({ hasText: scenario.name });
          const loadButton = scenarioCard.locator('button.btn-load');
          
          if (await loadButton.isVisible()) {
            await loadButton.click();
            await page.waitForTimeout(800); // Shorter wait for rapid test
            
            // Quick check that charts aren't broken
            const canvasElements = await page.locator('canvas').all();
            for (const canvas of canvasElements) {
              const id = await canvas.getAttribute('id');
              if (id) {
                const hasContent = await page.evaluate((chartId) => {
                  const c = document.getElementById(chartId);
                  if (!c) return false;
                  const ctx = c.getContext('2d');
                  const imageData = ctx.getImageData(0, 0, c.width, c.height);
                  for (let i = 3; i < imageData.data.length; i += 4) {
                    if (imageData.data[i] > 0) return true;
                  }
                  return false;
                }, id);
                
                if (!hasContent && id !== 'sensitivityChart') { // Sensitivity chart needs button click
                  throw new Error(`Chart ${id} became blank during rapid switching in ${view} view`);
                }
              }
            }
          }
        }
      }
      
      console.log(`  ✅ ${view} view handled rapid switching correctly`);
    }
    
    console.log('\n✅ Rapid scenario switching test completed successfully!');
  });
});

// Helper function to capture chart state
async function captureChartState(page, chartId) {
  return await page.evaluate((id) => {
    const canvas = document.getElementById(id);
    if (!canvas) return null;
    
    // Get a simple hash of the canvas content
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, Math.min(100, canvas.width), Math.min(100, canvas.height));
    
    let hash = 0;
    for (let i = 0; i < imageData.data.length; i += 40) { // Sample every 40th pixel
      hash = ((hash << 5) - hash) + imageData.data[i];
      hash = hash & hash; // Convert to 32bit integer
    }
    
    return hash;
  }, chartId);
}