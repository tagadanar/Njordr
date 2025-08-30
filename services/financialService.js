/**
 * Financial Service - Encapsulates all business logic for financial calculations
 * Provides clean separation between UI and business logic
 */
class FinancialService {
    constructor() {
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache timeout
        this.validationService = new ValidationService();
        this.errorHandler = new ErrorHandler();
        
        // Performance monitoring
        this.performanceMetrics = {
            calculationTimes: [],
            cacheHits: 0,
            cacheMisses: 0
        };
    }

    /**
     * Main method to run complete financial simulation
     * @param {Object} params - Financial parameters
     * @param {Object} options - Simulation options
     * @returns {Promise<Object>} Simulation results
     */
    async calculateSimulation(params, options = {}) {
        const startTime = performance.now();
        
        try {
            // Input validation
            const validation = this.validationService.validateAllParameters(params);
            if (!validation.valid) {
                throw new ValidationError('Parameter validation failed', validation.errors);
            }

            // Check cache first
            const cacheKey = this.generateCacheKey(params, options);
            const cachedResult = this.getCachedResult(cacheKey);
            if (cachedResult) {
                this.performanceMetrics.cacheHits++;
                return this.enrichSimulationResult(cachedResult, { fromCache: true });
            }

            this.performanceMetrics.cacheMisses++;

            // Run simulation
            const simulationEngine = new SimulationEngine(params);
            const result = simulationEngine.runCompleteSimulation();

            // Enrich result with additional metrics
            const enrichedResult = this.enrichSimulationResult(result, {
                calculationTime: performance.now() - startTime,
                fromCache: false,
                validation: validation
            });

            // Cache result
            this.setCachedResult(cacheKey, enrichedResult);

            // Update performance metrics
            this.updatePerformanceMetrics(performance.now() - startTime);

            return enrichedResult;

        } catch (error) {
            // Use error handler for comprehensive error management
            const errorResult = this.errorHandler.handleError(error, 'financial-service', {
                params,
                options,
                calculationTime: performance.now() - startTime
            });

            if (errorResult.fallbackData) {
                return this.enrichSimulationResult(errorResult.fallbackData, {
                    error: error.message,
                    fallback: true
                });
            }

            throw error;
        }
    }

    /**
     * Run sensitivity analysis on a specific parameter
     * @param {Object} baseParams - Base parameters
     * @param {string} variable - Variable to analyze
     * @param {Array} range - Range of variations to test
     * @returns {Promise<Array>} Sensitivity analysis results
     */
    async runSensitivityAnalysis(baseParams, variable, range = [-30, -20, -10, 0, 10, 20, 30]) {
        try {
            const results = [];
            
            for (const variation of range) {
                const modifiedParams = this.applyVariation(baseParams, variable, variation);
                const simulation = await this.calculateSimulation(modifiedParams, { 
                    skipCache: true,
                    sensitivity: true 
                });
                
                results.push({
                    variation,
                    finalCash: simulation.cashFlow[simulation.cashFlow.length - 1].balance,
                    netIncome: simulation.metrics.netIncome,
                    roi: simulation.metrics.roi,
                    breakEvenMonth: simulation.metrics.breakEvenMonth
                });
            }

            return results;

        } catch (error) {
            throw new CalculationError(`Sensitivity analysis failed for ${variable}: ${error.message}`, 'sensitivity');
        }
    }

