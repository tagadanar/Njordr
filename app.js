dayjs.locale('fr');

// Configuration Alpine.js pour tooltips
document.addEventListener('alpine:init', () => {
    Alpine.directive('tooltip', (el, { expression }, { evaluate }) => {
        let tooltipKey = evaluate(expression);
        
        const showTooltip = () => {
            if (window.tooltipManager && tooltipKey) {
                window.tooltipManager.showTooltip(tooltipKey, el);
            }
        };
        
        const hideTooltip = () => {
            if (window.tooltipManager) {
                window.tooltipManager.hideTooltip();
            }
        };
        
        // Check for tooltip data after DOM is ready and tooltipManager is initialized
        const checkAndAddClass = () => {
            if (window.tooltipManager && window.tooltipManager.tooltipData && window.tooltipManager.tooltipData[tooltipKey]) {
                el.classList.add('has-tooltip');
            }
        };
        
        // Delay check to ensure tooltipManager is initialized
        if (document.readyState === 'complete') {
            setTimeout(checkAndAddClass, 100);
        } else {
            window.addEventListener('load', () => setTimeout(checkAndAddClass, 100));
        }
        
        // Event listeners
        el.addEventListener('mouseenter', showTooltip);
        el.addEventListener('mouseleave', hideTooltip);
        el.addEventListener('focus', showTooltip);
        el.addEventListener('blur', hideTooltip);
        
        // Touch events pour mobile
        el.addEventListener('touchstart', (e) => {
            e.preventDefault();
            showTooltip();
            setTimeout(hideTooltip, 3000); // Auto-hide après 3s sur mobile
        });
        
        // Cleanup
        Alpine.bind(el, {
            '@destroy'() {
                el.removeEventListener('mouseenter', showTooltip);
                el.removeEventListener('mouseleave', hideTooltip);
                el.removeEventListener('focus', showTooltip);
                el.removeEventListener('blur', hideTooltip);
            }
        });
    });
});

