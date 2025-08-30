# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Start Application
```bash
./start.sh                 # Start server and open browser at http://localhost:8000
./start.sh --port 9000      # Start on custom port
./start.sh --status         # Check if server is running
./start.sh --stop           # Stop the server
./start.sh --logs           # View server logs
```

**IMPORTANT:** Always start the application with browser access (default mode) - never use --no-browser flag. Visual testing is essential for this frontend application.

### Testing
```bash
npx playwright test                                  # Run all tests
npx playwright test tests/screenshot-test.spec.js   # Run visual tests only
npx playwright show-report                          # View test results with screenshots
```

**CRITICAL TESTING REQUIREMENTS:**
- Always use Playwright tests with visual screenshots to verify UI changes
- Screenshots capture the actual behavior of all 6 views (Dashboard, Cashflow, P&L, Students, Sensitivity, Ratios)
- Never make frontend changes without running screenshot tests first
- Use `npx playwright show-report` to review visual regression tests
- The package.json only includes placeholder test script. All testing is done through Playwright.

## Architecture Overview

### Core Application Structure

This is a **client-side financial simulation application** for modeling an IT school's 5-year budget (2026-2031). Built with Alpine.js, it provides real-time parameter adjustments and financial projections.

#### Key Components:

1. **app.js** - Main Alpine.js application with reactive data binding
   - Manages 25+ financial parameters with 300ms debounced updates
   - Coordinates between different views and chart updates
   - Handles preset loading and import/export functionality

2. **models/** directory contains the financial calculation engine:
   - **financial.js** - Core FinancialModel class with student evolution, revenue/expense calculations, and cash flow projections
   - **simulation.js** - SimulationEngine class with sensitivity analysis and Monte Carlo simulations
   - **taxes.js** - TaxCalculator class handling French tax system (IS, charges sociales, CFE)

3. **utils/** directory contains helper modules:
   - **charts.js** - ChartManager class for Chart.js visualizations across 6 different views
   - **export.js** - ExportManager class for JSON/PDF import/export functionality

### Data Flow Architecture

The application follows this reactive data flow:
1. User changes parameters → Alpine.js reactivity triggers
2. Debounced update (300ms) → runSimulation() called
3. SimulationEngine creates FinancialModel → runs complete 60-month simulation
4. Results update Alpine.js state → triggers chart updates for active view
5. Metrics, alerts, and visualizations automatically refresh

### View System

6 main views with specialized functionality:
- **Dashboard** - KPI overview with financial metrics
- **Cashflow** - Treasury projections with zoom controls (year/semester/month)
- **P&L** - Profit & Loss table with chart visualization
- **Students** - Enrollment evolution and capacity analysis
- **Sensitivity** - Variable impact analysis with Monte Carlo simulation
- **Ratios** - Financial ratios and business intelligence metrics

## Important Implementation Notes

### Parameter Management
- All 25+ parameters are stored in `app.params` object
- Changes trigger reactive updates through Alpine.js `$watch`
- Parameters are grouped into 4 categories: Revenus, Charges, Hypothèses, Fiscalité

### Performance Considerations
- **Debounced updates**: 300ms delay prevents excessive recalculations during slider adjustments
- **Lazy chart rendering**: Only the active view's chart is updated
- **Loading states**: `isCalculating` flag shows spinner during complex calculations

### French Localization
- Day.js configured for French locale
- Currency formatting in EUR with French number formatting
- All UI text and business logic assumes French tax/education system

### Testing Strategy
The Playwright test suite covers:
- **Reactivity testing** - Parameter changes trigger chart updates
- **View navigation** - All 6 views render without errors  
- **Scenario loading** - Preset scenarios (pessimiste, realiste, optimiste) work correctly
- **Screenshot testing** - Visual regression testing for UI consistency

### Development Workflow
1. Start server with `./start.sh`
2. Make changes to source files
3. Browser auto-refreshes (manual refresh needed)
4. Run tests with `npx playwright test` to verify functionality
5. Use browser dev tools for debugging - app logs calculation errors to console

### Key Technical Constraints
- **No build process** - Pure client-side JavaScript with CDN dependencies
- **No package manager scripts** - Everything managed through `start.sh` script  
- **Alpine.js reactive patterns** - State changes must work with Alpine's reactivity system
- **Chart.js integration** - Charts must be properly destroyed/recreated when switching views