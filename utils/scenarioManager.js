/**
 * ScenarioManager - Handles saving, loading, listing and deleting scenarios
 * Replaces the export/import JSON functionality with localStorage-based scenario management
 */
class ScenarioManager {
    constructor() {
        this.storageKey = 'budget101_scenarios';
        this.migrationKey = 'budget101_scenarios_migrated';
        this.scenarios = {};
        
        this.init();
    }

    /**
     * Initialize scenario manager and migrate presets if needed
     */
    async init() {
        // Load existing scenarios from localStorage
        this.loadScenariosFromStorage();
        
        // Migrate presets.json on first run
        await this.migratePresetsIfNeeded();
    }

    /**
     * Load scenarios from localStorage
     */
    loadScenariosFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                this.scenarios = JSON.parse(stored);
            }
        } catch (error) {
            console.error('Failed to load scenarios from localStorage:', error);
            this.scenarios = {};
        }
    }

    /**
     * Save scenarios to localStorage
     */
    saveScenariosToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.scenarios));
            return true;
        } catch (error) {
            console.error('Failed to save scenarios to localStorage:', error);
            return false;
        }
    }

    /**
     * Migrate presets.json to localStorage on first run
     */
    async migratePresetsIfNeeded() {
        // Check if migration already done
        if (localStorage.getItem(this.migrationKey)) {
            return;
        }

        try {
            const response = await fetch(`data/presets.json?_t=${Date.now()}`);
            if (response.ok) {
                const presets = await response.json();
                
                // Add each preset as a scenario
                Object.entries(presets).forEach(([key, params]) => {
                    this.scenarios[key] = {
                        name: this.capitalizeScenarioName(key),
                        params: params,
                        createdAt: new Date().toISOString(),
                        isDefault: true // Mark as default scenarios
                    };
                });

                // Save migrated scenarios
                this.saveScenariosToStorage();
                
                // Mark migration as complete
                localStorage.setItem(this.migrationKey, 'true');
                
                console.log('Successfully migrated presets to scenarios');
            }
        } catch (error) {
            console.error('Failed to migrate presets:', error);
            // Mark migration as attempted even if failed to avoid retry loops
            localStorage.setItem(this.migrationKey, 'true');
        }
    }

    /**
     * Save a new scenario
     * @param {string} name - Scenario name
     * @param {Object} params - Parameter object
     * @returns {boolean} Success status
     */
    saveScenario(name, params) {
        if (!name || !name.trim()) {
            throw new Error('Le nom du scénario est requis');
        }

        if (!params || typeof params !== 'object') {
            throw new Error('Les paramètres sont requis');
        }

        const scenarioKey = this.generateScenarioKey(name);
        const scenarioName = name.trim();

        // Create scenario object
        this.scenarios[scenarioKey] = {
            name: scenarioName,
            params: { ...params }, // Deep copy to avoid reference issues
            createdAt: new Date().toISOString(),
            isDefault: false
        };

        // Save to localStorage
        const success = this.saveScenariosToStorage();
        
        if (success) {
            console.log(`Scenario "${scenarioName}" saved successfully`);
        }
        
        return success;
    }

    /**
     * Load a scenario by key
     * @param {string} key - Scenario key
     * @returns {Object|null} Scenario parameters or null if not found
     */
    loadScenario(key) {
        const scenario = this.scenarios[key];
        if (!scenario) {
            throw new Error(`Scénario "${key}" non trouvé`);
        }

        return { ...scenario.params }; // Return copy to avoid mutation
    }

    /**
     * Delete a scenario
     * @param {string} key - Scenario key
     * @returns {boolean} Success status
     */
    deleteScenario(key) {
        if (!this.scenarios[key]) {
            throw new Error(`Scénario "${key}" non trouvé`);
        }

        const scenarioName = this.scenarios[key].name;
        delete this.scenarios[key];
        
        const success = this.saveScenariosToStorage();
        
        if (success) {
            console.log(`Scenario "${scenarioName}" deleted successfully`);
        }
        
        return success;
    }

    /**
     * Get list of all scenarios
     * @returns {Array} Array of scenario objects with key, name, and metadata
     */
    listScenarios() {
        return Object.entries(this.scenarios).map(([key, scenario]) => ({
            key,
            name: scenario.name,
            createdAt: scenario.createdAt,
            isDefault: scenario.isDefault || false
        })).sort((a, b) => {
            // Default scenarios first, then by creation date
            if (a.isDefault && !b.isDefault) return -1;
            if (!a.isDefault && b.isDefault) return 1;
            return new Date(a.createdAt) - new Date(b.createdAt);
        });
    }

    /**
     * Check if a scenario exists
     * @param {string} key - Scenario key
     * @returns {boolean} Exists status
     */
    scenarioExists(key) {
        return !!this.scenarios[key];
    }

    /**
     * Get scenario count
     * @returns {number} Number of scenarios
     */
    getScenarioCount() {
        return Object.keys(this.scenarios).length;
    }

    /**
     * Clear all scenarios (for testing/reset)
     * @returns {boolean} Success status
     */
    clearAllScenarios() {
        this.scenarios = {};
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.migrationKey);
        return true;
    }

    /**
     * Generate a unique key for scenario storage
     * @param {string} name - Scenario name
     * @returns {string} Unique key
     */
    generateScenarioKey(name) {
        // Simple key generation: lowercase, replace spaces with underscores, remove special chars
        let key = name.toLowerCase()
                     .replace(/\s+/g, '_')
                     .replace(/[^a-z0-9_]/g, '');
        
        // Ensure uniqueness by appending number if needed
        let counter = 1;
        let originalKey = key;
        
        while (this.scenarios[key] && counter < 100) {
            key = `${originalKey}_${counter}`;
            counter++;
        }
        
        return key;
    }

    /**
     * Capitalize scenario name for display
     * @param {string} key - Scenario key
     * @returns {string} Capitalized name
     */
    capitalizeScenarioName(key) {
        const nameMap = {
            'pessimiste': 'Pessimiste',
            'realiste': 'Réaliste', 
            'optimiste': 'Optimiste'
        };
        
        return nameMap[key] || key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
    }

    /**
     * Export scenario for sharing (returns JSON string)
     * @param {string} key - Scenario key
     * @returns {string} JSON string of scenario
     */
    exportScenario(key) {
        const scenario = this.scenarios[key];
        if (!scenario) {
            throw new Error(`Scénario "${key}" non trouvé`);
        }

        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            scenario: {
                name: scenario.name,
                params: scenario.params
            }
        };

        return JSON.stringify(exportData, null, 2);
    }

    /**
     * Import scenario from JSON string
     * @param {string} jsonString - JSON string
     * @param {string} customName - Optional custom name
     * @returns {string} Imported scenario key
     */
    importScenario(jsonString, customName = null) {
        let data;
        try {
            data = JSON.parse(jsonString);
        } catch (error) {
            throw new Error('Format JSON invalide');
        }

        if (!data.scenario || !data.scenario.params) {
            throw new Error('Structure de scénario invalide');
        }

        const name = customName || data.scenario.name || 'Scenario importé';
        const success = this.saveScenario(name, data.scenario.params);
        
        if (!success) {
            throw new Error('Échec de la sauvegarde du scénario importé');
        }

        return this.generateScenarioKey(name);
    }
}

// Make ScenarioManager globally available
window.ScenarioManager = ScenarioManager;