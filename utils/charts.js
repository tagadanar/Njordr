class ChartManager {
    constructor() {
        this.charts = {};
        this.chartConfigs = {}; // Store chart configurations for updates
        this.updateQueue = new Map(); // Queue for pending chart updates
        this.isUpdating = new Map(); // Track which charts are updating
        this.destroyingCharts = new Set(); // Track charts being destroyed
        this.updateTimeouts = new Map(); // Debounce timeouts per chart
        
        // SMART RECURSION PREVENTION
        this.lastUpdateTime = 0; // Track timing between updates
        this.updateAttempts = new Map(); // Track update attempts per chart
        this.maxUpdateAttempts = 3; // Maximum attempts before giving up
        this.emergencyResetTimeout = null; // Emergency reset mechanism
        this.appUpdatesInProgress = 0; // Count of app-level updates
        this.updateHistory = []; // Recent update timestamps
        this.maxHistorySize = 10; // Keep last 10 update times
        this.defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('fr-FR', {
                                    style: 'currency',
                                    currency: 'EUR',
                                    minimumFractionDigits: 0
                                }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return new Intl.NumberFormat('fr-FR', {
                                style: 'currency',
                                currency: 'EUR',
                                minimumFractionDigits: 0,
                                notation: 'compact'
                            }).format(value);
                        }
                    }
                }
            }
        };
    }

    /**
     * Safely destroy a chart with recursion prevention
     */
    safeDestroyChart(canvasId) {
        if (this.destroyingCharts.has(canvasId)) {
            return; // Already destroying, prevent recursion
        }
        
        this.destroyingCharts.add(canvasId);
        
        try {
            const chart = this.charts[canvasId];
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
                delete this.charts[canvasId];
            }
        } catch (error) {
            console.warn(`Error destroying chart ${canvasId}:`, error);
        } finally {
            // Remove from destroying set after a delay
            setTimeout(() => {
                this.destroyingCharts.delete(canvasId);
            }, 100);
        }
    }
    
    /**
     * Clear all charts and reset state
     */
    clearAllCharts() {
        Object.keys(this.charts).forEach(canvasId => {
            this.safeDestroyChart(canvasId);
        });
        
        this.updateQueue.clear();
        this.isUpdating.clear();
        this.updateAttempts.clear();
    }

    /**
     * Debounced chart update with queue management
     */
    scheduleChartUpdate(canvasId, updateFn, delay = 150) {
        // Clear any existing timeout for this chart
        if (this.updateTimeouts.has(canvasId)) {
            clearTimeout(this.updateTimeouts.get(canvasId));
        }
        
        // Schedule new update
        const timeout = setTimeout(() => {
            this.updateTimeouts.delete(canvasId);
            this.executeChartUpdate(canvasId, updateFn);
        }, delay);
        
        this.updateTimeouts.set(canvasId, timeout);
    }

    /**
     * Execute chart update with enhanced recursion prevention
     */
    async executeChartUpdate(canvasId, updateFn) {
        // ENHANCED RECURSION PREVENTION
        if (this.emergencyResetTimeout) {
            console.warn('Emergency reset in progress, skipping chart update');
            return;
        }
        
        // Check for recursion risk based on timing and attempts
        if (this.isRecursionRisk()) {
            console.warn('Recursion risk detected, queuing chart update');
            this.updateQueue.set(canvasId, updateFn);
            return;
        }
        
        // Prevent concurrent updates on the same chart
        if (this.isUpdating.get(canvasId) || this.destroyingCharts.has(canvasId)) {
            // Queue the update for later
            this.updateQueue.set(canvasId, updateFn);
            return;
        }
        
        this.isUpdating.set(canvasId, true);
        
        try {
            await updateFn();
            
            // Process any queued updates with additional safety
            if (this.updateQueue.has(canvasId) && !this.emergencyResetTimeout) {
                const queuedUpdate = this.updateQueue.get(canvasId);
                this.updateQueue.delete(canvasId);
                // Schedule the queued update with a longer delay for stability
                setTimeout(() => {
                    if (!this.emergencyResetTimeout) {
                        this.executeChartUpdate(canvasId, queuedUpdate);
                    }
                }, 200);
            }
        } catch (error) {
            console.error(`Chart update failed for ${canvasId}:`, error);
            
            // Handle recursion errors
            if (error.message && error.message.includes('too much recursion')) {
                console.error('RECURSION detected in executeChartUpdate - triggering emergency reset');
                this.forceResetAllLocks();
            }
        } finally {
            this.isUpdating.set(canvasId, false);
        }
    }

    /**
     * Efficiently update chart data without recreation
     * @param {string} canvasId - Chart canvas ID
     * @param {Object} newData - New chart data
     * @param {Object} config - Chart configuration (optional)
     * @returns {boolean} - Success status
     */
    updateChartData(canvasId, newData, config = null) {
        const chart = this.charts[canvasId];
        if (!chart || this.destroyingCharts.has(canvasId)) return false;

        try {
            // Update labels
            if (newData.labels) {
                chart.data.labels = newData.labels;
            }

            // Update datasets
            if (newData.datasets) {
                newData.datasets.forEach((newDataset, index) => {
                    if (chart.data.datasets[index]) {
                        // Update data while preserving styling
                        chart.data.datasets[index].data = newDataset.data;
                        if (newDataset.backgroundColor) {
                            chart.data.datasets[index].backgroundColor = newDataset.backgroundColor;
                        }
                        if (newDataset.borderColor) {
                            chart.data.datasets[index].borderColor = newDataset.borderColor;
                        }
                    }
                });
            }

            // Update chart with animation disabled for performance
            chart.update('none');
            return true;
        } catch (error) {
            console.warn(`Failed to update chart ${canvasId}:`, error);
            return false;
        }
    }

    createCashFlowChart(canvasId, data, zoomLevel = 'month') {
        // Use debounced update to prevent rapid recreations
        this.scheduleChartUpdate(canvasId, () => {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return;

            const filteredData = this.filterDataByZoom(data, zoomLevel);
            
            // Try to update existing chart first
            if (this.charts[canvasId] && !this.destroyingCharts.has(canvasId)) {
                const updateData = {
                    labels: filteredData.labels,
                    datasets: [{
                        data: filteredData.balance,
                        backgroundColor: 'rgba(37, 99, 235, 0.1)',
                        borderColor: '#2563eb'
                    }, {
                        data: filteredData.revenue,
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderColor: '#10b981'
                    }, {
                        data: filteredData.expenses,
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderColor: '#ef4444'
                    }]
                };
                
                if (this.updateChartData(canvasId, updateData)) {
                    return; // Successfully updated, no need to recreate
                }
                
                // If update failed, safely destroy and recreate
                this.safeDestroyChart(canvasId);
            }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: filteredData.labels,
                datasets: [{
                    label: 'Trésorerie',
                    data: filteredData.balance,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    fill: true,
                    tension: 0.4
                }, {
                    label: 'Revenus',
                    data: filteredData.revenue,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: false,
                    tension: 0.4
                }, {
                    label: 'Dépenses',
                    data: filteredData.expenses,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    fill: false,
                    tension: 0.4
                }]
            },
            options: {
                ...this.defaultOptions,
                plugins: {
                    ...this.defaultOptions.plugins,
                    title: {
                        display: true,
                        text: 'Évolution de la Trésorerie'
                    }
                }
            }
        });
        });
    }

    createStudentsChart(canvasId, data) {
        this.scheduleChartUpdate(canvasId, () => {
            const ctx = document.getElementById(canvasId);
            if (!ctx) {
                console.warn(`Canvas element ${canvasId} not found`);
                return;
            }
            
            if (!data || !Array.isArray(data) || data.length === 0) {
                console.warn(`Invalid data for ${canvasId}:`, data);
                return;
            }

            if (this.charts[canvasId]) {
                this.safeDestroyChart(canvasId);
            }

            this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.month),
                datasets: [{
                    label: 'Total Étudiants',
                    data: data.map(d => d.totalStudents),
                    backgroundColor: '#2563eb',
                    borderColor: '#1e40af',
                    borderWidth: 1
                }, {
                    label: 'Nouveaux Étudiants',
                    data: data.map(d => d.newStudents),
                    backgroundColor: '#10b981',
                    borderColor: '#059669',
                    borderWidth: 1
                }]
            },
            options: {
                ...this.defaultOptions,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 5,
                            callback: function(value) {
                                return value;
                            }
                        }
                    }
                },
                plugins: {
                    ...this.defaultOptions.plugins,
                    title: {
                        display: true,
                        text: 'Évolution des Effectifs Étudiants'
                    }
                }
            }
        });
        });
    }

    createStaffChart(canvasId, data) {
        this.scheduleChartUpdate(canvasId, () => {
            const ctx = document.getElementById(canvasId);
            if (!ctx) {
                console.warn(`Canvas element ${canvasId} not found`);
                return;
            }
            
            if (!data || !Array.isArray(data) || data.length === 0) {
                console.warn(`Invalid data for ${canvasId}:`, data);
                return;
            }

            if (this.charts[canvasId]) {
                this.safeDestroyChart(canvasId);
            }

            this.charts[canvasId] = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.map(d => d.month),
                    datasets: [{
                        label: 'Professeurs Permanents',
                        data: data.map(d => d.permanentTeachers),
                        borderColor: '#7c3aed',
                        backgroundColor: 'rgba(124, 58, 237, 0.1)',
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }, {
                        label: 'Personnel Administratif',
                        data: data.map(d => d.adminStaff),
                        borderColor: '#dc2626',
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }, {
                        label: 'Équivalent Temps Plein Total',
                        data: data.map(d => d.totalTeachingFTE),
                        borderColor: '#059669',
                        backgroundColor: 'rgba(5, 150, 105, 0.1)',
                        fill: false,
                        tension: 0.1,
                        borderDash: [5, 5],
                        pointRadius: 3,
                        pointHoverRadius: 5
                    }]
                },
                options: {
                    ...this.defaultOptions,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1,
                                callback: function(value) {
                                    return value;
                                }
                            },
                            title: {
                                display: true,
                                text: 'Nombre de Personnes / ETP'
                            }
                        },
                        x: {
                            ticks: {
                                maxTicksLimit: 12,
                                callback: function(value, index, values) {
                                    const label = this.getLabelForValue(value);
                                    return index % 5 === 0 ? label : '';
                                }
                            }
                        }
                    },
                    plugins: {
                        ...this.defaultOptions.plugins,
                        title: {
                            display: true,
                            text: 'Évolution des Effectifs Personnel'
                        },
                        tooltip: {
                            mode: 'index',
                            intersect: false,
                            callbacks: {
                                label: function(context) {
                                    let label = context.dataset.label || '';
                                    if (label) {
                                        label += ': ';
                                    }
                                    if (context.parsed.y !== null) {
                                        label += context.parsed.y.toFixed(1);
                                        if (context.dataset.label.includes('ETP')) {
                                            label += ' ETP';
                                        } else {
                                            label += ' personne' + (context.parsed.y > 1 ? 's' : '');
                                        }
                                    }
                                    return label;
                                }
                            }
                        }
                    }
                }
            });
        });
    }

    createPnLChart(canvasId, data, period = 'monthly') {
        this.scheduleChartUpdate(canvasId, () => {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return;

            const chartData = data[period] || data.monthly;

            if (this.charts[canvasId]) {
                this.safeDestroyChart(canvasId);
            }

        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: chartData.map(d => d.period),
                datasets: [{
                    label: 'Revenus',
                    data: chartData.map(d => d.revenue),
                    backgroundColor: '#10b981'
                }, {
                    label: 'Charges',
                    data: chartData.map(d => -d.expenses),
                    backgroundColor: '#ef4444'
                }, {
                    label: 'Résultat Net',
                    data: chartData.map(d => d.netIncome),
                    type: 'line',
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    fill: false
                }]
            },
            options: {
                ...this.defaultOptions,
                plugins: {
                    ...this.defaultOptions.plugins,
                    title: {
                        display: true,
                        text: 'Compte de Résultat'
                    }
                }
            }
        });
        });
    }

    createSensitivityChart(canvasId, data, variable) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        // Prepare chart data with actual values as labels
        const labels = data.map(d => d.actualValue);
        const cashData = data.map(d => d.finalCash);
        const roiData = data.map(d => d.roi);
        
        // Calculate better color gradients based on performance
        const colors = data.map(d => {
            if (d.finalCash < 0) return '#ef4444'; // Red for negative cash
            if (d.roi < 5) return '#f59e0b'; // Orange for low ROI
            return '#10b981'; // Green for good performance
        });

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Trésorerie Finale',
                    data: cashData,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    pointBackgroundColor: colors,
                    pointBorderColor: colors,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    borderWidth: 3,
                    tension: 0.3,
                    fill: true,
                    yAxisID: 'y'
                }, {
                    label: 'ROI (%)',
                    data: roiData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    pointBackgroundColor: '#10b981',
                    pointBorderColor: '#059669',
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    borderWidth: 2,
                    tension: 0.3,
                    fill: false,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            font: {
                                size: 13,
                                weight: 'bold'
                            },
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    title: {
                        display: true,
                        text: `Analyse de Sensibilité - ${this.getVariableLabel(variable)}`,
                        font: {
                            size: 16,
                            weight: 'bold'
                        },
                        padding: {
                            top: 10,
                            bottom: 30
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#2563eb',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: true,
                        callbacks: {
                            title: function(context) {
                                return `Valeur: ${context[0].label}`;
                            },
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.datasetIndex === 0) {
                                    // Trésorerie - format as currency
                                    label += new Intl.NumberFormat('fr-FR', {
                                        style: 'currency',
                                        currency: 'EUR',
                                        minimumFractionDigits: 0
                                    }).format(context.parsed.y);
                                } else {
                                    // ROI - format as percentage
                                    label += context.parsed.y.toFixed(1) + '%';
                                }
                                return label;
                            },
                            afterBody: function(context) {
                                const index = context[0].dataIndex;
                                const cashValue = cashData[index];
                                const roiValue = roiData[index];
                                
                                if (cashValue < 0) {
                                    return ['⚠️ Trésorerie négative!'];
                                } else if (roiValue < 5) {
                                    return ['⚠️ ROI faible'];
                                } else if (roiValue > 20) {
                                    return ['✅ Excellent ROI'];
                                }
                                return [];
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Valeurs du paramètre',
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        },
                        ticks: {
                            maxRotation: 45,
                            minRotation: 0,
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Trésorerie Finale (€)',
                            color: '#2563eb',
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: 'rgba(37, 99, 235, 0.1)'
                        },
                        ticks: {
                            color: '#2563eb',
                            callback: function(value) {
                                return new Intl.NumberFormat('fr-FR', {
                                    style: 'currency',
                                    currency: 'EUR',
                                    minimumFractionDigits: 0,
                                    notation: 'compact'
                                }).format(value);
                            }
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'ROI (%)',
                            color: '#10b981',
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        },
                        grid: {
                            drawOnChartArea: false,
                            color: 'rgba(16, 185, 129, 0.1)'
                        },
                        ticks: {
                            color: '#10b981',
                            callback: function(value) {
                                return value.toFixed(1) + '%';
                            }
                        }
                    }
                }
            }
        });
    }

    createRatiosChart(canvasId, data) {
        this.scheduleChartUpdate(canvasId, () => {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return;

            if (this.charts[canvasId]) {
                this.safeDestroyChart(canvasId);
            }

        const months = data.cashFlow.map(cf => cf.month);
        const liquidityRatios = data.cashFlow.map((cf, index) => {
            const monthlyExpense = data.expenses[index] ? (data.expenses[index].total || 1) : 1;
            return monthlyExpense > 0 ? cf.balance / monthlyExpense : cf.balance > 0 ? 999 : 0;
        });
        const margins = data.revenue.map((r, i) => {
            const expense = data.expenses[i] ? data.expenses[i].total : 0;
            return r.total > 0 ? ((r.total - expense) / r.total) * 100 : 0;
        });

        this.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    label: 'Ratio de Liquidité',
                    data: liquidityRatios,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    yAxisID: 'y'
                }, {
                    label: 'Marge Nette (%)',
                    data: margins,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    ...this.defaultOptions.plugins,
                    title: {
                        display: true,
                        text: 'Évolution des Ratios Financiers'
                    }
                },
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Ratio de Liquidité'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Marge (%)'
                        },
                        grid: {
                            drawOnChartArea: false
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toFixed(1) + '%';
                            }
                        }
                    }
                }
            }
        });
        });
    }

    createDashboardChart(canvasId, data) {
        // Use the safer version for dashboard charts
        return this.createDashboardChartSafe(canvasId, data);
    }

    /**
     * Simple, reliable dashboard chart update
     */
    updateDashboardChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element with id ${canvasId} not found`);
            return;
        }

        // Verify data before updating chart
        if (!data || !data.cashFlow || !Array.isArray(data.cashFlow)) {
            console.error('Invalid data for dashboard chart:', data);
            return;
        }

        // If chart exists, update its data directly
        if (this.charts[canvasId]) {
            try {
                const chart = this.charts[canvasId];
                
                // Update chart data
                chart.data.labels = data.cashFlow.map(cf => cf.month);
                chart.data.datasets[0].data = data.cashFlow.map(cf => cf.netFlow);
                chart.data.datasets[0].backgroundColor = data.cashFlow.map(cf => 
                    cf.netFlow >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
                );
                chart.data.datasets[0].borderColor = data.cashFlow.map(cf => 
                    cf.netFlow >= 0 ? '#10b981' : '#ef4444'
                );
                chart.data.datasets[1].data = data.cashFlow.map(cf => cf.balance);
                
                // Update chart with no animation for speed
                chart.update('none');
                return;
            } catch (error) {
                console.warn('Chart update failed, recreating:', error);
                // Destroy and recreate on failure
                this.charts[canvasId].destroy();
                delete this.charts[canvasId];
            }
        }

        // Create new chart if none exists or update failed
        this.charts[canvasId] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: data.cashFlow.map(cf => cf.month),
                datasets: [{
                    label: 'Flux Net Mensuel',
                    data: data.cashFlow.map(cf => cf.netFlow),
                    type: 'bar',
                    backgroundColor: data.cashFlow.map(cf => 
                        cf.netFlow >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
                    ),
                    borderColor: data.cashFlow.map(cf => 
                        cf.netFlow >= 0 ? '#10b981' : '#ef4444'
                    ),
                    borderWidth: 1
                }, {
                    label: 'Trésorerie Cumulée',
                    data: data.cashFlow.map(cf => cf.balance),
                    type: 'line',
                    fill: false,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat('fr-FR', {
                                    style: 'currency',
                                    currency: 'EUR',
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 0
                                }).format(value);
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
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    new Intl.NumberFormat('fr-FR', {
                                        style: 'currency',
                                        currency: 'EUR',
                                        minimumFractionDigits: 0,
                                        maximumFractionDigits: 0
                                    }).format(context.parsed.y);
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Enhanced dashboard chart creation with recursion prevention
     */
    createDashboardChartSafe(canvasId, data) {
        // SMART TIMING: Allow updates but track frequency
        const now = Date.now();
        this.lastUpdateTime = now;
        
        // Add to update history for pattern detection
        this.updateHistory.push(now);
        if (this.updateHistory.length > this.maxHistorySize) {
            this.updateHistory.shift();
        }
        
        // Check update attempts for this chart
        const attempts = this.updateAttempts.get(canvasId) || 0;
        if (attempts >= this.maxUpdateAttempts) {
            console.warn(`Max update attempts reached for ${canvasId}, resetting...`);
            this.updateAttempts.set(canvasId, 0);
            return;
        }
        
        // Increment attempt counter
        this.updateAttempts.set(canvasId, attempts + 1);
        
        this.scheduleChartUpdate(canvasId, () => {
            try {
                const ctx = document.getElementById(canvasId);
                if (!ctx) {
                    console.warn(`Canvas element with id ${canvasId} not found`);
                    return;
                }

                // Verify data before creating chart
                if (!data || !data.cashFlow || !Array.isArray(data.cashFlow)) {
                    console.error('Invalid data for dashboard chart:', data);
                    return;
                }

                // ENHANCED SAFE UPDATE: Only try simple data update, avoid recreation
                if (this.charts[canvasId] && !this.destroyingCharts.has(canvasId)) {
                    try {
                        const updateData = {
                            labels: data.cashFlow.map(cf => cf.month),
                            datasets: [{
                                data: data.cashFlow.map(cf => cf.netFlow),
                                backgroundColor: data.cashFlow.map(cf => 
                                    cf.netFlow >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
                                ),
                                borderColor: data.cashFlow.map(cf => 
                                    cf.netFlow >= 0 ? '#10b981' : '#ef4444'
                                )
                            }, {
                                data: data.cashFlow.map(cf => cf.balance)
                            }]
                        };
                        
                        if (this.updateChartData(canvasId, updateData)) {
                            // Success - reset attempt counter
                            this.updateAttempts.set(canvasId, 0);
                            return;
                        }
                    } catch (updateError) {
                        console.warn('Chart update failed, will skip recreation to prevent recursion:', updateError);
                        // DON'T recreate on update failure - this is where recursion happens
                        return;
                    }
                }

                // Only create new chart if none exists
                if (!this.charts[canvasId]) {
                    // Double-check ctx is still valid
                    if (!ctx || !ctx.getContext) {
                        console.error(`Canvas context invalid for ${canvasId}`);
                        return;
                    }

                    this.charts[canvasId] = new Chart(ctx, {
                        type: 'line',
                        data: {
                            labels: data.cashFlow.map(cf => cf.month),
                            datasets: [{
                                label: 'Flux Net Mensuel',
                                data: data.cashFlow.map(cf => cf.netFlow),
                                type: 'bar',
                                backgroundColor: data.cashFlow.map(cf => 
                                    cf.netFlow >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
                                ),
                                borderColor: data.cashFlow.map(cf => 
                                    cf.netFlow >= 0 ? '#10b981' : '#ef4444'
                                ),
                                borderWidth: 1
                            }, {
                                label: 'Trésorerie Cumulée',
                                data: data.cashFlow.map(cf => cf.balance),
                                type: 'line',
                                borderColor: '#2563eb',
                                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                                fill: true,
                                tension: 0.4
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                legend: {
                                    position: 'top',
                                    labels: {
                                        font: {
                                            size: 12
                                        }
                                    }
                                },
                                title: {
                                    display: true,
                                    text: 'Vue d\'ensemble - 60 mois de simulation (2026-2031)'
                                },
                                tooltip: {
                                    mode: 'index',
                                    intersect: false,
                                    callbacks: {
                                        label: function(context) {
                                            let label = context.dataset.label || '';
                                            if (label) {
                                                label += ': ';
                                            }
                                            if (context.parsed.y !== null) {
                                                label += new Intl.NumberFormat('fr-FR', {
                                                    style: 'currency',
                                                    currency: 'EUR',
                                                    minimumFractionDigits: 0
                                                }).format(context.parsed.y);
                                            }
                                            return label;
                                        }
                                    }
                                }
                            },
                            scales: {
                                x: {
                                    ticks: {
                                        maxTicksLimit: 12,
                                        callback: function(value, index, values) {
                                            const label = this.getLabelForValue(value);
                                            return index % 5 === 0 ? label : '';
                                        }
                                    }
                                },
                                y: {
                                    beginAtZero: true,
                                    ticks: {
                                        callback: function(value) {
                                            return new Intl.NumberFormat('fr-FR', {
                                                style: 'currency',
                                                currency: 'EUR',
                                                minimumFractionDigits: 0,
                                                notation: 'compact'
                                            }).format(value);
                                        }
                                    }
                                }
                            }
                        }
                    });
                    
                    // Success - reset attempt counter
                    this.updateAttempts.set(canvasId, 0);
                }
                
            } catch (error) {
                console.error('Error in dashboard chart creation:', error);
                
                // Handle recursion specifically
                if (error.message && error.message.includes('too much recursion')) {
                    console.error('RECURSION DETECTED in dashboard chart - emergency stop');
                    this.updateAttempts.set(canvasId, this.maxUpdateAttempts); // Stop attempts
                    this.forceResetAllLocks(); // Reset all locks
                    return;
                }
                
                // Clean up on other errors but don't retry
                if (this.charts[canvasId]) {
                    this.safeDestroyChart(canvasId);
                }
            }
        }, 150); // Balanced delay for dashboard chart
    }

    filterDataByZoom(data, zoomLevel) {
        let filteredData = {
            labels: [],
            balance: [],
            revenue: [],
            expenses: []
        };

        switch(zoomLevel) {
            case 'year':
                for (let i = 0; i < data.cashFlow.length; i += 12) {
                    const yearData = data.cashFlow.slice(i, Math.min(i + 12, data.cashFlow.length));
                    const year = yearData[0].month.split('-')[0];
                    
                    filteredData.labels.push(year);
                    filteredData.balance.push(yearData[yearData.length - 1].balance);
                    filteredData.revenue.push(yearData.reduce((sum, d) => sum + d.revenue, 0));
                    filteredData.expenses.push(yearData.reduce((sum, d) => sum + d.expenses, 0));
                }
                break;
                
            case 'semester':
                for (let i = 0; i < data.cashFlow.length; i += 6) {
                    const semesterData = data.cashFlow.slice(i, Math.min(i + 6, data.cashFlow.length));
                    const [year, month] = semesterData[0].month.split('-');
                    const semester = parseInt(month) <= 6 ? 'S1' : 'S2';
                    
                    filteredData.labels.push(`${year}-${semester}`);
                    filteredData.balance.push(semesterData[semesterData.length - 1].balance);
                    filteredData.revenue.push(semesterData.reduce((sum, d) => sum + d.revenue, 0));
                    filteredData.expenses.push(semesterData.reduce((sum, d) => sum + d.expenses, 0));
                }
                break;
                
            default:
                filteredData.labels = data.cashFlow.map(cf => cf.month);
                filteredData.balance = data.cashFlow.map(cf => cf.balance);
                filteredData.revenue = data.cashFlow.map(cf => cf.revenue);
                filteredData.expenses = data.cashFlow.map(cf => cf.expenses);
        }

        return filteredData;
    }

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
    }

    updateAllCharts(data) {
        if (document.getElementById('dashboardChart')) {
            this.createDashboardChart('dashboardChart', data);
        }
        if (document.getElementById('cashflowChart')) {
            this.createCashFlowChart('cashflowChart', data);
        }
        if (document.getElementById('studentsChart')) {
            this.createStudentsChart('studentsChart', data.studentData);
        }
        if (document.getElementById('pnlChart') && data.pnlData) {
            this.createPnLChart('pnlChart', data.pnlData);
        }
        if (document.getElementById('ratiosChart')) {
            this.createRatiosChart('ratiosChart', data);
        }
    }

    /**
     * Smart detection of rapid fire updates (recursion indicator)
     */
    isRapidFireUpdate() {
        const now = Date.now();
        
        // Add current time to history
        this.updateHistory.push(now);
        
        // Keep only recent history
        if (this.updateHistory.length > this.maxHistorySize) {
            this.updateHistory.shift();
        }
        
        // Check for rapid fire pattern (5+ updates in 200ms)
        if (this.updateHistory.length >= 5) {
            const recentUpdates = this.updateHistory.slice(-5);
            const timeSpan = recentUpdates[4] - recentUpdates[0];
            return timeSpan < 200;
        }
        
        return false;
    }
    
    /**
     * Check if there's a real recursion risk
     */
    isRecursionRisk() {
        // Emergency timeout active
        if (this.emergencyResetTimeout) return true;
        
        // Too many rapid updates
        if (this.isRapidFireUpdate()) return true;
        
        // Multiple concurrent app updates
        if (this.appUpdatesInProgress > 2) return true;
        
        return false;
    }
    
    /**
     * Register that an app-level update is starting
     */
    registerAppUpdate() {
        this.appUpdatesInProgress++;
    }
    
    /**
     * Unregister an app-level update
     */
    unregisterAppUpdate() {
        this.appUpdatesInProgress = Math.max(0, this.appUpdatesInProgress - 1);
    }
    
    /**
     * Emergency reset of all locks and state - use when recursion is detected
     */
    forceResetAllLocks() {
        console.warn('EMERGENCY: Resetting all chart manager state');
        
        // Clear all timeouts
        this.updateTimeouts.forEach(timeout => clearTimeout(timeout));
        this.updateTimeouts.clear();
        
        if (this.emergencyResetTimeout) {
            clearTimeout(this.emergencyResetTimeout);
        }
        
        // Reset all state
        this.isUpdating.clear();
        this.destroyingCharts.clear();
        this.updateQueue.clear();
        this.updateAttempts.clear();
        this.appUpdatesInProgress = 0;
        this.updateHistory = [];
        
        // Set emergency timeout to prevent immediate re-entry
        this.emergencyResetTimeout = setTimeout(() => {
            this.emergencyResetTimeout = null;
            console.log('Emergency reset timeout cleared - system ready');
        }, 500); // Shorter timeout for better responsiveness
    }

    destroy() {
        // Force reset before destroying
        this.forceResetAllLocks();
        
        Object.values(this.charts).forEach(chart => {
            if (chart) {
                try {
                    chart.destroy();
                } catch (error) {
                    console.warn('Error destroying chart:', error);
                }
            }
        });
        this.charts = {};
    }
}