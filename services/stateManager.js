/**
 * State Manager - Centralized reactive state management for Budget 101
 * Provides separation between UI state and business logic state
 */
class StateManager {
    constructor() {
        this.state = {
            // UI State
            activeTab: 'revenus',
            activeView: 'dashboard',
            zoomLevel: 'month',
            isCalculating: false,
            isUpdatingCharts: false,
            
            // Business State
            params: this.getDefaultParams(),
            simulationData: null,
            alerts: [],
            
            // Session State
            sessionId: this.generateSessionId(),
            lastSaved: null,
            isDirty: false
        };
        
        this.subscribers = [];
        this.history = [];
        this.maxHistorySize = 50;
        
        // State persistence
        this.persistence = {
            enabled: true,
            storageKey: 'budget101_state',
            autoSaveInterval: 30000 // 30 seconds
        };
        
        this.setupPersistence();
    }

    /**
     * Get default parameters
     * @returns {Object} Default parameters
     */
    getDefaultParams() {
        return {
            tuitionFee: 4000,
            studentsMarch: 10,
            studentsSeptember: 15,
            roomRental: 1000,
            permanentTeachers: 3,
            teacherSalary: 3000,
            adminStaff: 2,
            adminSalary: 2200,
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
            initialCapital: 100000,
            retentionRate: 90,
            annualGrowth: 10,
            inflation: 2.5,
            paymentDelay: 15,
            maxCapacity: 200,
            socialCharges: 42,
            reducedCorpTax: 15,
            normalCorpTax: 25,
            cfe: 2500
        };
    }

    /**
     * Subscribe to state changes
     * @param {Function} callback - Callback function
     * @param {Array} stateKeys - Specific state keys to watch (optional)
     * @returns {Function} Unsubscribe function
     */
    subscribe(callback, stateKeys = null) {
        const subscription = {
            id: this.generateSubscriptionId(),
            callback,
            stateKeys,
            created: Date.now()
        };
        
        this.subscribers.push(subscription);
        
        // Return unsubscribe function
        return () => {
            this.subscribers = this.subscribers.filter(sub => sub.id !== subscription.id);
        };
    }

    /**
     * Get current state value
     * @param {string} key - State key (supports dot notation)
     * @returns {*} State value
     */
    getState(key = null) {
        if (!key) return { ...this.state };
        
        return this.getNestedValue(this.state, key);
    }

    /**
     * Set state value
     * @param {string|Object} key - State key or object of state updates
     * @param {*} value - New value (if key is string)
     * @param {Object} options - Update options
     */
    setState(key, value = undefined, options = {}) {
        const {
            silent = false,
            addToHistory = true,
            validate = true
        } = options;

        let updates = {};
        
        if (typeof key === 'object') {
            updates = key;
        } else {
            updates[key] = value;
        }

        // Validate updates if required
        if (validate) {
            this.validateStateUpdates(updates);
        }

        // Store old state for history
        const oldState = { ...this.state };

        // Apply updates
        Object.keys(updates).forEach(updateKey => {
            this.setNestedValue(this.state, updateKey, updates[updateKey]);
        });

        // Mark as dirty
        this.state.isDirty = true;

        // Add to history
        if (addToHistory) {
            this.addToHistory(oldState, updates);
        }

        // Notify subscribers
        if (!silent) {
            this.notifySubscribers(updates, oldState);
        }
    }

    /**
     * Update parameters with validation
     * @param {Object} paramUpdates - Parameter updates
     * @param {Object} options - Update options
     */
    updateParams(paramUpdates, options = {}) {
        const currentParams = this.getState('params');
        const newParams = { ...currentParams, ...paramUpdates };
        
        this.setState('params', newParams, {
            ...options,
            validate: true
        });
    }

    /**
     * Update single parameter
     * @param {string} paramName - Parameter name
     * @param {*} value - New value
     * @param {Object} options - Update options
     */
    updateParam(paramName, value, options = {}) {
        this.updateParams({ [paramName]: value }, options);
    }

    /**
     * Reset parameters to defaults
     * @param {Array} paramNames - Specific parameters to reset (optional)
     */
    resetParams(paramNames = null) {
        const defaults = this.getDefaultParams();
        
        if (paramNames) {
            const updates = {};
            paramNames.forEach(param => {
                if (defaults[param] !== undefined) {
                    updates[param] = defaults[param];
                }
            });
            this.updateParams(updates);
        } else {
            this.setState('params', defaults);
        }
    }

