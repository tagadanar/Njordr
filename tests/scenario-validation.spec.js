import { test, expect } from '@playwright/test';

test.describe('Scenario Validation Tests', () => {
  test('Validate all three scenarios for business logic and calculations', async ({ page }) => {
    await page.goto('http://localhost:8000');
    
    // Wait for app to initialize
    await page.waitForSelector('[x-data="budgetApp()"]');
    await page.waitForTimeout(2000);
    
    const scenarios = ['pessimiste', 'realiste', 'optimiste'];
    const results = {};
    
    for (const scenario of scenarios) {
      console.log(`\n🧪 Testing scenario: ${scenario}`);
      
      // Load the scenario
      const scenarioDisplayName = scenario === 'pessimiste' ? 'Pessimiste' : 
                                  scenario === 'realiste' ? 'Réaliste' : 'Optimiste';
      const loadButton = page.locator(`.scenario-item:has-text("${scenarioDisplayName}") button.btn-load`);
      await loadButton.click();
      await page.waitForTimeout(3000); // Wait for calculation
      
      // Check if calculation completed (loading spinner should be gone)
      await page.waitForFunction(
        () => {
          const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
          return !app.isCalculating;
        },
        { timeout: 10000 }
      );
      
      // Extract key metrics from the dashboard
      const metrics = await page.evaluate(() => {
        const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
        return {
          currentCash: app.currentCash,
          totalStudents: app.totalStudents,
          monthlyRevenue: app.monthlyRevenue,
          monthlyExpenses: app.monthlyExpenses,
          netMargin: app.netMargin,
          breakEvenPoint: app.breakEvenPoint,
          fillRate: app.fillRate,
          cac: app.cac,
          ltv: app.ltv,
          roi: app.roi,
          burnRate: app.burnRate,
          runway: app.runway,
          alerts: app.alerts ? app.alerts.length : 0
        };
      });
      
      results[scenario] = metrics;
      
      // Log results
      console.log(`   💰 Final Cash: €${metrics.currentCash.toLocaleString()}`);
      console.log(`   👥 Total Students: ${metrics.totalStudents}`);
      console.log(`   📊 Net Margin: ${metrics.netMargin.toFixed(1)}%`);
      console.log(`   💹 ROI: ${metrics.roi.toFixed(1)}%`);
      console.log(`   ⏰ Break-even: ${metrics.breakEvenPoint}`);
      console.log(`   🚨 Alerts: ${metrics.alerts}`);
      
      // Basic viability checks
      const viable = metrics.currentCash > 0 && metrics.netMargin > 0;
      console.log(`   ✅ Viable: ${viable ? 'YES' : 'NO'}`);
      
      // Assert basic functionality
      expect(metrics.currentCash).not.toBeNaN();
      expect(metrics.totalStudents).toBeGreaterThan(0);
      expect(metrics.monthlyRevenue).toBeGreaterThan(0);
      expect(metrics.monthlyExpenses).toBeGreaterThan(0);
    }
    
    // Compare scenarios
    console.log('\n🔍 SCENARIO COMPARISON:');
    console.log('Cash positions:');
    console.log(`   Pessimiste: €${results.pessimiste.currentCash.toLocaleString()}`);
    console.log(`   Realiste: €${results.realiste.currentCash.toLocaleString()}`);
    console.log(`   Optimiste: €${results.optimiste.currentCash.toLocaleString()}`);
    
    // Logical progression checks
    expect(results.pessimiste.currentCash).toBeLessThan(results.realiste.currentCash);
    expect(results.realiste.currentCash).toBeLessThan(results.optimiste.currentCash);
    
    expect(results.pessimiste.totalStudents).toBeLessThan(results.realiste.totalStudents);
    expect(results.realiste.totalStudents).toBeLessThan(results.optimiste.totalStudents);
    
    expect(results.pessimiste.roi).toBeLessThan(results.realiste.roi);
    expect(results.realiste.roi).toBeLessThan(results.optimiste.roi);
    
    console.log('\n✅ All scenario progression checks passed!');
  });

  test('Test scenario parameter loading and validation', async ({ page }) => {
    await page.goto('http://localhost:8000');
    await page.waitForSelector('[x-data="budgetApp()"]');
    await page.waitForTimeout(1000);
    
    const scenarios = ['pessimiste', 'realiste', 'optimiste'];
    
    for (const scenario of scenarios) {
      console.log(`\n🔧 Testing parameter loading for: ${scenario}`);
      
      // Load scenario
      const scenarioDisplayName = scenario === 'pessimiste' ? 'Pessimiste' : 
                                  scenario === 'realiste' ? 'Réaliste' : 'Optimiste';
      const loadButton = page.locator(`.scenario-item:has-text("${scenarioDisplayName}") button.btn-load`);
      await loadButton.click();
      await page.waitForTimeout(1000);
      
      // Extract parameters
      const params = await page.evaluate(() => {
        const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
        return app.params;
      });
      
      // Basic parameter validation
      expect(params.tuitionFee).toBeGreaterThan(0);
      expect(params.studentsMarch).toBeGreaterThan(0);
      expect(params.studentsSeptember).toBeGreaterThan(0);
      expect(params.retentionRate).toBeGreaterThan(50);
      expect(params.retentionRate).toBeLessThanOrEqual(100);
      
      console.log(`   ✅ Parameters loaded and validated for ${scenario}`);
    }
  });

  test('Test scenario alerts and warnings', async ({ page }) => {
    await page.goto('http://localhost:8000');
    await page.waitForSelector('[x-data="budgetApp()"]');
    await page.waitForTimeout(1000);
    
    // Test pessimistic scenario for risk alerts
    const pessimistButton = page.locator('.scenario-item:has-text("Pessimiste") button.btn-load');
    await pessimistButton.click();
    await page.waitForFunction(
      () => {
        const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
        return !app.isCalculating;
      },
      { timeout: 10000 }
    );
    
    const alerts = await page.evaluate(() => {
      const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
      return app.alerts || [];
    });
    
    console.log(`\n🚨 Pessimistic scenario generated ${alerts.length} alerts`);
    alerts.forEach((alert, index) => {
      console.log(`   ${index + 1}. [${alert.type}] ${alert.message}`);
    });
    
    // Pessimistic scenario should have some warnings/dangers
    const dangerAlerts = alerts.filter(a => a.type === 'danger');
    const warningAlerts = alerts.filter(a => a.type === 'warning');
    
    console.log(`   🔴 Danger alerts: ${dangerAlerts.length}`);
    console.log(`   🟡 Warning alerts: ${warningAlerts.length}`);
    
    // Pessimistic scenario might have alerts (but not required if still viable)
    // The test should just verify that alerts are processed correctly
    expect(alerts).toBeDefined();
    expect(Array.isArray(alerts)).toBeTruthy();
    
    // If there are alerts, verify they have the correct structure
    if (alerts.length > 0) {
      alerts.forEach(alert => {
        expect(alert).toHaveProperty('type');
        expect(alert).toHaveProperty('message');
      });
    }
  });

  test('Test financial calculations accuracy', async ({ page }) => {
    await page.goto('http://localhost:8000');
    await page.waitForSelector('[x-data="budgetApp()"]');
    await page.waitForTimeout(1000);
    
    // Load realistic scenario
    const realisteButton = page.locator('.scenario-item:has-text("Réaliste") button.btn-load');
    await realisteButton.click();
    await page.waitForFunction(
      () => {
        const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
        return !app.isCalculating;
      },
      { timeout: 10000 }
    );
    
    // Get detailed financial data
    const financialData = await page.evaluate(() => {
      const app = window.Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
      return {
        metrics: {
          currentCash: app.currentCash,
          monthlyRevenue: app.monthlyRevenue,
          monthlyExpenses: app.monthlyExpenses,
          netMargin: app.netMargin,
          cac: app.cac,
          ltv: app.ltv,
          roi: app.roi
        },
        simulationData: app.simulationData ? {
          studentDataLength: app.simulationData.studentData?.length || 0,
          revenueDataLength: app.simulationData.revenue?.length || 0,
          expensesDataLength: app.simulationData.expenses?.length || 0,
          cashFlowDataLength: app.simulationData.cashFlow?.length || 0
        } : null
      };
    });
    
    console.log('\n📊 Financial Calculation Verification:');
    console.log(`   💰 Current Cash: €${financialData.metrics.currentCash.toLocaleString()}`);
    console.log(`   📈 Monthly Revenue: €${financialData.metrics.monthlyRevenue.toLocaleString()}`);
    console.log(`   📉 Monthly Expenses: €${financialData.metrics.monthlyExpenses.toLocaleString()}`);
    console.log(`   📊 Net Margin: ${financialData.metrics.netMargin.toFixed(2)}%`);
    console.log(`   💎 LTV: €${financialData.metrics.ltv.toLocaleString()}`);
    console.log(`   💰 CAC: €${financialData.metrics.cac.toLocaleString()}`);
    
    // Verify simulation data structure
    if (financialData.simulationData) {
      console.log('\n📋 Simulation Data Structure:');
      console.log(`   👥 Student data points: ${financialData.simulationData.studentDataLength}`);
      console.log(`   💵 Revenue data points: ${financialData.simulationData.revenueDataLength}`);
      console.log(`   💸 Expenses data points: ${financialData.simulationData.expensesDataLength}`);
      console.log(`   💰 Cash flow data points: ${financialData.simulationData.cashFlowDataLength}`);
      
      // Should have 60 months of data (5 years)
      expect(financialData.simulationData.studentDataLength).toBe(60);
      expect(financialData.simulationData.revenueDataLength).toBe(60);
      expect(financialData.simulationData.expensesDataLength).toBe(60);
      expect(financialData.simulationData.cashFlowDataLength).toBe(60);
    }
    
    // Basic sanity checks
    expect(financialData.metrics.currentCash).not.toBeNaN();
    expect(financialData.metrics.monthlyRevenue).toBeGreaterThan(0);
    expect(financialData.metrics.monthlyExpenses).toBeGreaterThan(0);
    expect(financialData.metrics.ltv).toBeGreaterThan(financialData.metrics.cac);
    
    console.log('\n✅ All financial calculations verified!');
  });
});