    /**
     * Run Monte Carlo simulation
     * @param {Object} baseParams - Base parameters  
     * @param {number} iterations - Number of iterations
     * @param {Object} variabilityConfig - Variability configuration
     * @returns {Promise<Object>} Monte Carlo results
     */
    async runMonteCarlo(baseParams, iterations = 1000, variabilityConfig = {}) {
        try {
            const results = [];
            const defaultVariability = {
                studentsMarch: 0.2,      // ±20% variability
                studentsSeptember: 0.2,   // ±20% variability
                tuitionFee: 0.1,         // ±10% variability
                retentionRate: 0.1,      // ±10% variability
                costs: 0.15              // ±15% variability
            };

            const variability = { ...defaultVariability, ...variabilityConfig };

            for (let i = 0; i < iterations; i++) {
                const randomParams = this.generateRandomParams(baseParams, variability);
                const simulation = await this.calculateSimulation(randomParams, { 
                    skipCache: true,
                    monteCarlo: true 
                });

                results.push({
                    iteration: i + 1,
                    finalCash: simulation.cashFlow[simulation.cashFlow.length - 1].balance,
                    netIncome: simulation.metrics.netIncome,
                    roi: simulation.metrics.roi,
                    breakEven: simulation.metrics.breakEvenMonth !== null,
                    params: randomParams
                });
            }

            // Analyze results
            const analysis = this.analyzeMonteCarloResults(results);
            
            return {
                results,
                analysis,
                iterations,
                variability
            };

        } catch (error) {
            throw new CalculationError(`Monte Carlo simulation failed: ${error.message}`, 'monte-carlo');
        }
    }

    /**
     * Calculate financial ratios and KPIs
     * @param {Object} simulationData - Simulation results
     * @returns {Object} Financial ratios and KPIs
     */
    calculateFinancialRatios(simulationData) {
        try {
            const metrics = simulationData.metrics;
            const lastMonth = simulationData.cashFlow[simulationData.cashFlow.length - 1];
            
            return {
                // Liquidity ratios
                currentRatio: lastMonth.balance / metrics.monthlyExpenses,
                quickRatio: lastMonth.balance / (metrics.monthlyExpenses * 0.8),
                cashRatio: lastMonth.balance / metrics.monthlyExpenses,
                
                // Profitability ratios
                grossMargin: ((metrics.monthlyRevenue - metrics.monthlyExpenses) / metrics.monthlyRevenue) * 100,
                netMargin: metrics.netMargin,
                returnOnAssets: (metrics.netIncome / metrics.totalAssets) * 100,
                returnOnEquity: metrics.roi,
                
                // Efficiency ratios
                assetTurnover: metrics.monthlyRevenue * 12 / metrics.totalAssets,
                inventoryTurnover: null, // Not applicable for service business
                receivablesTurnover: metrics.monthlyRevenue * 12 / (lastMonth.accountsReceivable || 1),
                
                // Leverage ratios
                debtToEquity: metrics.debtRatio,
                debtToAssets: metrics.debtRatio / (1 + metrics.debtRatio),
                interestCoverage: metrics.ebitda / (metrics.interestExpense || 1),
                
                // Business-specific ratios
                studentCapacityUtilization: metrics.fillRate,
                revenuePerStudent: metrics.monthlyRevenue / metrics.totalStudents,
                costPerStudent: metrics.monthlyExpenses / metrics.totalStudents,
                customerLifetimeValue: metrics.ltv,
                customerAcquisitionCost: metrics.cac,
                ltvToCacRatio: metrics.ltv / metrics.cac,
                
                // Growth ratios
                monthlyGrowthRate: this.calculateGrowthRate(simulationData.studentData),
                burnRate: metrics.burnRate,
                runwayMonths: metrics.runway
            };

        } catch (error) {
            throw new CalculationError(`Financial ratios calculation failed: ${error.message}`, 'ratios');
        }
    }

    /**
     * Generate cache key for simulation parameters
     * @param {Object} params - Parameters
     * @param {Object} options - Options
     * @returns {string} Cache key
     */
    generateCacheKey(params, options = {}) {
        const sortedParams = Object.keys(params).sort().reduce((sorted, key) => {
            sorted[key] = params[key];
            return sorted;
        }, {});

        const keyObject = {
            params: sortedParams,
            options: options
        };

        return btoa(JSON.stringify(keyObject)).replace(/[^a-zA-Z0-9]/g, '');
    }

    /**
     * Get cached simulation result
     * @param {string} cacheKey - Cache key
     * @returns {Object|null} Cached result or null
     */
    getCachedResult(cacheKey) {
        const cached = this.cache.get(cacheKey);
        if (!cached) return null;

        // Check if cache has expired
        if (Date.now() - cached.timestamp > this.cacheTimeout) {
            this.cache.delete(cacheKey);
            return null;
        }

        return cached.data;
    }