    /**
     * Set simulation data
     * @param {Object} simulationData - Simulation results
     */
    setSimulationData(simulationData) {
        this.setState('simulationData', simulationData, {
            addToHistory: false // Don't add simulation data to history
        });
    }

    /**
     * Add alert
     * @param {Object} alert - Alert object
     */
    addAlert(alert) {
        const currentAlerts = this.getState('alerts') || [];
        const newAlerts = [alert, ...currentAlerts].slice(0, 5); // Keep max 5 alerts
        this.setState('alerts', newAlerts);
    }

    /**
     * Clear alerts
     * @param {string} type - Alert type to clear (optional)
     */
    clearAlerts(type = null) {
        if (type) {
            const currentAlerts = this.getState('alerts') || [];
            const filteredAlerts = currentAlerts.filter(alert => alert.type !== type);
            this.setState('alerts', filteredAlerts);
        } else {
            this.setState('alerts', []);
        }
    }

    /**
     * Set UI state
     * @param {Object} uiUpdates - UI state updates
     */
    setUIState(uiUpdates) {
        this.setState(uiUpdates, undefined, {
            addToHistory: false // Don't add UI changes to history
        });
    }

    /**
     * Undo last state change
     * @returns {boolean} Success status
     */
    undo() {
        if (this.history.length === 0) return false;
        
        const lastEntry = this.history.pop();
        
        // Apply old state
        this.state = { ...lastEntry.oldState };
        
        // Notify subscribers
        this.notifySubscribers(lastEntry.changes, this.state, 'undo');
        
        return true;
    }

    /**
     * Get state history
     * @param {number} limit - Number of history entries to return
     * @returns {Array} History entries
     */
    getHistory(limit = 10) {
        return this.history.slice(-limit);
    }

    /**
     * Clear history
     */
    clearHistory() {
        this.history = [];
    }

    /**
     * Save current state to persistent storage
     * @returns {Promise<boolean>} Success status
     */
    async saveState() {
        if (!this.persistence.enabled) return false;
        
        try {
            const stateToSave = {
                ...this.state,
                savedAt: new Date().toISOString(),
                version: '1.0'
            };
            
            localStorage.setItem(this.persistence.storageKey, JSON.stringify(stateToSave));
            
            this.setState('lastSaved', Date.now(), { 
                silent: true, 
                addToHistory: false 
            });
            this.setState('isDirty', false, { 
                silent: true, 
                addToHistory: false 
            });
            
            return true;
            
        } catch (error) {
            console.error('Failed to save state:', error);
            return false;
        }
    }

    /**
     * Load state from persistent storage
     * @returns {Promise<boolean>} Success status
     */
    async loadState() {
        if (!this.persistence.enabled) return false;
        
        try {
            const savedState = localStorage.getItem(this.persistence.storageKey);
            if (!savedState) return false;
            
            const parsedState = JSON.parse(savedState);
            
            // Validate loaded state
            if (this.validateLoadedState(parsedState)) {
                // Merge with current defaults (in case of new parameters)
                const defaultParams = this.getDefaultParams();
                const mergedParams = { ...defaultParams, ...parsedState.params };
                
                this.state = {
                    ...this.state,
                    ...parsedState,
                    params: mergedParams,
                    isDirty: false,
                    sessionId: this.generateSessionId() // Generate new session ID
                };
                
                // Notify all subscribers
                this.notifySubscribers(this.state, {}, 'load');
                
                return true;
            }
            
        } catch (error) {
            console.error('Failed to load state:', error);
        }
        
        return false;
    }

    /**
     * Export current state
     * @returns {Object} Exportable state
     */
    exportState() {
        return {
            params: this.getState('params'),
            metadata: {
                exportedAt: new Date().toISOString(),
                version: '1.0',
                sessionId: this.state.sessionId
            }
        };
    }

    /**
     * Import state from external source
     * @param {Object} importedState - State to import
     * @returns {boolean} Success status
     */
    importState(importedState) {
        try {
            if (importedState.params) {
                // Validate imported parameters
                const validation = new ValidationService().validateAllParameters(importedState.params);
                
                if (validation.valid) {
                    this.updateParams(importedState.params);
                    this.addAlert({
                        type: 'success',
                        message: 'Paramètres importés avec succès'
                    });
                    return true;
                } else {
                    // Try auto-correction
                    const corrected = new ValidationService().autoCorrectParameters(importedState.params);
                    this.updateParams(corrected.corrected);
                    this.addAlert({
                        type: 'warning',
                        message: 'Paramètres importés avec corrections automatiques'
                    });
                    return true;
                }
            }
            
        } catch (error) {
            console.error('Failed to import state:', error);
            this.addAlert({
                type: 'danger',
                message: 'Échec de l\'import: ' + error.message
            });
        }
        
        return false;
    }

