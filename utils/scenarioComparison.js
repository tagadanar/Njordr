/**
 * Scenario Comparison Module
 * Allows side-by-side comparison of multiple scenarios
 */
class ScenarioComparison {
    constructor() {
        this.scenarios = new Map();
        this.maxScenarios = 3; // Limit for UI clarity
    }

    /**
     * Add a scenario to comparison
     * @param {string} name - Scenario name
     * @param {Object} params - Complete parameter set
     * @param {Object} results - Simulation results
     */
    addScenario(name, params, results) {
        if (this.scenarios.size >= this.maxScenarios) {
            // Remove oldest scenario
            const firstKey = this.scenarios.keys().next().value;
            this.scenarios.delete(firstKey);
        }

        this.scenarios.set(name, {
            name,
            params: { ...params },
            results: this.extractKeyMetrics(results),
            timestamp: new Date().toISOString()
        });

        return this.getComparison();
    }

    /**
     * Extract key metrics for comparison
     */
    extractKeyMetrics(results) {
        if (!results || !results.metrics) return null;

        const metrics = results.metrics;
        const lastCashFlow = results.cashFlow[results.cashFlow.length - 1];
        const totalRevenue = results.revenue.reduce((sum, r) => sum + r.total, 0);
        const totalExpenses = results.expenses.reduce((sum, e) => sum + (e.totalWithFinancing || e.total), 0);

        return {
            // Financial Health
            finalCash: metrics.currentCash,
            netIncome: metrics.netIncome,
            roi: metrics.roi,
            netMargin: metrics.netMargin,
            
            // Operations
            totalStudents: metrics.totalStudents,
            fillRate: metrics.fillRate,
            monthlyRevenue: metrics.monthlyRevenue,
            monthlyExpenses: metrics.monthlyExpenses,
            
            // Growth & Sustainability
            burnRate: metrics.burnRate,
            runway: metrics.runway,
            breakEvenMonth: metrics.breakEvenMonth,
            cac: metrics.cac,
            ltv: metrics.ltv,
            
            // 5-Year Totals
            totalRevenue,
            totalExpenses,
            totalProfit: totalRevenue - totalExpenses,
            
            // Risk Metrics
            minCashBalance: Math.min(...results.cashFlow.map(cf => cf.balance)),
            monthsNegative: results.cashFlow.filter(cf => cf.balance < 0).length,
            debtBalance: lastCashFlow.debtBalance || 0
        };
    }

    /**
     * Remove a scenario from comparison
     */
    removeScenario(name) {
        this.scenarios.delete(name);
        return this.getComparison();
    }

    /**
     * Clear all scenarios
     */
    clearComparison() {
        this.scenarios.clear();
    }

    /**
     * Get comparison data for display
     */
    getComparison() {
        const comparison = {
            scenarios: Array.from(this.scenarios.values()),
            metrics: this.calculateComparativeMetrics()
        };

        return comparison;
    }

