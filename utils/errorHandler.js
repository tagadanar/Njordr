/**
 * Comprehensive error handling service for Budget 101
 * Provides graceful error recovery, user-friendly messages, and fallback behaviors
 */
class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.errorCategories = this.initializeErrorCategories();
        this.fallbackData = this.initializeFallbackData();
        this.retryConfig = {
            maxRetries: 3,
            baseDelay: 1000,
            maxDelay: 5000
        };
    }

    /**
     * Initialize error categories and their handling strategies
     */
    initializeErrorCategories() {
        return {
            VALIDATION_ERROR: {
                severity: 'warning',
                userMessage: 'Paramètres invalides détectés',
                recoverable: true,
                showToUser: true
            },
            CALCULATION_ERROR: {
                severity: 'error',
                userMessage: 'Erreur dans les calculs financiers',
                recoverable: true,
                showToUser: true
            },
            CHART_ERROR: {
                severity: 'warning',
                userMessage: 'Erreur d\'affichage des graphiques',
                recoverable: true,
                showToUser: false
            },
            NETWORK_ERROR: {
                severity: 'error',
                userMessage: 'Erreur de connexion',
                recoverable: true,
                showToUser: true
            },
            DATA_ERROR: {
                severity: 'error',
                userMessage: 'Erreur de données',
                recoverable: false,
                showToUser: true
            },
            SYSTEM_ERROR: {
                severity: 'critical',
                userMessage: 'Erreur système',
                recoverable: false,
                showToUser: true
            }
        };
    }

    /**
     * Initialize fallback data for graceful degradation
     */
    initializeFallbackData() {
        return {
            defaultParams: {
                tuitionFee: 4000,
                studentsMarch: 10,
                studentsSeptember: 15,
                initialCapital: 100000,
                retentionRate: 90,
                annualGrowth: 10,
                inflation: 2.5
            },
            emptySimulation: {
                metrics: {
                    currentCash: 0,
                    totalStudents: 0,
                    monthlyRevenue: 0,
                    monthlyExpenses: 0,
                    netMargin: 0,
                    breakEvenMonth: 'Non calculé'
                },
                alerts: [{
                    type: 'warning',
                    message: 'Données en mode dégradé - Vérifiez vos paramètres'
                }],
                cashFlow: [],
                studentData: [],
                revenue: [],
                expenses: []
            }
        };
    }

    /**
     * Main error handling method
     * @param {Error} error - The error to handle
     * @param {string} context - Context where error occurred
     * @param {Object} additionalData - Additional data for error handling
     * @returns {Object} Error handling result
     */
    handleError(error, context = 'unknown', additionalData = {}) {
        const errorInfo = this.categorizeError(error, context);
        this.logError(errorInfo, additionalData);

        const handlingStrategy = this.getHandlingStrategy(errorInfo);
        const result = this.executeHandlingStrategy(handlingStrategy, errorInfo, additionalData);

        return result;
    }

    /**
     * Categorize error based on type and context
     * @param {Error} error - The error to categorize
     * @param {string} context - Context where error occurred
     * @returns {Object} Categorized error information
     */
    categorizeError(error, context) {
        let category = 'SYSTEM_ERROR';

        if (error.name === 'ValidationError' || context.includes('validation')) {
            category = 'VALIDATION_ERROR';
        } else if (error.message.includes('calculation') || context.includes('simulation')) {
            category = 'CALCULATION_ERROR';
        } else if (error.message.includes('chart') || context.includes('chart')) {
            category = 'CHART_ERROR';
        } else if (error.message.includes('fetch') || error.message.includes('network')) {
            category = 'NETWORK_ERROR';
        } else if (error.message.includes('data') || context.includes('import')) {
            category = 'DATA_ERROR';
        }

        return {
            category,
            originalError: error,
            context,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href
        };
    }

    /**
     * Log error for debugging and monitoring
     * @param {Object} errorInfo - Categorized error information
     * @param {Object} additionalData - Additional data
     */
    logError(errorInfo, additionalData) {
        const logEntry = {
            ...errorInfo,
            additionalData,
            stackTrace: errorInfo.originalError.stack
        };

        this.errorLog.push(logEntry);

        // Keep only last 100 errors to prevent memory leaks
        if (this.errorLog.length > 100) {
            this.errorLog = this.errorLog.slice(-100);
        }

        // Console logging for development
        // Browser-compatible development check (no process.env available)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            console.group(`🚨 Error: ${errorInfo.category}`);
            console.error('Original Error:', errorInfo.originalError);
            console.log('Context:', errorInfo.context);
            console.log('Additional Data:', additionalData);
            console.groupEnd();
        }
    }

    /**
     * Get handling strategy based on error category
     * @param {Object} errorInfo - Categorized error information
     * @returns {Object} Handling strategy
     */
    getHandlingStrategy(errorInfo) {
        const categoryConfig = this.errorCategories[errorInfo.category];
        
        return {
            ...categoryConfig,
            shouldRetry: categoryConfig.recoverable && !errorInfo.context.includes('retry'),
            fallbackAction: this.getFallbackAction(errorInfo.category),
            userNotification: this.getUserNotification(errorInfo)
        };
    }

    /**
     * Get fallback action for error category
     * @param {string} category - Error category
     * @returns {Function} Fallback action
     */
    getFallbackAction(category) {
        const fallbackActions = {
            VALIDATION_ERROR: () => this.fallbackData.defaultParams,
            CALCULATION_ERROR: () => this.fallbackData.emptySimulation,
            CHART_ERROR: () => this.retryChartRender.bind(this),
            NETWORK_ERROR: () => this.useOfflineMode.bind(this),
            DATA_ERROR: () => this.fallbackData.defaultParams,
            SYSTEM_ERROR: () => this.showSystemErrorPage.bind(this)
        };

        return fallbackActions[category] || (() => null);
    }

    /**
     * Get user-friendly notification for error
     * @param {Object} errorInfo - Categorized error information
     * @returns {Object} User notification
     */
    getUserNotification(errorInfo) {
        const categoryConfig = this.errorCategories[errorInfo.category];
        
        return {
            show: categoryConfig.showToUser,
            type: categoryConfig.severity === 'critical' ? 'danger' : 
                  categoryConfig.severity === 'error' ? 'warning' : 'info',
            title: this.getErrorTitle(errorInfo.category),
            message: categoryConfig.userMessage,
            actions: this.getErrorActions(errorInfo.category)
        };
    }

    /**
     * Get error title based on category
     * @param {string} category - Error category
     * @returns {string} Error title
     */
    getErrorTitle(category) {
        const titles = {
            VALIDATION_ERROR: 'Paramètres à corriger',
            CALCULATION_ERROR: 'Erreur de calcul',
            CHART_ERROR: 'Problème d\'affichage',
            NETWORK_ERROR: 'Connexion interrompue',
            DATA_ERROR: 'Données incorrectes',
            SYSTEM_ERROR: 'Erreur technique'
        };
        return titles[category] || 'Erreur';
    }

    /**
     * Get available actions for error recovery
     * @param {string} category - Error category
     * @returns {Array} Available actions
     */
    getErrorActions(category) {
        const actions = {
            VALIDATION_ERROR: [
                { label: 'Corriger automatiquement', action: 'auto-correct' },
                { label: 'Voir les détails', action: 'show-details' }
            ],
            CALCULATION_ERROR: [
                { label: 'Réessayer', action: 'retry' },
                { label: 'Valeurs par défaut', action: 'use-defaults' }
            ],
            CHART_ERROR: [
                { label: 'Actualiser', action: 'refresh-charts' }
            ],
            NETWORK_ERROR: [
                { label: 'Réessayer', action: 'retry' },
                { label: 'Mode hors ligne', action: 'offline-mode' }
            ],
            DATA_ERROR: [
                { label: 'Charger exemple', action: 'load-example' }
            ]
        };
        return actions[category] || [];
    }

    /**
     * Execute the determined handling strategy
     * @param {Object} strategy - Handling strategy
     * @param {Object} errorInfo - Error information
     * @param {Object} additionalData - Additional data
     * @returns {Object} Handling result
     */
    executeHandlingStrategy(strategy, errorInfo, additionalData) {
        const result = {
            success: false,
            fallbackData: null,
            userNotification: strategy.userNotification,
            shouldRetry: strategy.shouldRetry,
            error: errorInfo
        };

        try {
            // Execute fallback action
            if (strategy.fallbackAction) {
                const fallbackResult = strategy.fallbackAction();
                if (fallbackResult && typeof fallbackResult === 'object') {
                    result.fallbackData = fallbackResult;
                    result.success = true;
                }
            }

            // Handle specific recovery actions
            if (additionalData.recoveryAction) {
                this.executeRecoveryAction(additionalData.recoveryAction, result);
            }

        } catch (fallbackError) {
            console.error('Fallback action failed:', fallbackError);
            result.fallbackData = this.fallbackData.emptySimulation;
        }

        return result;
    }

    /**
     * Execute specific recovery action
     * @param {string} action - Recovery action to execute
     * @param {Object} result - Result object to modify
     */
    executeRecoveryAction(action, result) {
        switch (action) {
            case 'auto-correct':
                // This would integrate with ValidationService to auto-correct parameters
                break;
            case 'retry':
                result.shouldRetry = true;
                break;
            case 'refresh-charts':
                // Signal to refresh all charts
                result.refreshCharts = true;
                break;
            case 'offline-mode':
                result.offlineMode = true;
                break;
            case 'load-example':
                result.fallbackData = this.fallbackData.defaultParams;
                break;
        }
    }

    /**
     * Retry mechanism with exponential backoff
     * @param {Function} operation - Operation to retry
     * @param {number} attempt - Current attempt number
     * @returns {Promise} Operation result
     */
    async retryWithBackoff(operation, attempt = 1) {
        try {
            return await operation();
        } catch (error) {
            if (attempt >= this.retryConfig.maxRetries) {
                throw error;
            }

            const delay = Math.min(
                this.retryConfig.baseDelay * Math.pow(2, attempt - 1),
                this.retryConfig.maxDelay
            );

            await this.sleep(delay);
            return this.retryWithBackoff(operation, attempt + 1);
        }
    }

    /**
     * Chart rendering retry mechanism
     * @param {string} chartId - Chart ID to retry
     * @param {Object} data - Chart data
     * @returns {boolean} Success status
     */
    async retryChartRender(chartId, data) {
        try {
            await this.retryWithBackoff(async () => {
                if (window.chartManager) {
                    // Destroy existing chart if it exists
                    if (window.chartManager.charts[chartId]) {
                        window.chartManager.charts[chartId].destroy();
                        delete window.chartManager.charts[chartId];
                    }
                    
                    // Wait a bit for cleanup
                    await this.sleep(100);
                    
                    // Recreate chart
                    const canvas = document.getElementById(chartId);
                    if (!canvas) throw new Error(`Canvas ${chartId} not found`);
                    
                    // Clear canvas
                    const ctx = canvas.getContext('2d');
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    
                    // Recreate chart based on type
                    switch (chartId) {
                        case 'dashboardChart':
                            window.chartManager.createDashboardChart(chartId, data);
                            break;
                        case 'cashflowChart':
                            window.chartManager.createCashFlowChart(chartId, data);
                            break;
                        // Add other chart types as needed
                    }
                }
            });
            return true;
        } catch (error) {
            console.error(`Failed to retry chart render for ${chartId}:`, error);
            return false;
        }
    }

    /**
     * Enable offline mode with cached data
     */
    useOfflineMode() {
        return {
            mode: 'offline',
            message: 'Fonctionnement en mode hors ligne avec données mises en cache',
            data: this.getLastValidData()
        };
    }

    /**
     * Show system error page
     */
    showSystemErrorPage() {
        return {
            mode: 'error',
            message: 'Une erreur technique est survenue. Veuillez recharger la page.',
            actions: ['reload']
        };
    }

    /**
     * Get last valid simulation data
     * @returns {Object} Last valid data or fallback
     */
    getLastValidData() {
        // This would integrate with data persistence to get last valid state
        return this.fallbackData.emptySimulation;
    }

    /**
     * Utility sleep function
     * @param {number} ms - Milliseconds to sleep
     * @returns {Promise} Sleep promise
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get error statistics for monitoring
     * @returns {Object} Error statistics
     */
    getErrorStats() {
        const stats = {
            total: this.errorLog.length,
            byCategory: {},
            recentErrors: this.errorLog.slice(-10),
            errorRate: 0
        };

        // Count by category
        this.errorLog.forEach(error => {
            const category = error.category;
            stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;
        });

        // Calculate error rate (errors per hour in last 24h)
        const last24h = Date.now() - (24 * 60 * 60 * 1000);
        const recentErrors = this.errorLog.filter(error => 
            new Date(error.timestamp).getTime() > last24h
        );
        stats.errorRate = recentErrors.length / 24;

        return stats;
    }

    /**
     * Clear error log (for testing or maintenance)
     */
    clearErrorLog() {
        this.errorLog = [];
    }
}

// Custom error classes
class ValidationError extends Error {
    constructor(message, errors = []) {
        super(message);
        this.name = 'ValidationError';
        this.errors = errors;
    }
}

class CalculationError extends Error {
    constructor(message, context = '') {
        super(message);
        this.name = 'CalculationError';
        this.context = context;
    }
}

class ChartError extends Error {
    constructor(message, chartId = '') {
        super(message);
        this.name = 'ChartError';
        this.chartId = chartId;
    }
}

// Make classes globally available
window.ErrorHandler = ErrorHandler;
window.ValidationError = ValidationError;
window.CalculationError = CalculationError;
window.ChartError = ChartError;