    /**
     * Get performance statistics
     * @returns {Object} Performance stats
     */
    getPerformanceStats() {
        return {
            subscriberCount: this.subscribers.length,
            historySize: this.history.length,
            stateSize: JSON.stringify(this.state).length,
            lastSaved: this.state.lastSaved,
            isDirty: this.state.isDirty,
            sessionDuration: Date.now() - this.parseSessionId(this.state.sessionId).timestamp
        };
    }

    // Private methods

    /**
     * Setup state persistence
     */
    setupPersistence() {
        if (!this.persistence.enabled) return;
        
        // Auto-save interval
        setInterval(() => {
            if (this.state.isDirty) {
                this.saveState();
            }
        }, this.persistence.autoSaveInterval);
        
        // Save on page unload
        window.addEventListener('beforeunload', () => {
            if (this.state.isDirty) {
                this.saveState();
            }
        });
    }

    /**
     * Validate state updates
     * @param {Object} updates - State updates to validate
     */
    validateStateUpdates(updates) {
        // Add validation logic for specific state keys
        if (updates.params) {
            const validation = new ValidationService().validateAllParameters(updates.params);
            if (!validation.valid) {
                throw new ValidationError('Invalid parameter updates', validation.errors);
            }
        }
    }

    /**
     * Validate loaded state
     * @param {Object} state - Loaded state
     * @returns {boolean} Is valid
     */
    validateLoadedState(state) {
        return state && 
               typeof state === 'object' &&
               state.params &&
               typeof state.params === 'object' &&
               state.version;
    }

    /**
     * Add state change to history
     * @param {Object} oldState - Previous state
     * @param {Object} changes - Changes made
     */
    addToHistory(oldState, changes) {
        this.history.push({
            oldState: { ...oldState },
            changes: { ...changes },
            timestamp: Date.now()
        });
        
        // Limit history size
        if (this.history.length > this.maxHistorySize) {
            this.history = this.history.slice(-this.maxHistorySize);
        }
    }

    /**
     * Notify all subscribers of state changes
     * @param {Object} changes - Changes made
     * @param {Object} oldState - Previous state
     * @param {string} action - Action type
     */
    notifySubscribers(changes, oldState, action = 'update') {
        this.subscribers.forEach(subscription => {
            try {
                // Check if subscriber is interested in these changes
                if (subscription.stateKeys) {
                    const hasRelevantChanges = subscription.stateKeys.some(key => 
                        Object.keys(changes).includes(key)
                    );
                    if (!hasRelevantChanges) return;
                }
                
                subscription.callback({
                    action,
                    changes,
                    oldState,
                    currentState: this.state,
                    timestamp: Date.now()
                });
                
            } catch (error) {
                console.error('Subscriber callback error:', error);
            }
        });
    }

    /**
     * Get nested value from object using dot notation
     * @param {Object} obj - Object to query
     * @param {string} path - Dot notation path
     * @returns {*} Value
     */
    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => 
            current && current[key] !== undefined ? current[key] : undefined, obj
        );
    }

    /**
     * Set nested value in object using dot notation
     * @param {Object} obj - Object to modify
     * @param {string} path - Dot notation path
     * @param {*} value - Value to set
     */
    setNestedValue(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((current, key) => {
            if (!current[key] || typeof current[key] !== 'object') {
                current[key] = {};
            }
            return current[key];
        }, obj);
        
        target[lastKey] = value;
    }

    /**
     * Generate unique session ID
     * @returns {string} Session ID
     */
    generateSessionId() {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Generate unique subscription ID
     * @returns {string} Subscription ID
     */
    generateSubscriptionId() {
        return `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Parse session ID to extract timestamp
     * @param {string} sessionId - Session ID
     * @returns {Object} Parsed session info
     */
    parseSessionId(sessionId) {
        const parts = sessionId.split('_');
        return {
            timestamp: parseInt(parts[1]) || 0,
            random: parts[2] || ''
        };
    }
}

// Make StateManager globally available
window.StateManager = StateManager;