function budgetApp() {
    return {
        activeTab: 'hypotheses',
        activeView: 'dashboard',
        zoomLevel: 'month',
        sensitivityVariable: 'tuitionFee',
        monteCarloResults: null,
        isUpdatingCharts: false,
        
        params: {
            tuitionFee: 4000,               // Semester tuition for years 1-2 (charged in September and March)
            apprenticeTuitionFee: 5000,     // Semester tuition for years 3-5 (apprenticeship period)
            studentsMarch: 15,
            studentsSeptember: 20,
            roomRental: 1000,
            apprenticeshipTax: 12000,
            
            // Additional Funding Sources
            cpfFundingRate: 15,                 // % of continuing education funded by CPF
            governmentSubsidyRate: 5,           // % of revenue from govt subsidies
            permanentTeachers: 2,
            teacherSalary: 3800,            // More realistic for qualified IT teachers in France
            adminStaff: 2,
            adminSalary: 2500,              // Realistic admin salary
            externalTeacherRate: 60,
            externalHours: 60,
            rent: 4000,
            rentFreeMonths: 6,
            itEquipment: 2000,
            softwareLicenses: 800,
            marketing: 2000,
            insurance: 700,
            supplies: 500,
            utilities: 700,
            
            // Regulatory Compliance Costs
            qualiopiInitialCost: 15000,        // One-time Qualiopi certification cost
            qualiopiAnnualCost: 8000,          // Annual Qualiopi maintenance cost
            auditCosts: 5000,                  // Annual audit and compliance costs
            qualityAssuranceCosts: 3000,       // Quality assurance investments
            legalComplianceCosts: 2000,        // Legal compliance and documentation
            
            // Asset Management & Depreciation
            depreciationMethod: 'straight-line', // straight-line, declining-balance
            itEquipmentLifespan: 3,            // IT equipment lifespan in years (standard in France)
            furnitureLifespan: 10,             // Furniture lifespan in years (standard in France)
            softwareLifespan: 3,               // Software licenses lifespan (3-5 years in France)
            enableAssetReplacement: true,      // Auto asset replacement planning
            assetReplacementBuffer: 0.1,       // 10% buffer for replacement costs
            
            // Financing Parameters
            loanAmount: 0,                     // Initial loan amount
            loanInterestRate: 4.5,             // Annual interest rate %
            loanTermMonths: 60,                // Loan term in months
            loanStartMonth: 0,                 // When to take the loan (0 = immediately)
            hasLoan: false,                    // Toggle loan financing
            
            // Alumni & Donations
            alumniDonationRate: 5,             // % of alumni who donate annually
            avgAlumniDonation: 500,            // Average donation amount per alumni
            majorDonorCount: 0,                // Number of major donors
            majorDonorAmount: 10000,           // Major donor contribution
            donationGrowthRate: 10,            // Annual growth in donations %
            
            // Grants & Subsidies
            grantApplications: 3,              // Number of grant applications per year
            grantSuccessRate: 30,              // % success rate for grants
            avgGrantAmount: 25000,             // Average grant size
            recurringGrants: 0,                // Number of recurring annual grants
            recurringGrantAmount: 15000,       // Recurring grant amount
            
            initialCapital: 100000,
            retentionRate: 85,             // Realistic for good French IT schools
            annualGrowth: 8,               // IT education is growing
            inflation: 2.5,
            paymentDelay: 30,              // Typical for French families paying school fees
            maxCapacity: 300,
            teacherRecruitmentInterval: 12,
            adminRecruitmentInterval: 12,
            socialCharges: 47,              // More realistic for French educational institutions (45-50%)
            reducedCorpTax: 15,
            normalCorpTax: 25,
            cfe: 2500
        },
        
        simulationData: null,
        chartManager: null,
        exportManager: null,
        simulationEngine: null,
        
        isCalculating: false,
        updateTimeout: null,
        chartRetryCount: 0,
        maxChartRetries: 3,
        
        // RECURSION PREVENTION SYSTEM
        simulationInProgress: false,
        recursionGuard: false,
        updateCounter: 0,
        maxUpdateCycles: 50,
        
        currentCash: null, // Will display "..." until simulation completes
        totalStudents: null,
        monthlyRevenue: null,
        monthlyExpenses: null,
        breakEvenPoint: 'Calcul en cours...',
        operationalBreakEven: 'Calcul en cours...',
        studentBreakEven: null,
        sustainableBreakEven: 'Calcul en cours...',
        netMargin: null,
        alerts: [],
        lastSuccessAlert: null, // Track success alert timing
        
        // Validation state
        validationErrors: [],
        validationWarnings: [],
        parameterValidation: {},
        showValidationDetails: false,
        
        // Scenario Comparison
        scenarioComparison: null,
        showComparison: false,
        comparisonData: null,
        savedScenarios: [],
        
        pnlData: [],
        
        // Advanced Analytics Data
        advancedKPIsData: [],
        depreciationData: [],
        threeWayCashFlowData: [],
        showAdvancedMetrics: false,
        
        // Scenario management (new system)
        savedScenarios: [],
        newScenarioName: '',
        showSaveScenarioInput: false,
        
        // Comparison system
        comparisonScenarioA: '',
        comparisonScenarioB: '',
        comparisonDataA: null,
        comparisonDataB: null,
        comparisonActiveTab: 'overview',
        comparisonLoading: false,
        comparisonCharts: {},
        comparisonSensitivityA: null,
        comparisonSensitivityB: null,
        timelineView: 'year1',
        fillRate: 0,
        cac: 0,
        ltv: 0,
        liquidityRatio: 0,
        debtRatio: 0,
        roi: 0,
        burnRate: 0,
        runway: 0,
        
        // Phase 1 - Multi-scenario comparison
        scenarios: {
            current: {
                name: 'Scénario Actuel',
                params: null,
                results: null,
                isActive: true
            },
            comparison1: {
                name: 'Scénario Comparatif 1',
                params: null,
                results: null,
                isActive: false
            },
            comparison2: {
                name: 'Scénario Comparatif 2', 
                params: null,
                results: null,
                isActive: false
            }
        },
        comparisonMode: false,
        activeScenario: 'current',
        
        // Phase 1 - Goal setting and tracking
        goals: {
            breakeven: {
                name: 'Seuil de Rentabilité',
                target: 24,
                unit: 'mois',
                type: 'timeline',
                current: null,
                achieved: false,
                description: 'Atteindre le seuil de rentabilité'
            },
            cashflowPositive: {
                name: 'Trésorerie Positive',
                target: 6,
                unit: 'mois consécutifs',
                type: 'sustained',
                current: null,
                achieved: false,
                description: 'Maintenir une trésorerie positive'
            },
            studentCapacity: {
                name: 'Taux de Remplissage',
                target: 80,
                unit: '%',
                type: 'percentage',
                current: null,
                achieved: false,
                description: 'Atteindre 80% de capacité étudiante'
            },
            monthlyProfit: {
                name: 'Bénéfice Mensuel',
                target: 25000,
                unit: '€',
                type: 'value',
                current: null,
                achieved: false,
                description: 'Générer 25k€ de bénéfice mensuel'
            }
        },
        showGoalsPanel: false,
        
        init() {
            // RECURSION PREVENTION: Prevent multiple initialization
            if (this.recursionGuard) {
                console.warn('Initialization already in progress - skipping duplicate init');
                return;
            }
            this.recursionGuard = true;
            
            // Cache detection and refresh mechanism
            this.initializeCacheDetection();
            
            // Expose app to window for debugging and testing
            window.app = this;
            
            // Clean up any malformed alerts on initialization
            this.cleanupAlerts();
            
            // Initialize services
            this.chartManager = new ChartManager();
            window.chartManager = this.chartManager; // Expose for testing
            this.exportManager = new ExportManager();
            this.validationService = new ValidationService();
            this.errorHandler = new ErrorHandler();
            this.financialService = new FinancialService();
            this.stateManager = new StateManager();
            this.scenarioManager = new ScenarioManager();
            
            // Set up service integrations
            this.setupServiceIntegrations();
            
            // Initialize scenario management (async - don't block app startup)
            this.initializeScenarioManagement().catch(console.error);
            
            // Set up global error handlers
            this.setupGlobalErrorHandlers();
            
            // Debounced parameter watching with validation
            this.$watch('params', (newParams, oldParams) => {
                // Skip updates during scenario loading to prevent race conditions
                if (this._scenarioLoadInProgress) {
                    console.log('⏭️ Skipping parameter update during scenario load');
                    return;
                }
                
                // Validate parameters on change
                this.validateParameters(newParams);
                
                // Schedule simulation update
                this.scheduleUpdate();
            }, { deep: true });
            
            // Watch view changes to ensure charts render
            this.$watch('activeView', () => {
                this.$nextTick(() => {
                    this.updateCharts();
                });
            });
            
            // Watch zoom level for cashflow chart
            this.$watch('zoomLevel', () => {
                if (this.activeView === 'cashflow' && this.simulationData) {
                    this.$nextTick(() => {
                        this.chartManager.createCashFlowChart('cashflowChart', this.simulationData, this.zoomLevel);
                    });
                }
            });
            
            // Initial calculation
            this.$nextTick(() => {
                // Clear recursion guard after init setup is complete
                this.recursionGuard = false;
                this.runSimulation();
            });
        },
        
        setupServiceIntegrations() {
            // Initialize state manager with current params
            this.stateManager.setState('params', this.params, { 
                silent: true, 
                addToHistory: false 
            });
            
            // Subscribe to state changes
            this.stateManager.subscribe((change) => {
                // RECURSION PREVENTION: Don't sync params back to Alpine - this causes infinite loops!
                // The StateManager should follow Alpine.js params, not the other way around
                // if (change.changes.params) {
                //     this.params = { ...change.changes.params };
                // }
                
                if (change.changes.simulationData) {
                    // Update Alpine simulation data
                    this.simulationData = change.changes.simulationData;
                    
                    // RECURSION PREVENTION: Only update metrics if not in recursion guard
                    if (!this.recursionGuard) {
                        this.updateMetrics();
                    }
                }
                
                if (change.changes.alerts) {
                    // Update Alpine alerts with filtering
                    const filteredAlerts = this.filterUsefulAlerts(change.changes.alerts);
                    this.alerts = filteredAlerts;
                    this.cleanupAlerts(); // Clean up any malformed alerts
                }
                
                // Update UI state
                if (change.changes.activeView) this.activeView = change.changes.activeView;
                if (change.changes.activeTab) this.activeTab = change.changes.activeTab;
                if (change.changes.zoomLevel) this.zoomLevel = change.changes.zoomLevel;
                if (change.changes.isCalculating !== undefined) this.isCalculating = change.changes.isCalculating;
            }, ['params', 'simulationData', 'alerts', 'activeView', 'activeTab', 'zoomLevel', 'isCalculating']);
            
            // Try to load saved state
            this.stateManager.loadState().then(loaded => {
                if (loaded) {
                    console.log('Previous session restored');
                    // Trigger a simulation with loaded parameters
                    this.scheduleUpdate();
                }
            });
            
            // Setup performance monitoring
            this.setupPerformanceMonitoring();
        },
        
        setupPerformanceMonitoring() {
            // Monitor calculation performance
            let calculationStartTime = 0;
            
            // Override the calculation start
            const originalScheduleUpdate = this.scheduleUpdate;
            this.scheduleUpdate = (...args) => {
                calculationStartTime = performance.now();
                return originalScheduleUpdate.apply(this, args);
            };
            
            // Monitor when calculations complete
            this.stateManager.subscribe((change) => {
                if (change.changes.isCalculating === false && calculationStartTime > 0) {
                    const calculationTime = performance.now() - calculationStartTime;
                    console.log(`Calculation completed in ${calculationTime.toFixed(2)}ms`);
                    calculationStartTime = 0;
                }
            }, ['isCalculating']);
        },
        
        setupGlobalErrorHandlers() {
            // Global error handler for unhandled errors
            window.addEventListener('error', (event) => {
                const result = this.errorHandler.handleError(event.error, 'global', {
                    filename: event.filename,
                    lineno: event.lineno,
                    colno: event.colno
                });
                
                if (result.userNotification && result.userNotification.show) {
                    this.showErrorNotification(result.userNotification);
                }
            });

            // Global handler for unhandled promise rejections
            window.addEventListener('unhandledrejection', (event) => {
                const result = this.errorHandler.handleError(
                    new Error(event.reason || 'Unhandled promise rejection'), 
                    'promise',
                    { reason: event.reason }
                );
                
                if (result.userNotification && result.userNotification.show) {
                    this.showErrorNotification(result.userNotification);
                }
                
                event.preventDefault(); // Prevent default browser error handling
            });
        },
        
        showErrorNotification(notification) {
            // Ensure notification.type is a string, fallback to 'danger' if not
            let alertType = 'danger';
            if (typeof notification.type === 'string') {
                alertType = notification.type;
            } else if (notification && typeof notification.type === 'object') {
                console.warn('Alert type is an object, using fallback:', notification.type);
                alertType = 'danger';
            }
            
            // Add error notification to alerts
            const alert = {
                type: alertType,
                message: `${notification.title}: ${notification.message}`,
                actions: notification.actions || []
            };
            
            // Add to existing alerts or create new array
            if (this.alerts && Array.isArray(this.alerts)) {
                this.alerts.unshift(alert);
                // Keep only last 5 alerts to prevent UI overflow
                this.alerts = this.alerts.slice(0, 5);
            } else {
                this.alerts = [alert];
            }
        },
        
        // Clean up malformed alerts (fix [object Object] issues)
        cleanupAlerts() {
            if (!this.alerts || !Array.isArray(this.alerts)) {
                this.alerts = [];
                return;
            }
            
            this.alerts = this.alerts.filter(alert => {
                // Remove alerts with invalid structure
                if (!alert || typeof alert !== 'object') {
                    console.warn('Removing invalid alert:', alert);
                    return false;
                }
                
                // Fix type if it's not a string
                if (typeof alert.type !== 'string') {
                    console.warn('Fixing alert type from object to string:', alert.type);
                    alert.type = 'warning'; // Default fallback
                }
                
                // Ensure message exists
                if (!alert.message || typeof alert.message !== 'string') {
                    console.warn('Removing alert with invalid message:', alert);
                    return false;
                }
                
                // Remove empty messages
                if (alert.message.trim() === '') {
                    console.warn('Removing alert with empty message');
                    return false;
                }
                
                return true;
            });
        },
        
        // Filter alerts to show only the most useful ones
        filterUsefulAlerts(alerts) {
            if (!Array.isArray(alerts)) return [];
            
            // Remove any null/undefined alerts first
            const validAlerts = alerts.filter(alert => alert && typeof alert === 'object');
            
            // Define priority levels (higher = more important)
            const alertPriority = {
                'danger': 100,
                'warning': 50,
                'success': 10,
                'info': 5,
                'validation': 75
            };
            
            // Filter out non-useful alerts
            const filtered = validAlerts.filter(alert => {
                if (!alert.message || typeof alert.message !== 'string') return false;
                
                // Skip empty or generic messages
                if (alert.message.trim().length === 0) return false;
                if (alert.message === 'Données en mode dégradé - Vérifiez vos paramètres') return false;
                
                // Skip redundant success messages
                if (alert.type === 'success' && alert.message && alert.message.includes('chargé avec succès')) {
                    const now = Date.now();
                    if (this.lastSuccessAlert && (now - this.lastSuccessAlert) < 5000) {
                        return false; // Skip if another success message was shown in last 5 seconds
                    }
                    this.lastSuccessAlert = now;
                }
                
                // Skip low-priority capacity warnings if treasury is healthy
                if (alert.message && 
                    alert.message.includes('Faible utilisation de la capacité') && 
                    this.currentCash > 100000) {
                    return false; // Skip capacity warnings when financially healthy
                }
                
                // Skip redundant negative treasury messages
                if (alert.message && 
                    (alert.message.includes('trésorerie négative') || 
                     alert.message.includes('Trésorerie négative'))) {
                    const hasRecentTreasuryAlert = validAlerts.some(a => 
                        a !== alert && 
                        a.message && 
                        typeof a.message === 'string' &&
                        (a.message.includes('trésorerie') || a.message.includes('Trésorerie'))
                    );
                    if (hasRecentTreasuryAlert) return false;
                }
                
                return true;
            });
            
            // Sort by priority (highest first)
            const sorted = filtered.sort((a, b) => {
                const priorityA = alertPriority[a.type] || 0;
                const priorityB = alertPriority[b.type] || 0;
                return priorityB - priorityA;
            });
            
            // Limit to maximum 4 alerts (fits in 120px height)
            return sorted.slice(0, 4);
        },
        
        scheduleUpdate(paramType = 'default') {
            // RECURSION PREVENTION: Block if simulation already in progress or scenario loading
            if (this.simulationInProgress || this.recursionGuard || this._scenarioLoadInProgress) {
                console.warn(`Update blocked - simulation/scenario load in progress (counter: ${this.updateCounter})`);
                return;
            }
            
            // RECURSION PREVENTION: Check update counter
            this.updateCounter++;
            if (this.updateCounter > this.maxUpdateCycles) {
                console.error('Maximum update cycles reached - possible infinite loop detected!');
                this.updateCounter = 0; // Reset counter
                return;
            }
            
            // Clear existing timeout
            if (this.updateTimeout) {
                clearTimeout(this.updateTimeout);
            }
            
            // Set loading state
            this.isCalculating = true;
            
            // Smart debouncing based on parameter impact
            let debounceTime = 300; // Default
            
            // Financial parameters need immediate updates for accuracy
            const immediateParams = ['tuitionFee', 'studentsMarch', 'studentsSeptember', 'retentionRate'];
            // UI parameters can have longer delays
            const cosmeticParams = ['zoomLevel', 'activeView', 'activeTab'];
            // Performance-heavy parameters need longer debouncing
            const heavyParams = ['sensitivityVariable', 'monteCarloResults'];
            
            if (cosmeticParams.includes(paramType)) {
                debounceTime = 100; // Quick for UI changes
            } else if (immediateParams.includes(paramType)) {
                debounceTime = 150; // Fast for critical financial params
            } else if (heavyParams.includes(paramType)) {
                debounceTime = 500; // Longer for expensive operations
            }
            
            // Schedule update with smart debounce
            this.updateTimeout = setTimeout(() => {
                this.runSimulation();
            }, debounceTime);
        },
        
        async runSimulation(options = {}) {
            // RECURSION PREVENTION: Block if already running
            if (this.simulationInProgress) {
                console.warn('Simulation already in progress - skipping duplicate call');
                return;
            }
            
            try {
                // RECURSION PREVENTION: Set guard flags
                this.simulationInProgress = true;
                
                // Only set recursion guard during actual initialization, not updates
                const isInitializing = !this.simulationData;
                if (isInitializing) {
                    this.recursionGuard = true;
                }
                
                // Update state manager with calculation status
                this.stateManager.setUIState({ isCalculating: true });
                
                // Update state manager with current params (SILENT to prevent loop)
                this.stateManager.updateParams(this.params, { silent: true });
                
                // Use financial service for simulation
                const simulationData = await this.financialService.calculateSimulation(this.params, {
                    includeInsights: true,
                    includeRatios: true
                });
                
                // Update state manager with results
                this.stateManager.setSimulationData(simulationData);
                this.simulationData = simulationData;
                
                // Clear recursion guard before updating UI to allow chart updates
                if (isInitializing) {
                    this.recursionGuard = false;
                }
                
                this.updateMetrics();
                
                // Skip chart updates if requested (e.g., during scenario loading)
                if (!options.skipChartUpdates) {
                    this.updateChartsSimple();
                }
                
                // Handle alerts - combine simulation alerts with validation warnings
                let allAlerts = [];
                if (simulationData.alerts) {
                    allAlerts = [...simulationData.alerts];
                }
                if (simulationData.metadata?.validation?.warnings) {
                    const warningAlerts = simulationData.metadata.validation.warnings.map(warning => ({
                        type: 'warning',
                        message: warning
                    }));
                    allAlerts = [...allAlerts, ...warningAlerts];
                }
                
                // Add business insights as info alerts
                if (simulationData.insights) {
                    const insightAlerts = simulationData.insights.map(insight => ({
                        type: insight.type === 'critical' ? 'danger' : 
                              insight.type === 'warning' ? 'warning' : 'info',
                        message: insight.message,
                        category: insight.category,
                        recommendation: insight.recommendation
                    }));
                    allAlerts = [...allAlerts, ...insightAlerts];
                }
                
                const filteredAlerts = this.filterUsefulAlerts(allAlerts);
                this.alerts = filteredAlerts;
                this.cleanupAlerts(); // Clean up any malformed alerts
                this.stateManager.setState('alerts', this.alerts);
                
                // Clear loading state
                this.isCalculating = false;
                this.stateManager.setUIState({ isCalculating: false });
                
                // RECURSION PREVENTION: Clear guards and reset counter on success
                this.simulationInProgress = false;
                this.recursionGuard = false;
                this.updateCounter = 0;
                
            } catch (error) {
                this.isCalculating = false;
                this.stateManager.setUIState({ isCalculating: false });
                
                // RECURSION PREVENTION: Clear guards on error
                this.simulationInProgress = false;
                this.recursionGuard = false;
                // Don't reset counter on error - let it accumulate to detect issues
                
                // Use comprehensive error handling
                const errorResult = this.errorHandler.handleError(error, 'simulation', {
                    params: this.params,
                    timestamp: Date.now()
                });
                
                if (errorResult.userNotification && errorResult.userNotification.show) {
                    this.showErrorNotification(errorResult.userNotification);
                }
                
                // Use fallback data if available
                if (errorResult.fallbackData) {
                    this.simulationData = errorResult.fallbackData;
                    this.stateManager.setSimulationData(errorResult.fallbackData);
                    this.updateMetrics();
                }
                
                // Show error alert
                const errorAlert = {
                    type: 'danger',
                    message: 'Erreur de calcul: ' + (error.message || 'Vérifiez vos paramètres'),
                    actions: errorResult.userNotification?.actions || []
                };
                
                this.alerts = [errorAlert];
                this.cleanupAlerts(); // Clean up any malformed alerts
                this.stateManager.addAlert(errorAlert);
            }
        },
        
        updateMetrics() {
            const metrics = this.simulationData.metrics;
            
            this.currentCash = metrics.currentCash;
            this.totalStudents = metrics.totalStudents;
            this.monthlyRevenue = metrics.monthlyRevenue;
            this.monthlyExpenses = metrics.monthlyExpenses;
            this.breakEvenPoint = metrics.breakEvenMonth || 'Non atteint';
            this.operationalBreakEven = metrics.operationalBreakEvenMonth || 'Non atteint';
            this.studentBreakEven = metrics.studentBreakEvenNumber || 0;
            this.sustainableBreakEven = metrics.sustainableBreakEvenMonth || 'Non atteint';
            this.netMargin = metrics.netMargin;
            const filteredAlerts = this.filterUsefulAlerts(this.simulationData.alerts);
            this.alerts = filteredAlerts;
            
            // Clean up any malformed alerts
            this.cleanupAlerts();
            
            this.pnlData = this.simulationData.pnlData?.monthly || [];
            
            // Update advanced analytics data
            this.advancedKPIsData = this.simulationData.advancedKPIs || [];
            this.depreciationData = this.simulationData.depreciation || [];
            this.threeWayCashFlowData = this.simulationData.threeWayCashFlow || [];
            
            this.fillRate = metrics.fillRate;
            this.cac = metrics.cac;
            this.ltv = metrics.ltv;
            this.liquidityRatio = metrics.liquidityRatio;
            this.debtRatio = metrics.debtRatio;
            this.roi = metrics.roi;
            this.burnRate = metrics.burnRate;
            this.runway = metrics.runway === Infinity ? 999 : metrics.runway;
            
            // Phase 1 - Update goal progress when metrics are updated
            this.updateGoalProgress();
        },
        
        updateChartsWithErrorHandling() {
            if (!this.simulationData) return;
            
            // REFINED RECURSION PREVENTION: More intelligent blocking
            if (this.isUpdatingCharts) {
                console.warn('Chart update already in progress, skipping...');
                return;
            }
            
            // Only block during actual initialization or emergency states
            if (this.recursionGuard && !this.simulationData) {
                console.warn('Chart update blocked - system initializing');
                return;
            }
            
            // Check for rapid fire updates (recursion indicator)
            if (this.chartManager && this.chartManager.isRapidFireUpdate()) {
                console.warn('Chart update blocked - rapid fire detected');
                return;
            }
            
            this.isUpdatingCharts = true;
            
            // Register update with chart manager (lighter coordination)
            if (this.chartManager) {
                this.chartManager.registerAppUpdate();
            }
            
            this.$nextTick(async () => {
                try {
                    // Get current active chart
                    const activeChartId = this.getActiveChartId();
                    
                    if (activeChartId) {
                        await this.updateSingleChartWithRetry(activeChartId);
                        // Reset retry counter on successful update
                        this.chartRetryCount = 0;
                    }
                    
                } catch (error) {
                    // Handle recursion errors specifically
                    if (error.message && error.message.includes('too much recursion')) {
                        console.error('RECURSION DETECTED: Forcing reset of all chart update flags');
                        this.chartRetryCount = this.maxChartRetries; // Stop retries
                        this.updateCounter = 0; // Reset update counter
                        
                        // Force reset all chart manager locks
                        if (this.chartManager) {
                            this.chartManager.forceResetAllLocks();
                        }
                        
                        return; // Exit without triggering more updates
                    }
                    
                    // Handle other chart update errors
                    const errorResult = this.errorHandler.handleError(
                        new ChartError(error.message, this.getActiveChartId()), 
                        'chart-update',
                        { activeView: this.activeView, simulationData: !!this.simulationData }
                    );
                    
                    if (errorResult.refreshCharts && this.chartRetryCount < this.maxChartRetries) {
                        // Try to refresh all charts with retry limit
                        this.chartRetryCount++;
                        console.warn(`Chart refresh attempt ${this.chartRetryCount}/${this.maxChartRetries}`);
                        setTimeout(() => this.updateCharts(), 1000);
                    } else if (this.chartRetryCount >= this.maxChartRetries) {
                        console.error('Maximum chart retry attempts reached, disabling automatic refresh');
                        this.chartRetryCount = 0; // Reset for next time
                    }
                    
                    if (errorResult.userNotification && errorResult.userNotification.show) {
                        this.showErrorNotification(errorResult.userNotification);
                    }
                    
                } finally {
                    // Always release locks with optimized timing
                    setTimeout(() => {
                        this.isUpdatingCharts = false;
                        if (this.chartManager) {
                            this.chartManager.unregisterAppUpdate();
                        }
                    }, 100); // Shorter delay for better responsiveness
                }
            });
        },
        
        async updateSingleChartWithRetry(chartId) {
            const maxRetries = 3;
            let attempt = 1;
            
            while (attempt <= maxRetries) {
                try {
                    await this.createSingleChart(chartId);
                    return; // Success, exit retry loop
                } catch (error) {
                    console.warn(`Chart ${chartId} failed on attempt ${attempt}:`, error);
                    
                    if (attempt === maxRetries) {
                        // Use error handler for retry
                        const retryResult = await this.errorHandler.retryChartRender(chartId, this.simulationData);
                        if (!retryResult) {
                            throw new ChartError(`Failed to render chart ${chartId} after ${maxRetries} attempts`, chartId);
                        }
                    } else {
                        // Wait before retry
                        await new Promise(resolve => setTimeout(resolve, 200 * attempt));
                    }
                    
                    attempt++;
                }
            }
        },
        
        async createSingleChart(chartId) {
            switch (chartId) {
                case 'dashboardChart':
                    this.chartManager.createDashboardChart('dashboardChart', this.simulationData);
                    break;
                case 'cashflowChart':
                    this.chartManager.createCashFlowChart('cashflowChart', this.simulationData, this.zoomLevel);
                    break;
                case 'pnlChart':
                    if (this.simulationData.pnlData) {
                        this.chartManager.createPnLChart('pnlChart', this.simulationData.pnlData);
                    }
                    break;
                case 'studentsChart':
                    this.chartManager.createStudentsChart('studentsChart', this.simulationData.studentData);
                    if (this.simulationData.staffData) {
                        this.chartManager.createStaffChart('staffChart', this.simulationData.staffData);
                    }
                    break;
                case 'ratiosChart':
                    this.chartManager.createRatiosChart('ratiosChart', this.simulationData);
                    break;
                default:
                    console.warn(`Unknown chart ID: ${chartId}`);
            }
        },
        
        getActiveChartId() {
            const chartMap = {
                'dashboard': 'dashboardChart',
                'cashflow': 'cashflowChart',
                'pnl': 'pnlChart',
                'students': 'studentsChart',
                'sensitivity': 'sensitivityChart',
                'ratios': 'ratiosChart'
            };
            return chartMap[this.activeView] || null;
        },
        
        clearChartsForView(viewName) {
            const chartIds = this.getChartIdsForView(viewName);
            chartIds.forEach(chartId => {
                if (this.chartManager.charts[chartId]) {
                    try {
                        this.chartManager.charts[chartId].destroy();
                        delete this.chartManager.charts[chartId];
                    } catch (e) {
                        console.warn(`Error destroying chart ${chartId}:`, e);
                    }
                }
            });
        },
        
        getChartIdsForView(viewName) {
            const chartMaps = {
                'dashboard': ['dashboardChart'],
                'cashflow': ['cashflowChart'],
                'pnl': ['pnlChart'],
                'students': ['studentsChart', 'staffChart'],
                'sensitivity': ['sensitivityChart'],
                'ratios': ['ratiosChart']
            };
            return chartMaps[viewName] || [];
        },
        
        updateChartsSimple() {
            if (!this.simulationData) {
                console.warn('⚠️ No simulation data available for chart update');
                return;
            }
            
            console.log(`🔄 Updating chart for view: ${this.activeView}`);
            
            // Ensure the view is visible before updating charts
            const chartContainerId = this.getActiveChartId();
            if (chartContainerId) {
                const canvas = document.getElementById(chartContainerId);
                if (!canvas) {
                    console.warn(`⚠️ Canvas element '${chartContainerId}' not found, delaying chart update`);
                    // Try again after a short delay
                    setTimeout(() => {
                        this.updateChartsSimple();
                    }, 100);
                    return;
                }
            }
            
            // Direct, simple chart update - no guards, no complexity
            try {
                switch (this.activeView) {
                    case 'dashboard':
                        console.log('📊 Calling updateDashboardChartDirect...');
                        this.updateDashboardChartDirect();
                        break;
                    case 'cashflow':
                        this.chartManager.createCashFlowChart('cashflowChart', this.simulationData, this.zoomLevel);
                        break;
                    case 'pnl':
                        if (this.simulationData.pnlData) {
                            this.chartManager.createPnLChart('pnlChart', this.simulationData.pnlData);
                        }
                        break;
                    case 'students':
                        this.chartManager.createStudentsChart('studentsChart', this.simulationData.studentData);
                        if (this.simulationData.staffData) {
                            this.chartManager.createStaffChart('staffChart', this.simulationData.staffData);
                        }
                        break;
                    case 'ratios':
                        this.chartManager.createRatiosChart('ratiosChart', this.simulationData);
                        break;
                }
            } catch (error) {
                console.warn('Chart update failed:', error);
            }
        },

        updateDashboardChartDirect() {
            // Multi-level recursion protection
            if (this._updateInProgress) {
                console.warn('Chart update already in progress, preventing recursion');
                return;
            }
            
            // Timestamp-based protection for rapid successive calls
            const now = Date.now();
            if (this._lastUpdateTime && (now - this._lastUpdateTime) < 50) {
                console.warn('Chart update called too frequently, throttling');
                return;
            }
            this._lastUpdateTime = now;
            
            this._updateInProgress = true;
            
            try {
                const canvas = document.getElementById('dashboardChart');
                if (!canvas || !this.simulationData?.cashFlow) return;

                const data = this.simulationData.cashFlow;
                
                // Enhanced data validation
                const hasValidData = data && data.length > 0 && data.every(cf => 
                    cf.month && 
                    typeof cf.netFlow === 'number' && !isNaN(cf.netFlow) && isFinite(cf.netFlow) &&
                    typeof cf.balance === 'number' && !isNaN(cf.balance) && isFinite(cf.balance)
                );
                
                if (!hasValidData) {
                    console.warn('Cash flow data is invalid, skipping chart update');
                    return;
                }
                
                // Instead of trying to update existing chart (which causes Chart.js recursion),
                // destroy and recreate the chart completely to avoid Chart.js internal state issues
                if (this.chartManager.charts['dashboardChart']) {
                    try {
                        console.log('🔄 Destroying existing chart to prevent update recursion');
                        this.chartManager.charts['dashboardChart'].destroy();
                        delete this.chartManager.charts['dashboardChart'];
                    } catch (destroyError) {
                        console.warn('Chart destruction failed:', destroyError.message);
                        delete this.chartManager.charts['dashboardChart'];
                    }
                }

                // Create new chart with safe configuration
                const newChart = this.createSafeDashboardChart(canvas, data);
                if (!newChart) {
                    console.error('❌ Failed to create new dashboard chart - attempting fallback');
                    // Try one more time with minimal config
                    this.createFallbackChart(canvas, data);
                } else {
                    console.log('✅ Dashboard chart recreated successfully');
                }
                
            } finally {
                // Always reset the guard with delay to prevent rapid successive calls
                setTimeout(() => {
                    this._updateInProgress = false;
                }, 100);
            }
        },
        
        createFallbackChart(canvas, data) {
            console.log('🔧 Attempting fallback chart creation with minimal config');
            try {
                // Extremely simple chart configuration
                const ctx = canvas.getContext('2d');
                this.chartManager.charts['dashboardChart'] = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: data.map(cf => cf.month),
                        datasets: [{
                            label: 'Trésorerie',
                            data: data.map(cf => cf.balance),
                            borderColor: '#3b82f6',
                            borderWidth: 3
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false
                    }
                });
                console.log('✅ Fallback chart created');
            } catch (e) {
                console.error('❌ Even fallback chart failed:', e);
            }
        },
        
        createSafeDashboardChart(canvas, data) {
            try {
                // Verify canvas is ready
                if (!canvas) {
                    console.error('❌ Canvas element not found');
                    return null;
                }
                
                // Force canvas reset to ensure clean state
                canvas.width = canvas.width; // This clears the canvas completely
                
                // Get fresh context each time
                const ctx = canvas.getContext('2d', { willReadFrequently: false });
                if (!ctx) {
                    console.error('❌ Could not get 2D context from canvas');
                    return null;
                }
                
                // Prepare safe data with rounding to prevent Chart.js scale issues
                const balanceData = data.map(cf => Math.round(cf.balance * 100) / 100);
                const netFlowData = data.map(cf => Math.round(cf.netFlow * 100) / 100);
                
                console.log(`📊 Creating chart with ${data.length} data points`);
                
                // Create chart with anti-recursion configuration
                this.chartManager.charts['dashboardChart'] = new Chart(ctx, {
                    type: 'line', // Use single chart type to prevent mixed type conflicts
                    data: {
                        labels: data.map(cf => cf.month),
                        datasets: [{
                            label: 'Flux Net Mensuel',
                            data: netFlowData, // Use rounded data
                            type: 'bar',
                            backgroundColor: netFlowData.map(nf => 
                                nf >= 0 ? 'rgba(16, 185, 129, 1.0)' : 'rgba(220, 38, 38, 1.0)'
                            ),
                            borderColor: netFlowData.map(nf => 
                                nf >= 0 ? '#059669' : '#dc2626'
                            ),
                            borderWidth: 3,
                            barPercentage: 0.8, // Make bars wider
                            categoryPercentage: 0.9, // Increase bar spacing
                            // Use same axis for bars and line
                        }, {
                            label: 'Trésorerie Cumulée',
                            data: balanceData, // Use rounded data
                            type: 'line',
                            fill: false,
                            borderColor: '#1d4ed8',
                            backgroundColor: 'rgba(29, 78, 216, 0.25)',
                            borderWidth: 6, // Much thicker line
                            pointRadius: 6, // Larger points
                            pointHoverRadius: 8,
                            pointBackgroundColor: '#1d4ed8',
                            pointBorderColor: '#ffffff',
                            pointBorderWidth: 2,
                            tension: 0  // Disable bezier curves to prevent calculation issues
                            // Use same axis for line and bars
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: false, // Completely disable animations
                        interaction: {
                            intersect: false, // Prevent interaction recursion
                            mode: 'index'
                        },
                        scales: {
                            x: {
                                type: 'category', // Explicit scale type
                                display: true
                            },
                            y: {
                                type: 'linear', // Single axis for both datasets
                                display: true,
                                position: 'left',
                                // Always include zero and ensure proper padding
                                min: function() {
                                    const minValue = Math.min(...balanceData, ...netFlowData);
                                    // If all values are positive, show from slightly below 0
                                    if (minValue >= 0) {
                                        return Math.min(-Math.abs(Math.max(...balanceData, ...netFlowData) * 0.1), -10000);
                                    }
                                    // If there are negative values, add 10% padding below
                                    return minValue * 1.1;
                                }(),
                                max: function() {
                                    const maxValue = Math.max(...balanceData, ...netFlowData);
                                    // Add 10% padding above the maximum value
                                    return maxValue * 1.1;
                                }(),
                                grid: {
                                    color: function(context) {
                                        // Make the zero line more prominent
                                        if (context.tick.value === 0) {
                                            return 'rgba(0, 0, 0, 0.3)';
                                        }
                                        return 'rgba(0, 0, 0, 0.05)';
                                    },
                                    lineWidth: function(context) {
                                        // Make the zero line thicker
                                        if (context.tick.value === 0) {
                                            return 2;
                                        }
                                        return 1;
                                    }
                                },
                                ticks: {
                                    maxTicksLimit: 8,
                                    // Ensure 0 is always included as a tick
                                    includeBounds: false,
                                    callback: function(value) {
                                        try {
                                            return new Intl.NumberFormat('fr-FR', {
                                                style: 'currency',
                                                currency: 'EUR',
                                                minimumFractionDigits: 0,
                                                maximumFractionDigits: 0
                                            }).format(value);
                                        } catch (formatError) {
                                            return value.toString();
                                        }
                                    }
                                }
                            }
                        },
                        plugins: {
                            legend: {
                                display: true,
                                position: 'bottom'
                            },
                            tooltip: {
                                enabled: true, // Keep tooltips but with safe config
                                intersect: false,
                                mode: 'index'
                            }
                        },
                        // Anti-recursion safeguards
                        onHover: null, // Disable hover events that can cause recursion
                        onClick: null  // Disable click events that can cause recursion
                    }
                });
                
                // Force immediate render
                const chart = this.chartManager.charts['dashboardChart'];
                if (chart) {
                    chart.render();
                    console.log('✅ Safe dashboard chart created and rendered successfully');
                } else {
                    console.error('❌ Chart instance not stored properly');
                }
                return chart;
                
            } catch (chartError) {
                console.error('❌ Failed to create safe dashboard chart:', chartError);
                console.error('Stack trace:', chartError.stack);
                // If chart creation fails, don't retry to prevent recursion
                return null;
            }
        },

        updateCharts() {
            // Recursion guard for updateCharts
            if (this._chartsUpdateInProgress) {
                console.warn('Charts update already in progress, preventing recursion');
                return;
            }
            
            this._chartsUpdateInProgress = true;
            
            try {
                if (!this.simulationData) return;
                
                // Clear existing charts for the current view first to prevent blank charts
                console.log(`🧹 Clearing charts for view: ${this.activeView}`);
                this.clearChartsForView(this.activeView);
                
                // Add a small delay to ensure proper cleanup
                setTimeout(() => {
                    try {
                        // Simple, direct chart updates with recursion protection
                        switch (this.activeView) {
                            case 'dashboard':
                                this.updateDashboardChartDirect();
                                break;
                            case 'cashflow':
                                this.chartManager.createCashFlowChart('cashflowChart', this.simulationData, this.zoomLevel);
                                break;
                            case 'pnl':
                                if (this.simulationData.pnlData) {
                                    this.chartManager.createPnLChart('pnlChart', this.simulationData.pnlData);
                                }
                                break;
                            case 'students':
                                console.log('📊 Creating students charts with data:', {
                                    studentData: this.simulationData.studentData?.length || 0,
                                    staffData: this.simulationData.staffData?.length || 0
                                });
                                
                                // Ensure canvas elements exist before creating charts
                                const studentsCanvas = document.getElementById('studentsChart');
                                const staffCanvas = document.getElementById('staffChart');
                                
                                if (studentsCanvas && this.simulationData.studentData) {
                                    this.chartManager.createStudentsChart('studentsChart', this.simulationData.studentData);
                                } else {
                                    console.warn('⚠️ Students canvas or data missing:', { studentsCanvas: !!studentsCanvas, studentData: !!this.simulationData.studentData });
                                }
                                
                                if (staffCanvas && this.simulationData.staffData) {
                                    this.chartManager.createStaffChart('staffChart', this.simulationData.staffData);
                                } else {
                                    console.warn('⚠️ Staff canvas or data missing:', { staffCanvas: !!staffCanvas, staffData: !!this.simulationData.staffData });
                                }
                                break;
                            case 'ratios':
                                this.chartManager.createRatiosChart('ratiosChart', this.simulationData);
                                break;
                            case 'sensitivity':
                                // Sensitivity charts are updated manually via button clicks
                                break;
                        }
                    } catch (error) {
                        console.error('Chart update error:', error);
                    } finally {
                        // Always reset the guard
                        this._chartsUpdateInProgress = false;
                    }
                }, 100); // 100ms delay to ensure proper cleanup
            } catch (error) {
                console.error('Chart clearing error:', error);
                // Reset the guard on error
                this._chartsUpdateInProgress = false;
            }
        },
        
        // Scenario Management Methods
        async initializeScenarioManagement() {
            try {
                await this.scenarioManager.init();
                this.refreshScenarioList();
            } catch (error) {
                console.error('Failed to initialize scenario management:', error);
            }
        },

        refreshScenarioList() {
            const scenarios = this.scenarioManager.listScenarios();
            this.savedScenarios = scenarios;
        },

        showSaveScenarioForm() {
            this.showSaveScenarioInput = true;
            this.newScenarioName = '';
            this.$nextTick(() => {
                const input = document.querySelector('input[x-model="newScenarioName"]');
                if (input) input.focus();
            });
        },

        hideSaveScenarioForm() {
            this.showSaveScenarioInput = false;
            this.newScenarioName = '';
        },

        saveNewScenario() {
            if (!this.newScenarioName.trim()) {
                this.alerts = [{
                    type: 'warning',
                    message: 'Veuillez saisir un nom pour le scénario'
                }];
                return;
            }

            try {
                const success = this.scenarioManager.saveScenario(this.newScenarioName.trim(), this.params);
                
                if (success) {
                    this.refreshScenarioList();
                    this.hideSaveScenarioForm();
                    
                    this.alerts = [{
                        type: 'success',
                        message: `Scénario "${this.newScenarioName.trim()}" sauvegardé avec succès`
                    }];
                } else {
                    this.alerts = [{
                        type: 'danger',
                        message: 'Erreur lors de la sauvegarde du scénario'
                    }];
                }
            } catch (error) {
                this.alerts = [{
                    type: 'danger',
                    message: `Erreur: ${error.message}`
                }];
            }
        },

        loadSavedScenario(scenarioKey) {
            // Prevent multiple simultaneous scenario loads
            if (this._scenarioLoadInProgress) {
                console.warn('Scenario load already in progress, ignoring request');
                return;
            }
            
            this._scenarioLoadInProgress = true;
            
            try {
                const params = this.scenarioManager.loadScenario(scenarioKey);
                const scenario = this.savedScenarios.find(s => s.key === scenarioKey);
                
                console.log(`🎯 Loading scenario: ${scenario.name}`);
                
                // Validate parameters before applying
                const validation = this.validationService.validateAllParameters(params);
                
                if (validation.valid) {
                    this.params = { ...params };
                    this.alerts = [{
                        type: 'success',
                        message: `Scénario "${scenario.name}" chargé avec succès`
                    }];
                } else {
                    // Auto-correct invalid parameters
                    const corrected = this.validationService.autoCorrectParameters(params);
                    this.params = { ...corrected.corrected };
                    this.alerts = [{
                        type: 'warning',
                        message: `Scénario "${scenario.name}" chargé avec corrections automatiques`
                    }];
                }
                
                // Set loading state
                this.isCalculating = true;
                
                // Use a single, coordinated update process
                const runCompleteScenarioLoad = async () => {
                    try {
                        // Step 1: Run simulation with new parameters (skip chart updates)
                        console.log('🚀 Running simulation for scenario:', scenario.name);
                        await this.runSimulation({ skipChartUpdates: true });
                        
                        // Step 2: Wait a moment for simulation to complete
                        await new Promise(resolve => setTimeout(resolve, 200));
                        
                        // Step 3: Force one single chart update for current view
                        if (this.simulationData && this.simulationData.cashFlow) {
                            console.log('📊 Creating final chart with scenario data...');
                            
                            // Step 3A: Clear all existing charts for the current view
                            console.log(`🧹 Clearing charts for view: ${this.activeView}`);
                            this.clearChartsForView(this.activeView);
                            
                            // Step 3B: Wait a moment for clearing to complete
                            await new Promise(resolve => setTimeout(resolve, 100));
                            
                            // Step 3C: Create new chart for current view
                            console.log(`🎨 Creating charts for view: ${this.activeView}`);
                            switch (this.activeView) {
                                case 'dashboard':
                                    this.updateDashboardChartDirect();
                                    break;
                                case 'cashflow':
                                    this.chartManager.createCashFlowChart('cashflowChart', this.simulationData, this.zoomLevel);
                                    break;
                                case 'pnl':
                                    if (this.simulationData.pnlData) {
                                        this.chartManager.createPnLChart('pnlChart', this.simulationData.pnlData);
                                    }
                                    break;
                                case 'students':
                                    console.log('📊 Creating students charts with data:', {
                                        studentData: this.simulationData.studentData?.length || 0,
                                        staffData: this.simulationData.staffData?.length || 0
                                    });
                                    
                                    // Ensure canvas elements exist before creating charts
                                    const studentsCanvas = document.getElementById('studentsChart');
                                    const staffCanvas = document.getElementById('staffChart');
                                    
                                    if (studentsCanvas && this.simulationData.studentData) {
                                        this.chartManager.createStudentsChart('studentsChart', this.simulationData.studentData);
                                    } else {
                                        console.warn('⚠️ Students canvas or data missing:', { studentsCanvas: !!studentsCanvas, studentData: !!this.simulationData.studentData });
                                    }
                                    
                                    if (staffCanvas && this.simulationData.staffData) {
                                        this.chartManager.createStaffChart('staffChart', this.simulationData.staffData);
                                    } else {
                                        console.warn('⚠️ Staff canvas or data missing:', { staffCanvas: !!staffCanvas, staffData: !!this.simulationData.staffData });
                                    }
                                    break;
                                case 'ratios':
                                    this.chartManager.createRatiosChart('ratiosChart', this.simulationData);
                                    break;
                            }
                            
                            console.log('✅ Scenario load complete with chart update');
                        }
                        
                        // Clear loading state
                        this.isCalculating = false;
                        
                    } finally {
                        // Always clear the loading flag
                        this._scenarioLoadInProgress = false;
                    }
                };
                
                // Execute the complete load process
                runCompleteScenarioLoad().catch(error => {
                    console.error('Error during scenario load:', error);
                    this.isCalculating = false;
                    this._scenarioLoadInProgress = false;
                });
                
            } catch (error) {
                this._scenarioLoadInProgress = false;
                this.alerts = [{
                    type: 'danger',
                    message: `Erreur lors du chargement: ${error.message}`
                }];
            }
        },

        deleteScenario(scenarioKey) {
            const scenario = this.savedScenarios.find(s => s.key === scenarioKey);
            if (!scenario) return;

            if (confirm(`Êtes-vous sûr de vouloir supprimer le scénario "${scenario.name}" ?`)) {
                try {
                    const success = this.scenarioManager.deleteScenario(scenarioKey);
                    
                    if (success) {
                        this.refreshScenarioList();
                        this.alerts = [{
                            type: 'success',
                            message: `Scénario "${scenario.name}" supprimé avec succès`
                        }];
                    } else {
                        this.alerts = [{
                            type: 'danger',
                            message: 'Erreur lors de la suppression du scénario'
                        }];
                    }
                } catch (error) {
                    this.alerts = [{
                        type: 'danger',
                        message: `Erreur: ${error.message}`
                    }];
                }
            }
        },
        
        // Parameter Validation Methods
        validateParameters(params) {
            try {
                const validation = this.validationService.validateAllParameters(params);
                
                // Update validation state
                this.validationErrors = validation.errors || [];
                this.validationWarnings = validation.warnings || [];
                this.parameterValidation = validation.parameterResults || {};
                
                // Add validation alerts if there are issues
                if (!validation.valid && this.validationErrors.length > 0) {
                    // Show validation errors as alerts
                    const errorAlert = {
                        type: 'warning',
                        message: `Paramètres invalides (${this.validationErrors.length} erreurs). Cliquez pour voir les détails.`,
                        clickable: true
                    };
                    
                    // Replace any existing validation alerts
                    this.alerts = this.alerts.filter(alert => alert.type !== 'validation')
                        .concat([{...errorAlert, type: 'validation'}]);
                } else if (this.validationWarnings.length > 0) {
                    // Show warnings
                    const warningAlert = {
                        type: 'info',
                        message: `${this.validationWarnings.length} avertissement(s) de validation. Cliquez pour voir les détails.`,
                        clickable: true
                    };
                    
                    // Only show warning if no errors
                    this.alerts = this.alerts.filter(alert => alert.type !== 'validation')
                        .concat([{...warningAlert, type: 'validation'}]);
                } else {
                    // Remove validation alerts if everything is valid
                    this.alerts = this.alerts.filter(alert => alert.type !== 'validation');
                }
                
            } catch (error) {
                console.error('Validation error:', error);
                this.validationErrors = [`Erreur de validation: ${error.message}`];
                this.validationWarnings = [];
                this.parameterValidation = {};
            }
        },
        
        getParameterValidationClass(paramName) {
            const validation = this.parameterValidation[paramName];
            if (!validation) return '';
            
            if (!validation.valid) return 'validation-error';
            if (validation.warning) return 'validation-warning';
            return 'validation-valid';
        },
        
        getParameterValidationMessage(paramName) {
            const validation = this.parameterValidation[paramName];
            if (!validation) return '';
            
            if (!validation.valid) return validation.error;
            if (validation.warning) return validation.warning;
            return '';
        },
        
        toggleValidationDetails() {
            this.showValidationDetails = !this.showValidationDetails;
        },
        
        handleValidationAlertClick(alert) {
            if (alert.type === 'validation' && alert.clickable) {
                this.showValidationDetails = true;
            }
        },
        
        // Scenario Comparison Methods
        initScenarioComparison() {
            if (!this.scenarioComparison) {
                this.scenarioComparison = new ScenarioComparison();
            }
        },
        
        saveScenarioForComparison(name) {
            this.initScenarioComparison();
            
            if (!name) {
                name = prompt('Nom du scénario:', `Scénario ${this.savedScenarios.length + 1}`);
                if (!name) return;
            }
            
            // Save current state
            const scenario = {
                name,
                params: { ...this.params },
                results: this.simulationData
            };
            
            // Add to comparison
            this.comparisonData = this.scenarioComparison.addScenario(name, scenario.params, scenario.results);
            
            // Update saved scenarios list
            this.savedScenarios = Array.from(this.scenarioComparison.scenarios.keys());
            
            // Show comparison if we have 2+ scenarios
            if (this.savedScenarios.length >= 2) {
                this.showComparison = true;
            }
            
            this.showAlert('success', `Scénario "${name}" sauvegardé pour comparaison`);
        },
        
        removeScenarioFromComparison(name) {
            if (!this.scenarioComparison) return;
            
            this.comparisonData = this.scenarioComparison.removeScenario(name);
            this.savedScenarios = Array.from(this.scenarioComparison.scenarios.keys());
            
            if (this.savedScenarios.length < 2) {
                this.showComparison = false;
            }
        },
        
        toggleComparisonView() {
            if (this.savedScenarios.length < 2) {
                this.showAlert('warning', 'Sauvegardez au moins 2 scénarios pour comparer');
                return;
            }
            this.showComparison = !this.showComparison;
        },
        
        exportComparison() {
            if (!this.scenarioComparison) return;
            
            const csv = this.scenarioComparison.exportToCSV();
            if (!csv) return;
            
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `comparison_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        },
        
        // Advanced Analytics Methods
        toggleAdvancedMetrics() {
            this.showAdvancedMetrics = !this.showAdvancedMetrics;
        },
        
        getLatestKPI(kpiName) {
            if (this.advancedKPIsData.length === 0) return 0;
            const latest = this.advancedKPIsData[this.advancedKPIsData.length - 1];
            return latest[kpiName] || 0;
        },
        
        formatKPI(value, type = 'number') {
            if (type === 'currency') return this.formatCurrency(value);
            if (type === 'percentage') return `${Math.round(value * 10) / 10}%`;
            if (type === 'ratio') return `${Math.round(value * 100) / 100}:1`;
            return Math.round(value * 10) / 10;
        },
        
        // Comparison methods
        async loadComparisonData() {
            if (!this.comparisonScenarioA || !this.comparisonScenarioB) {
                this.comparisonDataA = null;
                this.comparisonDataB = null;
                this.comparisonLoading = false;
                return;
            }
            
            try {
                this.comparisonLoading = true;
                
                // Load data for scenario A
                console.log('Loading scenario A:', this.comparisonScenarioA);
                this.comparisonDataA = await this.getScenarioData(this.comparisonScenarioA);
                
                // Load data for scenario B  
                console.log('Loading scenario B:', this.comparisonScenarioB);
                this.comparisonDataB = await this.getScenarioData(this.comparisonScenarioB);
                
                console.log('Comparison data loaded successfully');
                
                // Reset sensitivity data when new comparison data is loaded
                this.comparisonSensitivityA = null;
                this.comparisonSensitivityB = null;
                
                // Update charts if we're on the charts tab
                if (this.comparisonActiveTab === 'charts') {
                    await this.updateComparisonCharts();
                }
                
                // Auto-load sensitivity if we're on the sensitivity tab
                if (this.comparisonActiveTab === 'sensitivity') {
                    await this.loadComparisonSensitivity();
                }
                
            } catch (error) {
                console.error('Comparison loading error:', error);
                this.alerts = [{
                    type: 'danger',
                    message: `Erreur lors du chargement des données de comparaison: ${error.message}`
                }];
                this.comparisonDataA = null;
                this.comparisonDataB = null;
            } finally {
                this.comparisonLoading = false;
            }
        },
        
        async getScenarioData(scenarioKey) {
            try {
                let simulationResults;
                let params;
                
                if (scenarioKey === 'current') {
                    // Use current simulation data
                    if (!this.simulationData) {
                        await this.runSimulation();
                    }
                    simulationResults = this.simulationData;
                    params = this.params;
                } else {
                    // Load scenario and run simulation
                    params = this.scenarioManager.loadScenario(scenarioKey);
                    const engine = new SimulationEngine(params);
                    simulationResults = engine.runCompleteSimulation();
                }
                
                // Enhanced data structure with comprehensive metrics
                return {
                    // Basic metrics
                    finalCash: simulationResults.metrics.currentCash,
                    roi: simulationResults.metrics.roi,
                    breakEvenMonth: simulationResults.metrics.breakEvenMonth,
                    totalStudents: simulationResults.metrics.totalStudents,
                    netMargin: simulationResults.metrics.netMargin,
                    
                    // Extended financial metrics
                    monthlyRevenue: simulationResults.metrics.monthlyRevenue,
                    monthlyExpenses: simulationResults.metrics.monthlyExpenses,
                    totalRevenue: simulationResults.metrics.totalRevenue,
                    totalExpenses: simulationResults.metrics.totalExpenses,
                    netIncome: simulationResults.metrics.netIncome,
                    
                    // Cash flow metrics
                    burnRate: simulationResults.metrics.burnRate,
                    runway: simulationResults.metrics.runway,
                    cashFlowPositiveMonth: simulationResults.metrics.cashFlowPositiveMonth,
                    
                    // Student metrics
                    fillRate: simulationResults.metrics.fillRate,
                    studentCapacity: params.maxCapacity,
                    averageStudents: simulationResults.metrics.averageStudents || Math.round(simulationResults.studentData.reduce((sum, s) => sum + s.totalStudents, 0) / simulationResults.studentData.length),
                    
                    // Business metrics
                    cac: simulationResults.metrics.cac,
                    ltv: simulationResults.metrics.ltv,
                    ltvToCacRatio: simulationResults.metrics.ltv / simulationResults.metrics.cac,
                    
                    // Risk metrics
                    liquidityRatio: simulationResults.metrics.liquidityRatio || 1,
                    debtRatio: simulationResults.metrics.debtRatio || 0,
                    profitabilityIndex: simulationResults.metrics.roi / 100,
                    
                    // Timeline data for charts
                    cashFlowData: simulationResults.cashFlow,
                    studentData: simulationResults.studentData,
                    revenueData: simulationResults.revenue,
                    expenseData: simulationResults.expenses,
                    pnlData: simulationResults.pnlData,
                    
                    // Scenario parameters for reference
                    parameters: params,
                    
                    // Tax information
                    taxReport: simulationResults.taxReport,
                    effectiveTaxRate: simulationResults.taxReport?.effectiveTaxRate || 0
                };
            } catch (error) {
                console.error('Error in getScenarioData:', error);
                throw new Error(`Erreur lors du calcul du scénario: ${error.message}`);
            }
        },
        
        getScenarioDisplayName(scenarioKey) {
            if (scenarioKey === 'current') return '📝 Paramètres actuels';
            const scenario = this.savedScenarios.find(s => s.key === scenarioKey);
            return scenario ? scenario.name : scenarioKey;
        },
        
        getComparisonDifference(metric) {
            if (!this.comparisonDataA || !this.comparisonDataB) return '-';
            
            const valueA = this.comparisonDataA[metric];
            const valueB = this.comparisonDataB[metric];
            
            if (typeof valueA !== 'number' || typeof valueB !== 'number') {
                if (metric === 'breakEvenMonth') {
                    if (valueA && !valueB) return '✅ Atteint vs Non';
                    if (!valueA && valueB) return '❌ Non vs Atteint';
                    if (valueA && valueB) {
                        const diff = valueA - valueB;
                        return diff === 0 ? '=' : (diff > 0 ? `+${diff} mois` : `${diff} mois`);
                    }
                }
                return '-';
            }
            
            const diff = valueA - valueB;
            const percent = valueB !== 0 ? ((diff / valueB) * 100).toFixed(1) : '∞';
            
            // Percentage-based metrics
            const percentageMetrics = ['finalCash', 'roi', 'totalStudents', 'netMargin', 'totalRevenue', 
                                     'totalExpenses', 'monthlyRevenue', 'monthlyExpenses', 'fillRate', 
                                     'ltvToCacRatio', 'burnRate', 'cac', 'ltv'];
            
            if (percentageMetrics.includes(metric)) {
                const sign = diff > 0 ? '+' : '';
                return `${sign}${percent}%`;
            }
            
            // Absolute value metrics
            return diff > 0 ? `+${Math.abs(diff).toFixed(0)}` : `${diff.toFixed(0)}`;
        },
        
        getComparisonClass(metric) {
            if (!this.comparisonDataA || !this.comparisonDataB) return '';
            
            const valueA = this.comparisonDataA[metric];
            const valueB = this.comparisonDataB[metric];
            
            if (typeof valueA !== 'number' || typeof valueB !== 'number') {
                if (metric === 'breakEvenMonth') {
                    if (valueA && !valueB) return 'better';
                    if (!valueA && valueB) return 'worse';
                }
                return '';
            }
            
            const diff = valueA - valueB;
            
            if (diff === 0) return 'equal';
            
            // Metrics where LOWER is better
            const lowerIsBetterMetrics = ['breakEvenMonth', 'burnRate', 'totalExpenses', 'monthlyExpenses', 'cac'];
            
            if (lowerIsBetterMetrics.includes(metric)) {
                return diff < 0 ? 'better' : 'worse';
            }
            
            // Metrics where HIGHER is better (most financial and business metrics)
            const higherIsBetterMetrics = ['finalCash', 'roi', 'totalStudents', 'netMargin', 'totalRevenue', 
                                         'monthlyRevenue', 'fillRate', 'ltvToCacRatio', 'ltv', 'runway'];
            
            if (higherIsBetterMetrics.includes(metric)) {
                return diff > 0 ? 'better' : 'worse';
            }
            
            // Default: higher is better
            return diff > 0 ? 'better' : 'worse';
        },
        
        swapScenarios() {
            const temp = this.comparisonScenarioA;
            this.comparisonScenarioA = this.comparisonScenarioB;
            this.comparisonScenarioB = temp;
            
            const tempData = this.comparisonDataA;
            this.comparisonDataA = this.comparisonDataB;
            this.comparisonDataB = tempData;
        },
        
        exportComparison() {
            if (!this.comparisonDataA || !this.comparisonDataB) {
                this.alerts = [{
                    type: 'warning',
                    message: 'Sélectionnez deux scénarios pour exporter la comparaison'
                }];
                return;
            }
            
            const comparisonData = {
                version: '1.2',
                exportDate: new Date().toISOString(),
                exportType: 'scenario_comparison',
                scenarioA: {
                    name: this.getScenarioDisplayName(this.comparisonScenarioA),
                    key: this.comparisonScenarioA,
                    data: this.comparisonDataA
                },
                scenarioB: {
                    name: this.getScenarioDisplayName(this.comparisonScenarioB),
                    key: this.comparisonScenarioB,
                    data: this.comparisonDataB
                },
                comparison: {
                    finalCash: this.getComparisonDifference('finalCash'),
                    roi: this.getComparisonDifference('roi'),
                    breakEvenMonth: this.getComparisonDifference('breakEvenMonth'),
                    totalStudents: this.getComparisonDifference('totalStudents'),
                    netMargin: this.getComparisonDifference('netMargin')
                }
            };
            
            const blob = new Blob([JSON.stringify(comparisonData, null, 2)], {
                type: 'application/json'
            });
            
            const filename = `comparison_${this.comparisonScenarioA}_vs_${this.comparisonScenarioB}_${new Date().toISOString().slice(0, 10)}.json`;
            saveAs(blob, filename);
            
            this.alerts = [{
                type: 'success',
                message: 'Comparaison exportée avec succès'
            }];
        },
        
        // Comparison Charts Methods
        async updateComparisonCharts() {
            if (!this.comparisonDataA || !this.comparisonDataB) return;
            
            try {
                // Wait for DOM to be ready
                await this.$nextTick();
                
                // Create cashflow comparison chart
                this.createComparisonCashflowChart();
                
                // Create students comparison chart
                this.createComparisonStudentsChart();
                
            } catch (error) {
                console.error('Error updating comparison charts:', error);
            }
        },
        
        createComparisonCashflowChart() {
            const canvas = document.getElementById('comparisonCashflowChart');
            if (!canvas || !this.comparisonDataA?.cashFlowData || !this.comparisonDataB?.cashFlowData) return;
            
            // Destroy existing chart if it exists
            if (this.comparisonCharts?.cashflow) {
                this.comparisonCharts.cashflow.destroy();
            }
            
            const ctx = canvas.getContext('2d');
            
            // Prepare data
            const labels = this.comparisonDataA.cashFlowData.map(item => item.month);
            const dataA = this.comparisonDataA.cashFlowData.map(item => item.balance);
            const dataB = this.comparisonDataB.cashFlowData.map(item => item.balance);
            
            const chart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: this.getScenarioDisplayName(this.comparisonScenarioA),
                            data: dataA,
                            borderColor: '#2563eb',
                            backgroundColor: 'rgba(37, 99, 235, 0.1)',
                            borderWidth: 3,
                            fill: false,
                            tension: 0.4
                        },
                        {
                            label: this.getScenarioDisplayName(this.comparisonScenarioB),
                            data: dataB,
                            borderColor: '#64748b',
                            backgroundColor: 'rgba(100, 116, 139, 0.1)',
                            borderWidth: 3,
                            fill: false,
                            tension: 0.4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: 'Évolution de la Trésorerie - Comparaison',
                            font: { size: 14, weight: 'bold' }
                        },
                        legend: {
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: false,
                            ticks: {
                                callback: function(value) {
                                    return new Intl.NumberFormat('fr-FR', {
                                        style: 'currency',
                                        currency: 'EUR',
                                        notation: 'compact'
                                    }).format(value);
                                }
                            }
                        },
                        x: {
                            display: true,
                            title: {
                                display: true,
                                text: 'Mois'
                            }
                        }
                    },
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    }
                }
            });
            
            // Store chart reference
            if (!this.comparisonCharts) this.comparisonCharts = {};
            this.comparisonCharts.cashflow = chart;
        },
        
        createComparisonStudentsChart() {
            const canvas = document.getElementById('comparisonStudentsChart');
            if (!canvas || !this.comparisonDataA?.studentData || !this.comparisonDataB?.studentData) return;
            
            // Destroy existing chart if it exists
            if (this.comparisonCharts?.students) {
                this.comparisonCharts.students.destroy();
            }
            
            const ctx = canvas.getContext('2d');
            
            // Prepare data
            const labels = this.comparisonDataA.studentData.map((_, index) => `Mois ${index + 1}`);
            const dataA = this.comparisonDataA.studentData.map(item => item.totalStudents);
            const dataB = this.comparisonDataB.studentData.map(item => item.totalStudents);
            
            const chart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: this.getScenarioDisplayName(this.comparisonScenarioA),
                            data: dataA,
                            borderColor: '#10b981',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4
                        },
                        {
                            label: this.getScenarioDisplayName(this.comparisonScenarioB),
                            data: dataB,
                            borderColor: '#f59e0b',
                            backgroundColor: 'rgba(245, 158, 11, 0.1)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: 'Évolution des Étudiants - Comparaison',
                            font: { size: 14, weight: 'bold' }
                        },
                        legend: {
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Nombre d\'étudiants'
                            }
                        },
                        x: {
                            display: true,
                            title: {
                                display: true,
                                text: 'Mois'
                            }
                        }
                    },
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    }
                }
            });
            
            // Store chart reference
            if (!this.comparisonCharts) this.comparisonCharts = {};
            this.comparisonCharts.students = chart;
        },
        
        // Sensitivity Analysis Comparison Methods
        async loadComparisonSensitivity() {
            // If comparison data is not ready, wait for it
            if (!this.comparisonDataA || !this.comparisonDataB) {
                console.log('Comparison data not ready, waiting...');
                
                // Wait a bit and try again
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // If still not ready, try to load comparison data first
                if (!this.comparisonDataA || !this.comparisonDataB) {
                    console.log('Loading comparison data first...');
                    await this.loadComparisonData();
                }
                
                // Final check
                if (!this.comparisonDataA || !this.comparisonDataB) {
                    console.log('Cannot load sensitivity - comparison data unavailable');
                    this.alerts = [{
                        type: 'warning',
                        message: 'Veuillez d\'abord sélectionner deux scénarios pour l\'analyse de sensibilité'
                    }];
                    return;
                }
            }
            
            // Don't reload if we already have sensitivity data
            if (this.comparisonSensitivityA && this.comparisonSensitivityB) {
                console.log('Sensitivity data already loaded');
                return;
            }
            
            try {
                // Key parameters to analyze for sensitivity
                const keyParameters = ['tuitionFee', 'studentsMarch', 'studentsSeptember', 'teacherSalary', 'rent'];
                
                console.log('Loading sensitivity analysis for both scenarios...');
                
                // Run sensitivity analysis for scenario A
                this.comparisonSensitivityA = await this.runScenarioSensitivity(this.comparisonDataA.parameters, keyParameters);
                
                // Run sensitivity analysis for scenario B
                this.comparisonSensitivityB = await this.runScenarioSensitivity(this.comparisonDataB.parameters, keyParameters);
                
                console.log('Sensitivity analysis completed for both scenarios');
                
            } catch (error) {
                console.error('Error in sensitivity analysis:', error);
                this.alerts = [{
                    type: 'danger',
                    message: `Erreur lors de l'analyse de sensibilité: ${error.message}`
                }];
            }
        },
        
        async runScenarioSensitivity(params, variables) {
            const results = {};
            
            for (const variable of variables) {
                try {
                    const engine = new SimulationEngine(params);
                    const sensitivityResults = engine.runSensitivityAnalysis(variable);
                    
                    // Calculate impact metrics
                    const baseResult = sensitivityResults.find(r => r.variation === 0);
                    const impacts = sensitivityResults.map(r => Math.abs(r.finalCash - baseResult.finalCash));
                    const maxImpact = Math.max(...impacts);
                    const avgImpact = impacts.reduce((sum, imp) => sum + imp, 0) / impacts.length;
                    
                    // Calculate risk level
                    let riskLevel = 'Faible';
                    if (maxImpact > 100000) riskLevel = 'Très Élevé';
                    else if (maxImpact > 50000) riskLevel = 'Élevé';
                    else if (maxImpact > 20000) riskLevel = 'Modéré';
                    
                    results[variable] = {
                        maxImpact,
                        avgImpact,
                        riskLevel,
                        sensitivityData: sensitivityResults,
                        variableLabel: this.getVariableLabel(variable)
                    };
                    
                } catch (error) {
                    console.error(`Error analyzing ${variable}:`, error);
                    results[variable] = {
                        maxImpact: 0,
                        avgImpact: 0,
                        riskLevel: 'Erreur',
                        variableLabel: this.getVariableLabel(variable)
                    };
                }
            }
            
            return results;
        },
        
        getSensitivityComparison(variable) {
            if (!this.comparisonSensitivityA || !this.comparisonSensitivityB) return null;
            
            const sensitivityA = this.comparisonSensitivityA[variable];
            const sensitivityB = this.comparisonSensitivityB[variable];
            
            if (!sensitivityA || !sensitivityB) return null;
            
            const impactDiff = sensitivityA.maxImpact - sensitivityB.maxImpact;
            const diffPercent = sensitivityB.maxImpact !== 0 ? ((impactDiff / sensitivityB.maxImpact) * 100).toFixed(1) : '∞';
            
            let comparison = '';
            let riskComparison = '';
            
            if (Math.abs(impactDiff) < 5000) {
                comparison = 'Similaire';
                riskComparison = 'equal';
            } else if (impactDiff > 0) {
                comparison = `+${diffPercent}% plus sensible`;
                riskComparison = 'worse';
            } else {
                comparison = `${diffPercent}% moins sensible`;
                riskComparison = 'better';
            }
            
            return {
                comparison,
                riskComparison,
                impactDiff
            };
        },
        
        getRiskLevelClass(riskLevel) {
            switch(riskLevel) {
                case 'Très Élevé': return 'risk-very-high';
                case 'Élevé': return 'risk-high';
                case 'Modéré': return 'risk-medium';
                case 'Faible': return 'risk-low';
                default: return 'risk-unknown';
            }
        },
        
        // Timeline Comparison Methods
        getTimelineData(scenario) {
            if (!this.comparisonDataA || !this.comparisonDataB) return [];
            
            const data = scenario === 'A' ? this.comparisonDataA : this.comparisonDataB;
            if (!data.cashFlowData || !data.studentData || !data.revenueData || !data.expenseData) return [];
            
            let timelineData = [];
            const maxLength = Math.min(data.cashFlowData.length, data.studentData.length, data.revenueData.length, data.expenseData.length);
            
            for (let i = 0; i < maxLength; i++) {
                const month = {
                    month: data.cashFlowData[i].month,
                    students: data.studentData[i].totalStudents,
                    revenue: data.revenueData[i].total,
                    expenses: data.expenseData[i].total,
                    cashflow: data.cashFlowData[i].balance,
                    milestone: null
                };
                
                // Add milestones
                if (data.breakEvenMonth && i + 1 === data.breakEvenMonth) {
                    month.milestone = '🎯 Point mort';
                } else if (data.cashFlowPositiveMonth && i + 1 === data.cashFlowPositiveMonth) {
                    month.milestone = '💚 Cash flow +';
                } else if (month.cashflow > 0 && (i === 0 || data.cashFlowData[i-1].balance <= 0)) {
                    month.milestone = '✅ Trésorerie +';
                }
                
                timelineData.push(month);
            }
            
            // Filter based on timeline view
            switch (this.timelineView) {
                case 'year1':
                    return timelineData.slice(0, 12);
                case 'year2':
                    return timelineData.slice(12, 24);
                case 'all':
                    return timelineData;
                default:
                    return timelineData.slice(0, 12);
            }
        },
        
        // Combined timeline data for easier template rendering
        getCombinedTimelineData() {
            if (!this.comparisonDataA || !this.comparisonDataB) return [];
            
            const dataA = this.getTimelineData('A');
            const dataB = this.getTimelineData('B');
            
            const combined = [];
            const maxLength = Math.max(dataA.length, dataB.length);
            
            for (let i = 0; i < maxLength; i++) {
                const monthA = dataA[i] || { month: `Mois ${i + 1}`, students: 0, revenue: 0, expenses: 0, cashflow: 0, milestone: null };
                const monthB = dataB[i] || { month: `Mois ${i + 1}`, students: 0, revenue: 0, expenses: 0, cashflow: 0, milestone: null };
                
                combined.push({
                    month: monthA.month,
                    scenarioA: monthA,
                    scenarioB: monthB,
                    differences: {
                        students: monthA.students - monthB.students,
                        revenue: monthA.revenue - monthB.revenue,
                        expenses: monthA.expenses - monthB.expenses,
                        cashflow: monthA.cashflow - monthB.cashflow
                    }
                });
            }
            
            return combined;
        },
        
        getTimelineDiffClass(valueA, valueB) {
            const diff = valueA - valueB;
            if (Math.abs(diff) < 1000) return 'equal';
            return diff > 0 ? 'better' : 'worse';
        },
        
        async runSensitivityAnalysis() {
            try {
                this.stateManager.setUIState({ isCalculating: true });
                
                // Create simulation engine with current params
                const simulationEngine = new SimulationEngine(this.params);
                
                // Run sensitivity analysis with variable-specific ranges
                const results = simulationEngine.runSensitivityAnalysis(this.sensitivityVariable);
                
                this.$nextTick(() => {
                    // Clear existing sensitivity chart first to prevent blank charts
                    if (this.chartManager.charts['sensitivityChart']) {
                        this.chartManager.safeDestroyChart('sensitivityChart');
                    }
                    // Small delay to ensure proper cleanup
                    setTimeout(() => {
                        this.chartManager.createSensitivityChart('sensitivityChart', results, this.sensitivityVariable);
                    }, 100);
                });
                
                // Add insight about sensitivity with more detailed information
                const variableLabel = this.getVariableLabel(this.sensitivityVariable);
                const maxImpact = Math.max(...results.map(r => Math.abs(r.finalCash - results.find(x => x.variation === 0).finalCash)));
                const impactLevel = maxImpact > 50000 ? 'élevé' : maxImpact > 20000 ? 'modéré' : 'faible';
                
                this.stateManager.addAlert({
                    type: 'info',
                    message: `Analyse terminée: ${variableLabel} a un impact ${impactLevel} (±${this.formatCurrency(maxImpact)})`,
                    category: 'analysis'
                });
                
            } catch (error) {
                const errorResult = this.errorHandler.handleError(error, 'sensitivity-analysis', {
                    variable: this.sensitivityVariable,
                    params: this.params
                });
                
                if (errorResult.userNotification && errorResult.userNotification.show) {
                    this.showErrorNotification(errorResult.userNotification);
                }
                
            } finally {
                this.stateManager.setUIState({ isCalculating: false });
            }
        },
        
        async runMonteCarlo() {
            const button = event.target;
            button.disabled = true;
            button.textContent = 'Simulation en cours...';
            
            try {
                this.stateManager.setUIState({ isCalculating: true });
                
                // Use financial service for Monte Carlo simulation
                const results = await this.financialService.runMonteCarlo(this.params, 1000, {
                    studentsMarch: 0.2,      // ±20% variability
                    studentsSeptember: 0.2,   // ±20% variability
                    tuitionFee: 0.1,         // ±10% variability
                    retentionRate: 0.1,      // ±10% variability
                    costs: 0.15              // ±15% variability
                });
                
                this.monteCarloResults = results;
                
                // Add detailed insights from Monte Carlo analysis
                const analysis = results.analysis;
                this.stateManager.addAlert({
                    type: 'success',
                    message: `Monte Carlo: ${analysis.successRate.toFixed(1)}% de réussite sur 1000 scénarios`,
                    category: 'analysis'
                });
                
                if (analysis.successRate < 50) {
                    this.stateManager.addAlert({
                        type: 'warning',
                        message: 'Risque élevé: moins de 50% des scénarios sont rentables',
                        category: 'risk',
                        recommendation: 'Réviser le modèle économique'
                    });
                }
                
            } catch (error) {
                const errorResult = this.errorHandler.handleError(error, 'monte-carlo', {
                    params: this.params,
                    iterations: 1000
                });
                
                if (errorResult.userNotification && errorResult.userNotification.show) {
                    this.showErrorNotification(errorResult.userNotification);
                }
                
            } finally {
                button.disabled = false;
                button.textContent = 'Simulation Monte Carlo (1000 itérations)';
                this.stateManager.setUIState({ isCalculating: false });
            }
        },
        
        
        exportPDF() {
            this.exportManager.exportToPDF(this.params, this.simulationData);
        },
        
        formatCurrency(value) {
            // Handle null/undefined values during app initialization
            if (value === null || value === undefined || isNaN(value)) {
                return '...';
            }
            
            return new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'EUR',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
            }).format(value);
        },
        
        getSensitivityDescription(variable) {
            const descriptions = {
                // Revenue variables
                'tuitionFee': 'Impact des variations de prix sur la rentabilité. Variable critique car elle affecte directement tous les revenus étudiants.',
                'studentsMarch': 'Impact du recrutement de printemps. Les étudiants de Mars génèrent 6 semestres de revenus.',
                'studentsSeptember': 'Impact du recrutement d\'automne. Les étudiants de Septembre génèrent 5 semestres de revenus.',
                'roomRental': 'Impact des revenus VAE (Validation des Acquis de l\'Expérience). Source de revenus complémentaire stable.',
                'apprenticeshipTax': 'Impact de la taxe d\'apprentissage collectée auprès des entreprises. Revenu annuel récurrent.',
                
                // Staff costs
                'teacherSalary': 'Impact des salaires professeurs permanents. Coût fixe majeur qui évolue avec les recrutements.',
                'adminSalary': 'Impact des salaires administratifs. Personnel de support nécessaire au fonctionnement.',
                'externalTeacherRate': 'Impact du taux horaire des intervenants externes. Coût variable selon les besoins pédagogiques.',
                'externalHours': 'Impact du volume d\'heures externes. Permet d\'ajuster la capacité pédagogique sans embauches.',
                
                // Fixed costs
                'rent': 'Impact du loyer. Coût fixe majeur, négociable mais difficile à faire évoluer à court terme.',
                'itEquipment': 'Impact des investissements informatiques. Nécessaire pour la qualité pédagogique en IT.',
                'softwareLicenses': 'Impact des licences logicielles. Coût récurrent pour les outils pédagogiques.',
                'marketing': 'Impact du budget marketing. Essentiel pour le recrutement étudiant.',
                'insurance': 'Impact des assurances. Coût obligatoire mais optimisable par négociation.',
                'supplies': 'Impact des fournitures. Coût variable selon l\'activité.',
                'utilities': 'Impact des charges énergétiques. Coût semi-fixe influencé par l\'inflation.',
                
                // Business assumptions
                'retentionRate': 'Impact du taux de rétention étudiants. Variable cruciale car elle affecte les revenus futurs.',
                'annualGrowth': 'Impact de la croissance du recrutement année après année. Détermine la trajectoire long terme.',
                'inflation': 'Impact de l\'inflation sur tous les coûts. Érosion progressive des marges si non compensée.',
                'paymentDelay': 'Impact des délais de paiement. Affecte la trésorerie et les besoins de financement.',
                'maxCapacity': 'Impact de la capacité maximale. Plafonne la croissance potentielle.',
                
                // Composite variables
                'students': 'Impact combiné du recrutement total (Mars + Septembre). Variable clé de dimensionnement.',
                'costs': 'Impact combiné de l\'ensemble des coûts variables. Teste la sensibilité aux hausses générales.'
            };
            
            return descriptions[variable] || 'Variable non documentée';
        },
        
        getSensitivityCurrentValue(variable) {
            const formatters = {
                'tuitionFee': (val) => this.formatCurrency(val),
                'studentsMarch': (val) => `${val} étudiants`,
                'studentsSeptember': (val) => `${val} étudiants`,
                'roomRental': (val) => this.formatCurrency(val),
                'apprenticeshipTax': (val) => this.formatCurrency(val),
                'teacherSalary': (val) => this.formatCurrency(val),
                'adminSalary': (val) => this.formatCurrency(val),
                'externalTeacherRate': (val) => `${val}€/heure`,
                'externalHours': (val) => `${val} heures`,
                'rent': (val) => this.formatCurrency(val),
                'itEquipment': (val) => this.formatCurrency(val),
                'softwareLicenses': (val) => this.formatCurrency(val),
                'marketing': (val) => this.formatCurrency(val),
                'insurance': (val) => this.formatCurrency(val),
                'supplies': (val) => this.formatCurrency(val),
                'utilities': (val) => this.formatCurrency(val),
                'retentionRate': (val) => `${val}%`,
                'annualGrowth': (val) => `${val}%`,
                'inflation': (val) => `${val}%`,
                'paymentDelay': (val) => `${val} jours`,
                'maxCapacity': (val) => `${val} étudiants`,
                'students': (val) => `${parseInt(this.params.studentsMarch) + parseInt(this.params.studentsSeptember)} étudiants/an`,
                'costs': (val) => 'Variable composite'
            };
            
            if (variable === 'students') {
                return formatters[variable]();
            } else if (variable === 'costs') {
                return formatters[variable]();
            } else if (this.params[variable] !== undefined) {
                const formatter = formatters[variable] || ((val) => val.toString());
                return formatter(this.params[variable]);
            }
            
            return 'Non définie';
        },
        
        getVariableLabel(variable) {
            const labels = {
                // Revenue variables
                'tuitionFee': 'Frais de Scolarité',
                'studentsMarch': 'Étudiants Mars',
                'studentsSeptember': 'Étudiants Septembre',
                'roomRental': 'VAE',
                'apprenticeshipTax': 'Taxe d\'Apprentissage',
                
                // Staff costs
                'teacherSalary': 'Salaire Professeurs',
                'adminSalary': 'Salaire Administratifs',
                'externalTeacherRate': 'Taux Profs Externes',
                'externalHours': 'Heures Externes',
                
                // Fixed costs
                'rent': 'Loyer',
                'itEquipment': 'Équipement IT',
                'softwareLicenses': 'Licences Logicielles',
                'marketing': 'Marketing',
                'insurance': 'Assurances',
                'supplies': 'Fournitures',
                'utilities': 'Utilities',
                
                // Business assumptions
                'retentionRate': 'Taux de Rétention',
                'annualGrowth': 'Croissance Annuelle',
                'inflation': 'Inflation',
                'paymentDelay': 'Délai de Paiement',
                'maxCapacity': 'Capacité Maximum',
                
                // Composite variables
                'students': 'Recrutement Total',
                'costs': 'Coûts Totaux'
            };
            return labels[variable] || variable;
        },
        
        // Phase 1 - Multi-scenario management methods
        saveCurrentScenario(scenarioKey) {
            if (this.scenarios[scenarioKey]) {
                this.scenarios[scenarioKey].params = { ...this.params };
                this.scenarios[scenarioKey].results = this.simulationData ? { ...this.simulationData } : null;
                
                this.stateManager.addAlert({
                    type: 'success',
                    message: `Scénario "${this.scenarios[scenarioKey].name}" sauvegardé`,
                    category: 'scenario'
                });
            }
        },
        
        loadScenario(scenarioKey) {
            if (this.scenarios[scenarioKey] && this.scenarios[scenarioKey].params) {
                // Update current parameters
                Object.assign(this.params, this.scenarios[scenarioKey].params);
                this.activeScenario = scenarioKey;
                
                // Mark all scenarios as inactive, then activate the selected one
                Object.keys(this.scenarios).forEach(key => {
                    this.scenarios[key].isActive = (key === scenarioKey);
                });
                
                // Trigger recalculation
                this.scheduleUpdate();
                
                // Clear and refresh charts after scenario load to prevent blank charts
                setTimeout(() => {
                    if (this.simulationData) {
                        console.log(`🧹 Refreshing charts after scenario load for view: ${this.activeView}`);
                        this.clearChartsForView(this.activeView);
                        setTimeout(() => {
                            this.updateCharts();
                        }, 100);
                    }
                }, 500); // Wait for simulation to complete
                
                this.stateManager.addAlert({
                    type: 'info',
                    message: `Scénario "${this.scenarios[scenarioKey].name}" chargé`,
                    category: 'scenario'
                });
            }
        },
        
        toggleComparisonMode() {
            this.comparisonMode = !this.comparisonMode;
            
            if (this.comparisonMode) {
                // Save current scenario when entering comparison mode
                this.saveCurrentScenario('current');
                
                this.stateManager.addAlert({
                    type: 'info',
                    message: 'Mode comparaison activé - configurez vos scénarios alternatifs',
                    category: 'scenario'
                });
            }
            
            // Refresh charts for comparison mode
            this.$nextTick(() => {
                this.updateCharts();
            });
        },
        
        renameScenario(scenarioKey, newName) {
            if (this.scenarios[scenarioKey] && newName.trim()) {
                this.scenarios[scenarioKey].name = newName.trim();
            }
        },
        
        // Phase 1 - Goal tracking methods
        updateGoalProgress() {
            if (!this.simulationData) return;
            
            // Update breakeven goal
            const breakevenMonth = this.findBreakevenMonth();
            this.goals.breakeven.current = breakevenMonth;
            this.goals.breakeven.achieved = breakevenMonth !== null && breakevenMonth <= this.goals.breakeven.target;
            
            // Update cashflow positive goal
            const positivePeriods = this.findConsecutivePositiveCashflow();
            this.goals.cashflowPositive.current = positivePeriods;
            this.goals.cashflowPositive.achieved = positivePeriods >= this.goals.cashflowPositive.target;
            
            // Update student capacity goal
            const maxStudents = Math.max(...this.simulationData.studentData.map(s => s.totalStudents));
            const capacityRate = (maxStudents / this.params.maxCapacity) * 100;
            this.goals.studentCapacity.current = Math.round(capacityRate);
            this.goals.studentCapacity.achieved = capacityRate >= this.goals.studentCapacity.target;
            
            // Update monthly profit goal
            const avgMonthlyProfit = this.calculateAverageMonthlyProfit();
            this.goals.monthlyProfit.current = avgMonthlyProfit;
            this.goals.monthlyProfit.achieved = avgMonthlyProfit >= this.goals.monthlyProfit.target;
        },
        
        findBreakevenMonth() {
            if (!this.simulationData || !this.simulationData.cashFlow) return null;
            
            for (let i = 0; i < this.simulationData.cashFlow.length; i++) {
                if (this.simulationData.cashFlow[i].total >= this.params.initialCapital) {
                    return i + 1; // Return month number (1-based)
                }
            }
            return null;
        },
        
        findConsecutivePositiveCashflow() {
            if (!this.simulationData || !this.simulationData.cashFlow) return 0;
            
            let maxConsecutive = 0;
            let currentConsecutive = 0;
            
            for (const month of this.simulationData.cashFlow) {
                if (month.monthlyFlow > 0) {
                    currentConsecutive++;
                    maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
                } else {
                    currentConsecutive = 0;
                }
            }
            
            return maxConsecutive;
        },
        
        calculateAverageMonthlyProfit() {
            if (!this.simulationData || !this.simulationData.cashFlow) return 0;
            
            const profits = this.simulationData.cashFlow
                .map(month => month.monthlyFlow)
                .filter(flow => flow > 0);
                
            return profits.length > 0 ? 
                Math.round(profits.reduce((sum, profit) => sum + profit, 0) / profits.length) : 0;
        },
        
        setGoalTarget(goalKey, newTarget) {
            if (this.goals[goalKey]) {
                this.goals[goalKey].target = newTarget;
                this.updateGoalProgress();
            }
        },
        
        getGoalProgressPercentage(goalKey) {
            const goal = this.goals[goalKey];
            if (!goal || goal.current === null) return 0;
            
            if (goal.type === 'timeline') {
                return goal.current ? Math.min((goal.target / goal.current) * 100, 100) : 0;
            } else {
                return Math.min((goal.current / goal.target) * 100, 100);
            }
        },
        
        formatGoalValue(goalKey) {
            const goal = this.goals[goalKey];
            if (!goal || goal.current === null) return 'Non calculé';
            
            switch (goal.type) {
                case 'timeline':
                    return goal.current ? `${goal.current} ${goal.unit}` : 'Non atteint';
                case 'percentage':
                    return `${goal.current}${goal.unit}`;
                case 'value':
                    return this.formatCurrency(goal.current);
                case 'sustained':
                    return `${goal.current} ${goal.unit}`;
                default:
                    return goal.current.toString();
            }
        },
        
        // Phase 1 - Enhanced export methods
        exportExecutiveSummary() {
            if (!this.simulationData) {
                this.stateManager.addAlert({
                    type: 'warning',
                    message: 'Aucune simulation disponible pour l\'export',
                    category: 'export'
                });
                return;
            }
            
            this.exportManager.exportExecutiveSummary(
                this.params, 
                this.simulationData, 
                this.scenarios, 
                this.goals
            );
            
            this.stateManager.addAlert({
                type: 'success',
                message: 'Résumé exécutif PDF généré avec succès',
                category: 'export'
            });
        },
        
        exportScenarioComparison() {
            if (!this.hasMultipleScenarios()) {
                this.stateManager.addAlert({
                    type: 'warning',
                    message: 'Sauvegardez au moins 2 scénarios pour comparer',
                    category: 'export'
                });
                return;
            }
            
            this.exportManager.exportScenarioComparison(this.scenarios, this.params);
            
            this.stateManager.addAlert({
                type: 'success',
                message: 'Comparaison des scénarios exportée avec succès',
                category: 'export'
            });
        },
        
        exportGoalsReport() {
            if (!this.hasGoals()) {
                this.stateManager.addAlert({
                    type: 'warning',
                    message: 'Aucun objectif configuré pour l\'export',
                    category: 'export'
                });
                return;
            }
            
            this.exportManager.exportGoalsReport(this.goals, this.simulationData);
            
            this.stateManager.addAlert({
                type: 'success',
                message: 'Rapport des objectifs exporté avec succès',
                category: 'export'
            });
        },
        
        hasMultipleScenarios() {
            const savedScenarios = Object.values(this.scenarios).filter(s => s.params);
            return savedScenarios.length >= 2;
        },
        
        hasGoals() {
            return Object.keys(this.goals).length > 0 && 
                   Object.values(this.goals).some(goal => goal.current !== null);
        },
        
        // Helper methods for staff statistics in the students view
        getCurrentStudentTeacherRatio() {
            if (!this.simulationData || !this.simulationData.staffData) return 'N/A';
            const lastStaffData = this.simulationData.staffData[this.simulationData.staffData.length - 1];
            return lastStaffData.studentToTeacherRatio.toFixed(1) + ':1';
        },
        
        getCurrentTotalStaff() {
            if (!this.simulationData || !this.simulationData.staffData) return 'N/A';
            const lastStaffData = this.simulationData.staffData[this.simulationData.staffData.length - 1];
            return lastStaffData.totalStaff + ' personnes';
        },
        
        getCurrentTeachingFTE() {
            if (!this.simulationData || !this.simulationData.staffData) return 'N/A';
            const lastStaffData = this.simulationData.staffData[this.simulationData.staffData.length - 1];
            return lastStaffData.totalTeachingFTE.toFixed(1) + ' ETP';
        },
        
        getStudentGrowthRate() {
            if (!this.simulationData || !this.simulationData.studentData) return 'N/A';
            const data = this.simulationData.studentData;
            if (data.length < 24) return 'Données insuffisantes';
            
            const yearStart = data[0].totalStudents;
            const yearEnd = data[Math.min(11, data.length - 1)].totalStudents;
            const growthRate = yearStart > 0 ? ((yearEnd - yearStart) / yearStart) * 100 : 0;
            
            return (growthRate >= 0 ? '+' : '') + growthRate.toFixed(1) + '%';
        },
        
        getCapacityUtilization() {
            if (!this.simulationData || !this.simulationData.studentData) return 'N/A';
            const lastStudentData = this.simulationData.studentData[this.simulationData.studentData.length - 1];
            const maxCapacity = parseInt(this.params.maxCapacity);
            const utilization = maxCapacity > 0 ? (lastStudentData.totalStudents / maxCapacity) * 100 : 0;
            
            return utilization.toFixed(1) + '%';
        },
        
        getTeacherToStudentTrend() {
            if (!this.simulationData || !this.simulationData.staffData) return 'N/A';
            const data = this.simulationData.staffData;
            if (data.length < 12) return 'Données insuffisantes';
            
            const early = data.slice(0, 6).reduce((sum, d) => sum + d.studentToTeacherRatio, 0) / 6;
            const recent = data.slice(-6).reduce((sum, d) => sum + d.studentToTeacherRatio, 0) / 6;
            const trend = recent - early;
            
            if (Math.abs(trend) < 0.1) return 'Stable';
            return trend > 0 ? '↗️ Hausse' : '↘️ Baisse';
        },
        
        getStaffProductivity() {
            if (!this.simulationData || !this.simulationData.staffData || !this.simulationData.revenue) return 'N/A';
            const lastStaff = this.simulationData.staffData[this.simulationData.staffData.length - 1];
            const monthlyRevenue = this.simulationData.revenue[this.simulationData.revenue.length - 1].total;
            
            if (lastStaff.totalStaff === 0) return 'N/A';
            const productivityPerStaff = monthlyRevenue / lastStaff.totalStaff;
            
            return this.formatCurrency(productivityPerStaff) + '/mois';
        },
        
        getMonthsToCapacity() {
            if (!this.simulationData || !this.simulationData.studentData) return 'N/A';
            const data = this.simulationData.studentData;
            const maxCapacity = parseInt(this.params.maxCapacity) * 0.95; // 95% capacity target
            
            for (let i = 0; i < data.length; i++) {
                if (data[i].totalStudents >= maxCapacity) {
                    return (i + 1) + ' mois';
                }
            }
            
            return 'Jamais atteinte';
        },
        
        getDropoutRate() {
            if (!this.simulationData || !this.simulationData.studentData) return 'N/A';
            const data = this.simulationData.studentData;
            if (data.length < 12) return 'Données insuffisantes';
            
            // Calculate average monthly dropout rate over the last year
            const recentData = data.slice(-12);
            const totalDropouts = recentData.reduce((sum, month) => sum + (month.dropouts || 0), 0);
            const avgStudents = recentData.reduce((sum, month) => sum + month.totalStudents, 0) / 12;
            
            if (avgStudents === 0) return '0%';
            const monthlyDropoutRate = (totalDropouts / 12 / avgStudents) * 100;
            
            return monthlyDropoutRate.toFixed(1) + '%';
        },
        
        // Cache Detection and Management
        initializeCacheDetection() {
            console.log('🔍 Initializing cache detection...');
            
            // Set application version (increment this when making changes)
            const APP_VERSION = '2.1.0-cache-fix';
            
            // Check if we're running with cache-busting server
            this.checkCacheBustingServer();
            
            // Store version in sessionStorage to detect cache issues
            const storedVersion = sessionStorage.getItem('budget101_version');
            
            if (storedVersion && storedVersion !== APP_VERSION) {
                console.warn('🔄 Version mismatch detected - forcing cache refresh');
                this.forceCacheRefresh();
            } else {
                sessionStorage.setItem('budget101_version', APP_VERSION);
                console.log('✅ Cache version check passed');
            }
            
            // Periodic cache validation
            this.setupPeriodicCacheValidation();
        },
        
        checkCacheBustingServer() {
            // Check if the server is sending cache-busting headers
            fetch(window.location.href, { method: 'HEAD' })
                .then(response => {
                    const cacheBusterHeader = response.headers.get('X-Cache-Buster');
                    const serverHeader = response.headers.get('X-Server');
                    
                    if (cacheBusterHeader === 'active') {
                        console.log('✅ Cache-busting server detected');
                        window._cacheBustingActive = true;
                    } else {
                        console.warn('⚠️ Cache-busting server not detected - using fallback methods');
                        window._cacheBustingActive = false;
                    }
                    
                    if (serverHeader && serverHeader.includes('Budget101')) {
                        console.log('✅ Budget 101 custom server active');
                    }
                })
                .catch(error => {
                    console.warn('⚠️ Could not verify cache-busting server:', error);
                });
        },
        
        forceCacheRefresh() {
            console.log('🔄 Forcing cache refresh...');
            
            // Clear all storage
            try {
                localStorage.clear();
                sessionStorage.clear();
                console.log('✅ Storage cleared');
            } catch (e) {
                console.warn('⚠️ Could not clear storage:', e);
            }
            
            // Clear service worker caches
            if ('caches' in window) {
                caches.keys().then(cacheNames => {
                    return Promise.all(
                        cacheNames.map(cacheName => {
                            return caches.delete(cacheName);
                        })
                    );
                }).then(() => {
                    console.log('✅ Service worker caches cleared');
                }).catch(e => {
                    console.warn('⚠️ Could not clear service worker caches:', e);
                });
            }
            
            // Force reload with cache bypass
            setTimeout(() => {
                console.log('🔄 Forcing hard refresh...');
                window.location.reload(true);
            }, 1000);
        },
        
        setupPeriodicCacheValidation() {
            // Check for cache issues every 30 seconds
            setInterval(() => {
                this.validateCacheHealth();
            }, 30000);
        },
        
        validateCacheHealth() {
            // Check if critical functions are available
            const criticalChecks = [
                () => typeof this.chartManager !== 'undefined',
                () => typeof this.simulationData !== 'undefined',
                () => typeof window.Chart !== 'undefined',
                () => document.getElementById('dashboardChart') !== null
            ];
            
            const failedChecks = criticalChecks.filter(check => {
                try {
                    return !check();
                } catch (e) {
                    return true;
                }
            });
            
            if (failedChecks.length > 0) {
                console.warn(`⚠️ Cache health check failed: ${failedChecks.length} critical components missing`);
                
                // Show user notification
                this.alerts = [{
                    type: 'warning',
                    message: 'Application incohérente détectée. Rechargement recommandé.',
                    dismissible: false,
                    action: {
                        text: 'Recharger',
                        callback: () => this.forceCacheRefresh()
                    }
                }];
            }
        }
    };
}