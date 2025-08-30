import { test, expect } from '@playwright/test';

test.describe('Break-Even Calculations', () => {
    test('should display all four break-even metrics', async ({ page }) => {
        // Navigate to the application
        await page.goto('http://localhost:8000');
        
        // Wait for the app to initialize
        await page.waitForTimeout(2000);
        
        // Check that the break-even analysis section exists
        const breakEvenSection = await page.locator('h4:has-text("Analyse Points Morts")');
        await expect(breakEvenSection).toBeVisible();
        
        // Check that all four metrics are displayed
        await expect(page.locator('text=Trésorerie:')).toBeVisible();
        await expect(page.locator('text=Opérationnel:')).toBeVisible();
        await expect(page.locator('text=Nb Étudiants:')).toBeVisible();
        await expect(page.locator('text=Durable:')).toBeVisible();
        
        // Get the student break-even value
        const studentBreakEven = await page.locator('text=Nb Étudiants:').locator('..').locator('span').textContent();
        console.log('Student Break-Even:', studentBreakEven);
        
        // Verify it's a number greater than 0
        const studentNumber = parseInt(studentBreakEven);
        expect(studentNumber).toBeGreaterThan(0);
        
        // Take a screenshot of the break-even section
        await page.locator('[x-tooltip="\'breakEvenPoint\'"]').screenshot({ 
            path: 'test-results/breakeven-section.png' 
        });
        
        console.log('✓ All break-even metrics are displayed correctly');
    });
    
    test('should update break-even when parameters change', async ({ page }) => {
        await page.goto('http://localhost:8000');
        await page.waitForTimeout(2000);
        
        // Get initial student break-even value
        const initialValue = await page.locator('text=Nb Étudiants:').locator('..').locator('span').textContent();
        const initialNumber = parseInt(initialValue);
        
        // Change tuition fee (increase it)
        const tuitionSlider = await page.locator('#tuitionFee');
        await tuitionSlider.fill('7000');
        
        // Wait for recalculation
        await page.waitForTimeout(1500);
        
        // Get new student break-even value
        const newValue = await page.locator('text=Nb Étudiants:').locator('..').locator('span').textContent();
        const newNumber = parseInt(newValue);
        
        console.log(`Student break-even changed from ${initialNumber} to ${newNumber} after tuition increase`);
        
        // With higher tuition, fewer students are needed to break even
        expect(newNumber).toBeLessThan(initialNumber);
        
        console.log('✓ Break-even calculations update correctly with parameter changes');
    });
});