    /**
     * Calculate comparative metrics and rankings
     */
    calculateComparativeMetrics() {
        if (this.scenarios.size < 2) return null;

        const scenarios = Array.from(this.scenarios.values());
        const metrics = {};

        // Define which metrics are "higher is better" vs "lower is better"
        const higherIsBetter = ['finalCash', 'netIncome', 'roi', 'netMargin', 'totalStudents', 
                               'fillRate', 'monthlyRevenue', 'runway', 'ltv', 'totalRevenue', 
                               'totalProfit', 'minCashBalance'];
        
        const lowerIsBetter = ['monthlyExpenses', 'burnRate', 'cac', 'totalExpenses', 
                              'monthsNegative', 'debtBalance'];

        // Calculate best/worst for each metric
        [...higherIsBetter, ...lowerIsBetter].forEach(metric => {
            const values = scenarios.map(s => s.results?.[metric]).filter(v => v != null);
            if (values.length === 0) return;

            const isHigherBetter = higherIsBetter.includes(metric);
            const best = isHigherBetter ? Math.max(...values) : Math.min(...values);
            const worst = isHigherBetter ? Math.min(...values) : Math.max(...values);
            
            metrics[metric] = {
                best,
                worst,
                range: Math.abs(best - worst),
                rankings: scenarios.map(s => {
                    const value = s.results?.[metric];
                    if (value == null) return null;
                    
                    // Calculate relative position (0-100 scale)
                    let score = 0;
                    if (best !== worst) {
                        if (isHigherBetter) {
                            score = ((value - worst) / (best - worst)) * 100;
                        } else {
                            score = ((worst - value) / (worst - best)) * 100;
                        }
                    } else {
                        score = 50; // All equal
                    }
                    
                    return {
                        scenario: s.name,
                        value,
                        score,
                        isBest: value === best
                    };
                })
            };
        });

        // Calculate overall score for each scenario
        const overallScores = scenarios.map(scenario => {
            const scores = Object.values(metrics)
                .map(m => m.rankings.find(r => r?.scenario === scenario.name)?.score || 0)
                .filter(s => !isNaN(s));
            
            const avgScore = scores.length > 0 ? 
                scores.reduce((sum, s) => sum + s, 0) / scores.length : 0;
            
            return {
                scenario: scenario.name,
                score: avgScore,
                rank: 0 // Will be set after sorting
            };
        });

        // Assign ranks
        overallScores.sort((a, b) => b.score - a.score);
        overallScores.forEach((s, i) => s.rank = i + 1);

        return {
            metrics,
            overallScores,
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Generate comparison summary
     */
    generateSummary() {
        const comparison = this.getComparison();
        if (!comparison.metrics) return null;

        const winner = comparison.metrics.overallScores[0];
        const scenarios = Array.from(this.scenarios.values());
        
        const summary = {
            winner: winner.scenario,
            winnerScore: winner.score,
            keyInsights: [],
            recommendations: []
        };

        // Generate insights
        const bestScenario = scenarios.find(s => s.name === winner.scenario);
        
        if (bestScenario?.results?.finalCash > 0) {
            summary.keyInsights.push(`${winner.scenario} maintient une trésorerie positive`);
        }

        if (bestScenario?.results?.breakEvenMonth) {
            summary.keyInsights.push(`Rentabilité atteinte en ${bestScenario.results.breakEvenMonth}`);
        }

        if (bestScenario?.results?.roi > 20) {
            summary.keyInsights.push(`ROI excellent de ${bestScenario.results.roi.toFixed(1)}%`);
        }

        // Generate recommendations based on comparison
        scenarios.forEach(scenario => {
            if (scenario.results?.burnRate > scenario.results?.monthlyRevenue) {
                summary.recommendations.push({
                    scenario: scenario.name,
                    issue: 'Burn rate élevé',
                    suggestion: 'Réduire les coûts ou augmenter les revenus'
                });
            }

            if (scenario.results?.fillRate < 50) {
                summary.recommendations.push({
                    scenario: scenario.name,
                    issue: 'Faible taux de remplissage',
                    suggestion: 'Améliorer le recrutement étudiant'
                });
            }
        });

        return summary;
    }

    /**
     * Export comparison to CSV
     */
    exportToCSV() {
        const scenarios = Array.from(this.scenarios.values());
        if (scenarios.length === 0) return null;

        const headers = ['Metric'];
        scenarios.forEach(s => headers.push(s.name));

        const rows = [];
        const firstResults = scenarios[0].results;
        
        Object.keys(firstResults).forEach(metric => {
            const row = [this.formatMetricName(metric)];
            scenarios.forEach(s => {
                const value = s.results?.[metric];
                row.push(this.formatMetricValue(metric, value));
            });
            rows.push(row);
        });

        // Convert to CSV
        const csv = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        return csv;
    }

    /**
     * Format metric name for display
     */
    formatMetricName(metric) {
        const names = {
            finalCash: 'Trésorerie Finale',
            netIncome: 'Résultat Net',
            roi: 'ROI',
            netMargin: 'Marge Nette',
            totalStudents: 'Étudiants Total',
            fillRate: 'Taux Remplissage',
            monthlyRevenue: 'Revenus Mensuels',
            monthlyExpenses: 'Charges Mensuelles',
            burnRate: 'Burn Rate',
            runway: 'Runway (mois)',
            breakEvenMonth: 'Break-Even',
            cac: 'CAC',
            ltv: 'LTV',
            totalRevenue: 'Revenus Total 5 ans',
            totalExpenses: 'Charges Total 5 ans',
            totalProfit: 'Profit Total 5 ans',
            minCashBalance: 'Trésorerie Min',
            monthsNegative: 'Mois Négatifs',
            debtBalance: 'Dette Restante'
        };
        return names[metric] || metric;
    }

    /**
     * Format metric value for display
     */
    formatMetricValue(metric, value) {
        if (value == null) return 'N/A';
        
        const currencyMetrics = ['finalCash', 'netIncome', 'monthlyRevenue', 'monthlyExpenses', 
                                 'burnRate', 'cac', 'ltv', 'totalRevenue', 'totalExpenses', 
                                 'totalProfit', 'minCashBalance', 'debtBalance'];
        
        const percentMetrics = ['roi', 'netMargin', 'fillRate'];
        
        if (currencyMetrics.includes(metric)) {
            return new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'EUR',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
            }).format(value);
        }
        
        if (percentMetrics.includes(metric)) {
            return `${value.toFixed(1)}%`;
        }
        
        if (metric === 'runway') {
            return value === Infinity ? '∞' : `${value}`;
        }
        
        if (typeof value === 'number') {
            return value.toFixed(0);
        }
        
        return value;
    }
}

// Export for use in app
window.ScenarioComparison = ScenarioComparison;