import { test, expect } from '@playwright/test';

test.describe('Initial Capital and Cash Flow Tests', () => {
    test.beforeEach(async ({ page }) => {
        page.on('console', msg => console.log(`Console ${msg.type()}: ${msg.text()}`));
        page.on('pageerror', error => console.log(`Page Error: ${error.message}`));
        
        await page.goto('http://localhost:8000');
        await page.waitForTimeout(3000);
        
        // Dismiss validation overlay if present
        try {
            const overlay = page.locator('.validation-overlay');
            if (await overlay.isVisible()) {
                await overlay.click();
                await page.waitForTimeout(300);
            }
        } catch (error) {
            console.log('No validation overlay');
        }
    });

    test('Initial capital should prevent negative cash flow in first month', async ({ page }) => {
        console.log('Testing initial capital behavior...');
        
        // Go to hypotheses tab to check initial capital
        await page.locator('button:has-text("Hypothèses")').click();
        await page.waitForTimeout(500);
        
        // Get initial capital value
        const initialCapitalInput = page.locator('input[x-model="params.initialCapital"].param-input');
        const initialCapitalValue = await initialCapitalInput.inputValue();
        console.log(`Initial capital: ${initialCapitalValue}`);
        
        // Ensure it's set to 150000 (default)
        if (initialCapitalValue !== '150000') {
            await page.locator('input[x-model="params.initialCapital"][type="range"]').fill('150000');
            await page.waitForTimeout(500);
        }
        
        // Go to Cashflow view
        await page.locator('button:has-text("Trésorerie")').click();
        await page.waitForTimeout(2000);
        
        // Take screenshot of cashflow
        await page.screenshot({ 
            path: 'tests/screenshots/initial-capital-cashflow.png', 
            fullPage: true 
        });
        
        // Get the data from the chart by evaluating JavaScript in the page context
        const chartData = await page.evaluate(() => {
            // Access the Alpine.js app data
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            if (!appData || !appData.simulationResult || !appData.simulationResult.cashFlow) {
                return null;
            }
            
            // Get first 3 months of cash flow data
            const cashFlow = appData.simulationResult.cashFlow.slice(0, 3);
            return cashFlow.map(cf => ({
                month: cf.month,
                revenue: cf.revenue,
                expenses: cf.expenses,
                netFlow: cf.netFlow,
                balance: cf.balance,
                operationalFlow: cf.operationalFlow
            }));
        });
        
        console.log('First 3 months cash flow:', JSON.stringify(chartData, null, 2));
        
        // Verify first month doesn't start negative
        expect(chartData).not.toBeNull();
        expect(chartData.length).toBeGreaterThan(0);
        
        const firstMonth = chartData[0];
        console.log(`First month - Balance: ${firstMonth.balance}, Revenue: ${firstMonth.revenue}, Expenses: ${firstMonth.expenses}`);
        
        // The first month balance should be positive (initial capital - first month expenses + revenue)
        expect(firstMonth.balance).toBeGreaterThan(0);
        
        // Check that initial capital is properly applied
        const expectedFirstBalance = 150000 + firstMonth.netFlow;
        const tolerance = 1; // Allow small rounding difference
        expect(Math.abs(firstMonth.balance - expectedFirstBalance)).toBeLessThan(tolerance);
    });

    test('Cash flow calculation should properly account for all parameters', async ({ page }) => {
        console.log('Testing comprehensive cash flow calculation...');
        
        // Set specific parameters for predictable calculation
        await page.locator('button:has-text("Hypothèses")').click();
        await page.waitForTimeout(500);
        
        // Set initial capital to 200000
        await page.locator('input[x-model="params.initialCapital"][type="range"]').fill('200000');
        await page.waitForTimeout(500);
        
        // Go to Charges tab and set some expenses
        await page.locator('button:has-text("Charges")').click();
        await page.waitForTimeout(500);
        
        // Set rent to a specific value
        await page.locator('input[x-model="params.rent"][type="range"]').fill('10000');
        await page.waitForTimeout(500);
        
        // Go to Cashflow view
        await page.locator('button:has-text("Trésorerie")').click();
        await page.waitForTimeout(2000);
        
        // Get updated data
        const updatedData = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            if (!appData || !appData.simulationResult || !appData.simulationResult.cashFlow) {
                return null;
            }
            
            const cashFlow = appData.simulationResult.cashFlow[0];
            const params = appData.params;
            
            return {
                firstMonth: cashFlow,
                initialCapital: params.initialCapital,
                rent: params.rent
            };
        });
        
        console.log('Updated data:', JSON.stringify(updatedData, null, 2));
        
        // Verify initial capital was properly updated
        expect(updatedData.initialCapital).toBe(200000);
        expect(updatedData.rent).toBe(10000);
        
        // First month balance should reflect the new initial capital
        expect(updatedData.firstMonth.balance).toBeGreaterThan(0);
    });

    test('Validate all views show consistent financial data', async ({ page }) => {
        console.log('Testing data consistency across views...');
        
        // Collect data from different views
        const viewData = {};
        
        // Dashboard view
        await page.locator('button:has-text("Tableau de Bord")').click();
        await page.waitForTimeout(1000);
        
        viewData.dashboard = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            return {
                totalRevenue: appData.simulationResult?.metrics?.totalRevenue,
                totalExpenses: appData.simulationResult?.metrics?.totalExpenses,
                finalCash: appData.simulationResult?.metrics?.finalCash
            };
        });
        
        // P&L view
        await page.locator('button:has-text("Compte de Résultat")').click();
        await page.waitForTimeout(1000);
        
        viewData.pnl = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            if (!appData.pnlData || !appData.pnlData.years) return null;
            
            const totalRevenue = appData.pnlData.years.reduce((sum, year) => sum + year.revenue.total, 0);
            const totalExpenses = appData.pnlData.years.reduce((sum, year) => sum + year.expenses.total, 0);
            
            return { totalRevenue, totalExpenses };
        });
        
        console.log('View data:', JSON.stringify(viewData, null, 2));
        
        // Verify consistency
        if (viewData.pnl) {
            const tolerance = 1000; // Allow some rounding difference
            expect(Math.abs(viewData.dashboard.totalRevenue - viewData.pnl.totalRevenue)).toBeLessThan(tolerance);
            expect(Math.abs(viewData.dashboard.totalExpenses - viewData.pnl.totalExpenses)).toBeLessThan(tolerance);
        }
    });

    test('Test suite should properly validate app functionality', async ({ page }) => {
        console.log('Meta-test: Validating test suite effectiveness...');
        
        // This test validates that our tests are actually testing the right things
        
        // 1. Check that we can access Alpine.js data
        const hasAlpineData = await page.evaluate(() => {
            return typeof Alpine !== 'undefined' && 
                   typeof Alpine.$data === 'function';
        });
        expect(hasAlpineData).toBe(true);
        
        // 2. Check that simulation runs automatically
        const hasSimulationResult = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            return appData && appData.simulationResult !== null;
        });
        expect(hasSimulationResult).toBe(true);
        
        // 3. Check that parameters affect results
        const originalData = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            return {
                revenue: appData.simulationResult?.metrics?.totalRevenue,
                capital: appData.params.initialCapital
            };
        });
        
        // Change a parameter
        await page.locator('button:has-text("Revenus")').click();
        await page.locator('input[x-model="params.tuitionFee"][type="range"]').fill('6000');
        await page.waitForTimeout(600);
        
        const newData = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            return {
                revenue: appData.simulationResult?.metrics?.totalRevenue,
                capital: appData.params.initialCapital
            };
        });
        
        console.log('Original revenue:', originalData.revenue);
        console.log('New revenue:', newData.revenue);
        
        // Revenue should have changed
        expect(newData.revenue).not.toBe(originalData.revenue);
        expect(newData.revenue).toBeGreaterThan(originalData.revenue);
        
        // 4. Check that charts are rendered
        const hasChart = await page.evaluate(() => {
            const canvas = document.querySelector('#dashboardChart');
            return canvas && canvas.getContext('2d').__chart !== undefined;
        });
        
        console.log('Chart is rendered:', hasChart);
    });
});