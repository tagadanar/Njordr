import { test, expect } from '@playwright/test';

test.describe('Budget 101 - Tooltips System Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:8000');
    
    // Wait for Alpine.js and tooltips to initialize
    await page.waitForTimeout(3000);
    
    // Verify tooltip manager is loaded
    const tooltipManager = await page.evaluate(() => !!window.tooltipManager);
    expect(tooltipManager).toBeTruthy();
  });

  test('Tooltips show on parameter hover with correct content', async ({ page }) => {
    console.log('Testing parameter tooltips...');
    
    // Test tuition fee tooltip
    const tuitionInput = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await tuitionInput.hover();
    
    // Wait for tooltip to appear
    await page.waitForTimeout(500);
    
    // Check tooltip is visible and has correct content
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    
    // Verify tooltip contains expected content
    await expect(tooltip).toContainText('Frais de scolarité');
    await expect(tooltip).toContainText('FORMULE');
    await expect(tooltip).toContainText('CA Semestriel');
    await expect(tooltip).toContainText('IMPACT');
    await expect(tooltip).toContainText('EXEMPLE');
    
    // Move away to hide tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(300);
    await expect(tooltip).toBeHidden();
  });

  test('Dashboard KPI tooltips work correctly', async ({ page }) => {
    console.log('Testing dashboard KPI tooltips...');
    
    // Navigate to dashboard view
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(1000);
    
    // Test cash flow KPI tooltip
    const cashKPI = page.locator('.kpi-card').filter({ hasText: 'Trésorerie Actuelle' });
    await cashKPI.hover();
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Trésorerie Actuelle');
    await expect(tooltip).toContainText('Capital initial');
    
    // Test students KPI tooltip
    await page.locator('body').hover(); // Clear previous tooltip
    await page.waitForTimeout(300);
    
    const studentsKPI = page.locator('.kpi-card').filter({ hasText: 'Nombre d\'Étudiants' });
    await studentsKPI.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Nombre d\'Étudiants');
    await expect(tooltip).toContainText('rétention appliquée');
  });

  test('Tooltips work across all parameter tabs', async ({ page }) => {
    console.log('Testing tooltips across all tabs...');
    
    const tabs = ['Revenus', 'Charges', 'Hypothèses', 'Fiscalité'];
    
    for (const tabName of tabs) {
      console.log(`Testing ${tabName} tab tooltips...`);
      
      // Click on tab
      await page.locator(`button:has-text("${tabName}")`).click();
      await page.waitForTimeout(500);
      
      // Find first param-group in this tab
      const paramGroup = page.locator('.tab-panel').filter({ hasText: tabName }).locator('.param-group').first();
      const label = paramGroup.locator('label').first();
      
      // Hover over the label
      await label.hover();
      await page.waitForTimeout(500);
      
      // Check tooltip appears
      const tooltip = page.locator('#global-tooltip');
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toContainText('FORMULE');
      
      // Clear hover
      await page.locator('body').hover();
      await page.waitForTimeout(300);
    }
  });

  test('Tooltips are responsive on mobile viewport', async ({ page }) => {
    console.log('Testing mobile responsiveness...');
    
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Test parameter tooltip on mobile
    await page.locator('button:has-text("Revenus")').click();
    await page.waitForTimeout(500);
    
    const tuitionLabel = page.locator('label').filter({ hasText: 'Frais de scolarité' });
    await tuitionLabel.tap(); // Use tap instead of hover for mobile
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    
    // Check mobile-specific styling
    const tooltipWidth = await tooltip.evaluate(el => el.offsetWidth);
    expect(tooltipWidth).toBeLessThan(300); // Should be smaller on mobile
    
    // Wait for auto-hide on mobile
    await page.waitForTimeout(3500);
    await expect(tooltip).toBeHidden();
  });

  test('Multiple tooltips don\'t interfere with each other', async ({ page }) => {
    console.log('Testing tooltip interference...');
    
    const tooltip = page.locator('#global-tooltip');
    
    // Hover first element
    const firstInput = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await firstInput.hover();
    await page.waitForTimeout(500);
    await expect(tooltip).toContainText('Frais de scolarité');
    
    // Quickly hover second element
    const secondInput = page.locator('input[x-model="params.studentsMarch"][type="range"]');
    await secondInput.hover();
    await page.waitForTimeout(500);
    await expect(tooltip).toContainText('Étudiants recrutés (Mars)');
    await expect(tooltip).not.toContainText('Frais de scolarité');
    
    // Move away - tooltip should disappear
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    await expect(tooltip).toBeHidden();
  });

  test('Tooltip positioning adapts to viewport edges', async ({ page }) => {
    console.log('Testing tooltip positioning...');
    
    // Test tooltip near right edge
    await page.setViewportSize({ width: 800, height: 600 });
    
    // Navigate to fiscalité tab (rightmost elements)
    await page.locator('button:has-text("Fiscalité")').click();
    await page.waitForTimeout(500);
    
    const cfeInput = page.locator('input[x-model="params.cfe"][type="range"]');
    await cfeInput.hover();
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    
    // Check tooltip doesn't overflow viewport
    const tooltipRect = await tooltip.boundingBox();
    expect(tooltipRect.x + tooltipRect.width).toBeLessThan(800);
  });

  test('Tooltips have visual indicators', async ({ page }) => {
    console.log('Testing visual indicators...');
    
    // Check that elements with tooltips have indicator dots
    const elementsWithTooltips = page.locator('[x-tooltip]');
    const count = await elementsWithTooltips.count();
    expect(count).toBeGreaterThan(50); // Should have many tooltip elements
    
    // Check CSS indicator is applied
    const firstElement = elementsWithTooltips.first();
    const hasIndicator = await firstElement.evaluate(el => {
      const styles = window.getComputedStyle(el, '::after');
      return styles.content !== 'none';
    });
    expect(hasIndicator).toBeTruthy();
  });

  test('Tooltips include delayed payment explanations for affected revenue variables', async ({ page }) => {
    console.log('Testing delayed payment explanations in tooltips...');
    
    // Test tuitionFee tooltip includes delayed payment explanation
    const tuitionInput = page.locator('input[x-model="params.tuitionFee"][type="range"]');
    await tuitionInput.hover();
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('80% encaissé le mois même');
    await expect(tooltip).toContainText('besoin en fonds de roulement');
    
    // Clear tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Test apprenticeTuitionFee tooltip
    const apprenticeInput = page.locator('input[x-model="params.apprenticeTuitionFee"][type="range"]');
    await apprenticeInput.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('entreprises payant pour leurs apprentis');
    await expect(tooltip).toContainText('30-60 jours');
    
    // Clear tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Test studentsMarch tooltip
    const marchInput = page.locator('input[x-model="params.studentsMarch"][type="range"]');
    await marchInput.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('frais de scolarité collectés en Mars');
    await expect(tooltip).toContainText('étalé sur avril');
    
    // Clear tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Test studentsSeptember tooltip
    const septInput = page.locator('input[x-model="params.studentsSeptember"][type="range"]');
    await septInput.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('pic de revenus annuel');
    await expect(tooltip).toContainText('tensions de trésorerie importantes en octobre-novembre');
    
    console.log('✅ All revenue parameter tooltips include delayed payment explanations');
  });

  test('Dashboard metrics tooltips include delayed payment impact explanations', async ({ page }) => {
    console.log('Testing delayed payment explanations in dashboard metrics...');
    
    // Navigate to dashboard
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(1000);
    
    // Test currentCash tooltip
    const cashKPI = page.locator('.kpi-card').filter({ hasText: 'Trésorerie Actuelle' });
    await cashKPI.hover();
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('trésorerie actuelle reflète directement');
    await expect(tooltip).toContainText('30j=40% différé, 60j=60% différé');
    
    // Clear tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Test monthlyRevenue tooltip
    const revenueKPI = page.locator('.kpi-card').filter({ hasText: 'Revenus Mensuels' });
    await revenueKPI.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('montants FACTURÉS');
    await expect(tooltip).toContainText('ENCAISSEMENT réel dépend');
    
    // Clear tooltip  
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Test annualRevenue tooltip
    const annualRevenueKPI = page.locator('.kpi-card').filter({ hasText: 'CA Annuel' });
    await annualRevenueKPI.hover();
    await page.waitForTimeout(500);
    
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('IMPACT DU DÉLAI DE PAIEMENT');
    await expect(tooltip).toContainText('chiffre d\'affaires FACTURÉ');
    await expect(tooltip).toContainText('besoin permanent de fonds de roulement');
    
    console.log('✅ All dashboard metrics tooltips include delayed payment explanations');
  });

  test('Payment delay parameter tooltip explains its impact on revenues', async ({ page }) => {
    console.log('Testing payment delay parameter tooltip...');
    
    // Navigate to Hypothèses tab
    await page.locator('button:has-text("Hypothèses")').click();
    await page.waitForTimeout(500);
    
    // Test paymentDelay tooltip
    const delayInput = page.locator('input[x-model="params.paymentDelay"][type="range"]');
    await delayInput.hover();
    await page.waitForTimeout(500);
    
    const tooltip = page.locator('#global-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Délai paiement');
    await expect(tooltip).toContainText('IMPACT SUR LES REVENUS');
    await expect(tooltip).toContainText('0 jour: encaissement immédiat à 100%');
    await expect(tooltip).toContainText('30 jours: 60% immédiat');
    await expect(tooltip).toContainText('60 jours: 40% immédiat');
    await expect(tooltip).toContainText('BFR de 108k€');
    
    console.log('✅ Payment delay parameter tooltip correctly explains revenue impact');
  });

  test('Take comprehensive tooltip screenshots', async ({ page }) => {
    console.log('Taking tooltip screenshots...');
    
    // Screenshot with parameter tooltip showing delayed payment explanation
    await page.locator('input[x-model="params.tuitionFee"][type="range"]').hover();
    await page.waitForTimeout(500);
    await page.screenshot({ 
      path: 'tests/screenshots/tooltip-parameter-with-delay.png', 
      fullPage: true 
    });
    
    // Clear tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    // Screenshot with dashboard KPI tooltip showing delayed payment impact
    await page.locator('button:has-text("Tableau de Bord")').click();
    await page.waitForTimeout(1000);
    
    const cashKPI = page.locator('.kpi-card').filter({ hasText: 'Trésorerie Actuelle' });
    await cashKPI.hover();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/tooltip-dashboard-kpi-with-delay.png', 
      fullPage: true 
    });
    
    // Clear tooltip and test paymentDelay parameter tooltip
    await page.locator('body').hover();
    await page.waitForTimeout(500);
    
    await page.locator('button:has-text("Hypothèses")').click();
    await page.waitForTimeout(500);
    
    const delayInput = page.locator('input[x-model="params.paymentDelay"][type="range"]');
    await delayInput.hover();
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: 'tests/screenshots/tooltip-payment-delay.png', 
      fullPage: true 
    });
    
    console.log('✅ Tooltip screenshots with delayed payment explanations captured successfully!');
  });
});