    /**
     * Set cached simulation result
     * @param {string} cacheKey - Cache key
     * @param {Object} result - Result to cache
     */
    setCachedResult(cacheKey, result) {
        // Limit cache size to prevent memory leaks
        if (this.cache.size > 100) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }

        this.cache.set(cacheKey, {
            data: result,
            timestamp: Date.now()
        });
    }

    /**
     * Enrich simulation result with additional metadata
     * @param {Object} result - Base simulation result
     * @param {Object} metadata - Additional metadata
     * @returns {Object} Enriched result
     */
    enrichSimulationResult(result, metadata = {}) {
        return {
            ...result,
            metadata: {
                timestamp: new Date().toISOString(),
                version: '1.0',
                ...metadata
            },
            ratios: this.calculateFinancialRatios(result),
            insights: this.generateBusinessInsights(result)
        };
    }

    /**
     * Generate business insights from simulation data
     * @param {Object} simulationData - Simulation results
     * @returns {Array} Business insights
     */
    generateBusinessInsights(simulationData) {
        const insights = [];
        const metrics = simulationData.metrics;

        // Cash flow insights
        if (metrics.runway < 6 && metrics.runway !== Infinity) {
            insights.push({
                type: 'critical',
                category: 'cash_flow',
                message: `Runway critique: ${metrics.runway} mois restants`,
                recommendation: 'Réduire les coûts ou augmenter les revenus prioritairement'
            });
        }

        // Student insights
        if (metrics.fillRate < 50) {
            insights.push({
                type: 'opportunity',
                category: 'growth',
                message: `Faible utilisation de la capacité: ${metrics.fillRate.toFixed(1)}%`,
                recommendation: 'Intensifier le marketing et le recrutement'
            });
        }

        // Profitability insights
        if (metrics.netMargin < 5) {
            insights.push({
                type: 'warning',
                category: 'profitability',
                message: `Marge nette faible: ${metrics.netMargin.toFixed(1)}%`,
                recommendation: 'Optimiser la structure de coûts ou augmenter les prix'
            });
        }

        // LTV/CAC insights
        if (metrics.ltv / metrics.cac < 3) {
            insights.push({
                type: 'warning',
                category: 'unit_economics',
                message: `Ratio LTV/CAC faible: ${(metrics.ltv / metrics.cac).toFixed(1)}`,
                recommendation: 'Améliorer la rétention ou réduire les coûts d\'acquisition'
            });
        }

        return insights;
    }

    /**
     * Apply variation to a parameter for sensitivity analysis
     * @param {Object} baseParams - Base parameters
     * @param {string} variable - Variable to modify
     * @param {number} variation - Percentage variation
     * @returns {Object} Modified parameters
     */
    applyVariation(baseParams, variable, variation) {
        const modifiedParams = { ...baseParams };

        switch (variable) {
            case 'tuitionFee':
                modifiedParams.tuitionFee = parseFloat(baseParams.tuitionFee) * (1 + variation / 100);
                break;
            case 'students':
                modifiedParams.studentsMarch = Math.round(parseInt(baseParams.studentsMarch) * (1 + variation / 100));
                modifiedParams.studentsSeptember = Math.round(parseInt(baseParams.studentsSeptember) * (1 + variation / 100));
                break;
            case 'retention':
                modifiedParams.retentionRate = Math.min(100, Math.max(0, parseFloat(baseParams.retentionRate) + variation));
                break;
            case 'costs':
                modifiedParams.rent = parseFloat(baseParams.rent) * (1 + variation / 100);
                modifiedParams.teacherSalary = parseFloat(baseParams.teacherSalary) * (1 + variation / 100);
                modifiedParams.adminSalary = parseFloat(baseParams.adminSalary) * (1 + variation / 100);
                break;
        }

        return modifiedParams;
    }

    /**
     * Generate random parameters for Monte Carlo simulation
     * @param {Object} baseParams - Base parameters
     * @param {Object} variability - Variability configuration
     * @returns {Object} Random parameters
     */
    generateRandomParams(baseParams, variability) {
        const randomParams = { ...baseParams };

        // Apply random variations
        Object.keys(variability).forEach(param => {
            if (baseParams[param] !== undefined) {
                const variation = (Math.random() - 0.5) * 2 * variability[param];
                
                if (param === 'studentsMarch' || param === 'studentsSeptember') {
                    randomParams[param] = Math.max(0, Math.round(parseInt(baseParams[param]) * (1 + variation)));
                } else if (param === 'retentionRate') {
                    randomParams[param] = Math.min(100, Math.max(50, parseFloat(baseParams[param]) * (1 + variation)));
                } else {
                    randomParams[param] = Math.max(0, parseFloat(baseParams[param]) * (1 + variation));
                }
            }
        });

        return randomParams;
    }

    /**
     * Analyze Monte Carlo simulation results
     * @param {Array} results - Monte Carlo results
     * @returns {Object} Analysis
     */
    analyzeMonteCarloResults(results) {
        const finalCashValues = results.map(r => r.finalCash).sort((a, b) => a - b);
        const roiValues = results.map(r => r.roi).sort((a, b) => a - b);
        const successfulRuns = results.filter(r => r.finalCash > 0).length;

        return {
            successRate: (successfulRuns / results.length) * 100,
            
            finalCash: {
                min: Math.min(...finalCashValues),
                max: Math.max(...finalCashValues),
                median: finalCashValues[Math.floor(finalCashValues.length / 2)],
                percentile5: finalCashValues[Math.floor(finalCashValues.length * 0.05)],
                percentile95: finalCashValues[Math.floor(finalCashValues.length * 0.95)],
                mean: finalCashValues.reduce((sum, val) => sum + val, 0) / finalCashValues.length
            },
            
            roi: {
                min: Math.min(...roiValues),
                max: Math.max(...roiValues),
                median: roiValues[Math.floor(roiValues.length / 2)],
                percentile5: roiValues[Math.floor(roiValues.length * 0.05)],
                percentile95: roiValues[Math.floor(roiValues.length * 0.95)],
                mean: roiValues.reduce((sum, val) => sum + val, 0) / roiValues.length
            },
            
            breakEvenRate: (results.filter(r => r.breakEven).length / results.length) * 100
        };
    }

    /**
     * Calculate growth rate from student data
     * @param {Array} studentData - Student data over time
     * @returns {number} Monthly growth rate percentage
     */
    calculateGrowthRate(studentData) {
        if (!studentData || studentData.length < 2) return 0;

        const firstMonth = studentData[0].totalStudents;
        const lastMonth = studentData[studentData.length - 1].totalStudents;
        const months = studentData.length;

        if (firstMonth === 0) return 0;

        return (Math.pow(lastMonth / firstMonth, 1 / months) - 1) * 100;
    }

    /**
     * Update performance metrics
     * @param {number} calculationTime - Time taken for calculation
     */
    updatePerformanceMetrics(calculationTime) {
        this.performanceMetrics.calculationTimes.push(calculationTime);
        
        // Keep only last 100 measurements
        if (this.performanceMetrics.calculationTimes.length > 100) {
            this.performanceMetrics.calculationTimes = this.performanceMetrics.calculationTimes.slice(-100);
        }
    }

    /**
     * Get performance statistics
     * @returns {Object} Performance statistics
     */
    getPerformanceStats() {
        const times = this.performanceMetrics.calculationTimes;
        
        return {
            averageCalculationTime: times.reduce((sum, time) => sum + time, 0) / times.length,
            minCalculationTime: Math.min(...times),
            maxCalculationTime: Math.max(...times),
            cacheHitRate: this.performanceMetrics.cacheHits / (this.performanceMetrics.cacheHits + this.performanceMetrics.cacheMisses) * 100,
            totalCalculations: this.performanceMetrics.cacheHits + this.performanceMetrics.cacheMisses,
            cacheSize: this.cache.size
        };
    }

    /**
     * Clear cache and reset performance metrics
     */
    reset() {
        this.cache.clear();
        this.performanceMetrics = {
            calculationTimes: [],
            cacheHits: 0,
            cacheMisses: 0
        };
    }
}

// Make FinancialService globally available
window.FinancialService = FinancialService;