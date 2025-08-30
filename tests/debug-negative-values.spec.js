import { test, expect } from '@playwright/test';

test.describe('Debug Negative Values Issue', () => {
    test('Investigate negative chart values with 150k initial capital', async ({ page }) => {
        page.on('console', msg => {
            if (msg.type() === 'log') {
                console.log(`Browser: ${msg.text()}`);
            }
        });
        
        // Add custom logging to the page
        await page.addInitScript(() => {
            window.debugCashFlow = true;
        });
        
        await page.goto('http://localhost:8000');
        await page.waitForTimeout(3000);
        
        // Inject debugging code
        await page.evaluate(() => {
            console.log('=== DEBUGGING CASH FLOW ISSUE ===');
            
            // Wait for Alpine to be ready
            if (typeof Alpine === 'undefined') {
                console.error('Alpine not loaded');
                return;
            }
            
            const appElement = document.querySelector('[x-data="budgetApp()"]');
            if (!appElement) {
                console.error('App element not found');
                return;
            }
            
            const appData = Alpine.$data(appElement);
            
            console.log('Initial Capital:', appData.params.initialCapital);
            console.log('Has Loan:', appData.params.hasLoan);
            console.log('Loan Amount:', appData.params.loanAmount);
            console.log('Loan Start Month:', appData.params.loanStartMonth);
            
            // Log first month expenses
            if (appData.simulationData && appData.simulationData.expenses) {
                const firstMonthExpenses = appData.simulationData.expenses[0];
                console.log('First Month Expenses:', JSON.stringify(firstMonthExpenses, null, 2));
                
                // Calculate total first month expenses
                const totalExpenses = firstMonthExpenses.totalWithFinancing || 
                                    firstMonthExpenses.totalWithTaxes || 
                                    firstMonthExpenses.total;
                console.log('Total First Month Expenses:', totalExpenses);
            }
            
            // Log first month revenue
            if (appData.simulationData && appData.simulationData.revenue) {
                const firstMonthRevenue = appData.simulationData.revenue[0];
                console.log('First Month Revenue:', JSON.stringify(firstMonthRevenue, null, 2));
            }
            
            // Log cash flow
            if (appData.simulationData && appData.simulationData.cashFlow) {
                const firstThreeMonths = appData.simulationData.cashFlow.slice(0, 3);
                console.log('First 3 Months Cash Flow:');
                firstThreeMonths.forEach((month, idx) => {
                    console.log(`Month ${idx + 1}:`, {
                        month: month.month,
                        revenue: month.revenue,
                        expenses: month.expenses,
                        netFlow: month.netFlow,
                        balance: month.balance,
                        operationalFlow: month.operationalFlow,
                        financingFlow: month.financingFlow
                    });
                });
                
                // Check for negative balance in first month
                if (firstThreeMonths[0].balance < 0) {
                    console.error('❌ NEGATIVE BALANCE IN FIRST MONTH:', firstThreeMonths[0].balance);
                    console.log('Breakdown:');
                    console.log('  Initial Capital:', appData.params.initialCapital);
                    console.log('  + Revenue:', firstThreeMonths[0].revenue);
                    console.log('  - Expenses:', firstThreeMonths[0].expenses);
                    console.log('  + Financing Flow:', firstThreeMonths[0].financingFlow);
                    console.log('  = Net Flow:', firstThreeMonths[0].netFlow);
                    console.log('  = Balance:', firstThreeMonths[0].balance);
                }
            }
            
            // Log financing data
            if (appData.simulationData && appData.simulationData.financing) {
                const firstMonthFinancing = appData.simulationData.financing[0];
                console.log('First Month Financing:', JSON.stringify(firstMonthFinancing, null, 2));
            }
            
            return appData;
        });
        
        // Now set initial capital to 150k and see what happens
        console.log('\n=== Setting Initial Capital to 150k ===');
        await page.locator('button:has-text("Hypothèses")').click();
        await page.waitForTimeout(500);
        
        await page.locator('input[x-model="params.initialCapital"][type="range"]').fill('150000');
        await page.waitForTimeout(1000);
        
        // Re-run the debugging
        const result = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            
            console.log('\n=== AFTER SETTING TO 150k ===');
            console.log('Initial Capital:', appData.params.initialCapital);
            
            if (appData.simulationData && appData.simulationData.cashFlow) {
                const firstMonth = appData.simulationData.cashFlow[0];
                console.log('First Month After Update:');
                console.log('  Balance:', firstMonth.balance);
                console.log('  Revenue:', firstMonth.revenue);
                console.log('  Expenses:', firstMonth.expenses);
                console.log('  Net Flow:', firstMonth.netFlow);
                
                return {
                    initialCapital: appData.params.initialCapital,
                    firstMonthBalance: firstMonth.balance,
                    isNegative: firstMonth.balance < 0
                };
            }
            return null;
        });
        
        console.log('Test Result:', result);
        
        // Take screenshot of cashflow
        await page.locator('button:has-text("Trésorerie")').click();
        await page.waitForTimeout(2000);
        await page.screenshot({ 
            path: 'tests/screenshots/debug-cashflow-150k.png', 
            fullPage: true 
        });
        
        // Assert that with 150k initial capital, first month should not be negative
        if (result) {
            expect(result.firstMonthBalance).toBeGreaterThanOrEqual(0);
        }
    });
    
    test('Test default parameters scenario', async ({ page }) => {
        page.on('console', msg => console.log(`Browser: ${msg.text()}`));
        
        await page.goto('http://localhost:8000');
        await page.waitForTimeout(3000);
        
        // Get default state
        const defaultState = await page.evaluate(() => {
            const appData = Alpine.$data(document.querySelector('[x-data="budgetApp()"]'));
            
            return {
                params: {
                    initialCapital: appData.params.initialCapital,
                    hasLoan: appData.params.hasLoan,
                    loanAmount: appData.params.loanAmount,
                    loanStartMonth: appData.params.loanStartMonth,
                    rent: appData.params.rent,
                    permanentTeachers: appData.params.permanentTeachers,
                    teacherSalary: appData.params.teacherSalary,
                    adminStaff: appData.params.adminStaff,
                    adminSalary: appData.params.adminSalary,
                    studentsMarch: appData.params.studentsMarch,
                    studentsSeptember: appData.params.studentsSeptember,
                    tuitionFee: appData.params.tuitionFee
                },
                firstMonth: appData.simulationData?.cashFlow?.[0],
                metrics: appData.simulationData?.metrics
            };
        });
        
        console.log('Default State:', JSON.stringify(defaultState, null, 2));
        
        // Check if the issue is with default parameters
        if (defaultState.firstMonth) {
            console.log('\nFirst Month Analysis:');
            console.log('Balance:', defaultState.firstMonth.balance);
            console.log('Is Negative?', defaultState.firstMonth.balance < 0);
            
            if (defaultState.firstMonth.balance < 0) {
                console.log('\n❌ ISSUE FOUND: Default parameters lead to negative first month balance');
                console.log('Initial Capital:', defaultState.params.initialCapital);
                console.log('First Month Expenses:', defaultState.firstMonth.expenses);
                console.log('First Month Revenue:', defaultState.firstMonth.revenue);
            }
        }
        
        // Take screenshot of default state
        await page.locator('button:has-text("Trésorerie")').click();
        await page.waitForTimeout(2000);
        await page.screenshot({ 
            path: 'tests/screenshots/debug-default-cashflow.png', 
            fullPage: true 
        });
    });
});