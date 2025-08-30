/**
 * Comprehensive parameter validation service for Budget 101
 * Ensures data integrity and provides user-friendly error messages
 */
class ValidationService {
    constructor() {
        this.validationRules = this.initializeValidationRules();
        this.errors = [];
        this.warnings = [];
    }

    /**
     * Initialize validation rules for all parameters
     */
    initializeValidationRules() {
        return {
            // Revenue parameters
            tuitionFee: {
                min: 1000,
                max: 15000,
                type: 'number',
                message: 'Les frais de scolarité doivent être entre 1 000€ et 15 000€'
            },
            studentsMarch: {
                min: 0,
                max: 300,
                type: 'integer',
                message: 'Le nombre d\'étudiants en Mars doit être entre 0 et 300'
            },
            studentsSeptember: {
                min: 0,
                max: 300,
                type: 'integer',
                message: 'Le nombre d\'étudiants en Septembre doit être entre 0 et 300'
            },
            roomRental: {
                min: 0,
                max: 10000,
                type: 'number',
                message: 'La location de salles doit être entre 0€ et 10 000€'
            },
            apprenticeshipTax: {
                min: 0,
                max: 100000,
                type: 'number',
                message: 'La taxe d\'apprentissage doit être entre 0€ et 100 000€'
            },
            
            // Apprenticeship Parameters
            apprenticeTuitionFee: {
                min: 2000,
                max: 15000,
                type: 'number',
                message: 'Les frais de scolarité année 3-5 doivent être entre 2 000€ et 15 000€'
            },
            cpfFundingRate: {
                min: 0,
                max: 50,
                type: 'number',
                message: 'Le taux de financement CPF doit être entre 0% et 50%'
            },
            governmentSubsidyRate: {
                min: 0,
                max: 30,
                type: 'number',
                message: 'Le taux de subventions publiques doit être entre 0% et 30%'
            },

            // Expense parameters
            permanentTeachers: {
                min: 0,
                max: 50,
                type: 'integer',
                message: 'Le nombre de professeurs permanents doit être entre 0 et 50'
            },
            teacherSalary: {
                min: 1500,
                max: 8000,
                type: 'number',
                message: 'Le salaire des professeurs doit être entre 1 500€ et 8 000€'
            },
            adminStaff: {
                min: 0,
                max: 20,
                type: 'integer',
                message: 'Le nombre d\'administratifs doit être entre 0 et 20'
            },
            adminSalary: {
                min: 1200,
                max: 5000,
                type: 'number',
                message: 'Le salaire administratif doit être entre 1 200€ et 5 000€'
            },
            externalTeacherRate: {
                min: 20,
                max: 200,
                type: 'number',
                message: 'Le taux horaire externe doit être entre 20€ et 200€'
            },
            externalHours: {
                min: 0,
                max: 500,
                type: 'number',
                message: 'Les heures externes doivent être entre 0 et 500 par mois'
            },
            rent: {
                min: 0,
                max: 50000,
                type: 'number',
                message: 'Le loyer doit être entre 0€ et 50 000€'
            },
            rentFreeMonths: {
                min: 0,
                max: 60,
                type: 'integer',
                message: 'Les mois sans loyer doivent être entre 0 et 60'
            },

            // Assumptions
            initialCapital: {
                min: 0,
                max: 5000000,
                type: 'number',
                message: 'Le capital initial doit être entre 0€ et 5 000 000€'
            },
            retentionRate: {
                min: 50,
                max: 100,
                type: 'number',
                message: 'Le taux de rétention doit être entre 50% et 100%'
            },
            annualGrowth: {
                min: -50,
                max: 100,
                type: 'number',
                message: 'La croissance annuelle doit être entre -50% et 100%'
            },
            inflation: {
                min: 0,
                max: 20,
                type: 'number',
                message: 'L\'inflation doit être entre 0% et 20%'
            },
            paymentDelay: {
                min: 0,
                max: 180,
                type: 'integer',
                message: 'Le délai de paiement doit être entre 0 et 180 jours'
            },
            teacherRecruitmentInterval: {
                min: 0,
                max: 60,
                type: 'integer',
                message: 'L\'intervalle de recrutement prof doit être entre 0 et 60 mois'
            },
            adminRecruitmentInterval: {
                min: 0,
                max: 60,
                type: 'integer',
                message: 'L\'intervalle de recrutement admin doit être entre 0 et 60 mois'
            },
            maxCapacity: {
                min: 10,
                max: 1000,
                type: 'integer',
                message: 'La capacité maximale doit être entre 10 et 1000 étudiants'
            },

            // Tax parameters
            socialCharges: {
                min: 20,
                max: 60,
                type: 'number',
                message: 'Les charges sociales doivent être entre 20% et 60%'
            },
            reducedCorpTax: {
                min: 10,
                max: 25,
                type: 'number',
                message: 'L\'IS taux réduit doit être entre 10% et 25%'
            },
            normalCorpTax: {
                min: 15,
                max: 40,
                type: 'number',
                message: 'L\'IS taux normal doit être entre 15% et 40%'
            },
            cfe: {
                min: 0,
                max: 20000,
                type: 'number',
                message: 'La CFE doit être entre 0€ et 20 000€'
            },
            
            // Regulatory Compliance Parameters
            qualiopiInitialCost: {
                min: 0,
                max: 50000,
                type: 'number',
                message: 'Le coût initial Qualiopi doit être entre 0€ et 50 000€'
            },
            qualiopiAnnualCost: {
                min: 0,
                max: 25000,
                type: 'number',
                message: 'Le coût annuel Qualiopi doit être entre 0€ et 25 000€'
            },
            auditCosts: {
                min: 0,
                max: 20000,
                type: 'number',
                message: 'Les coûts d\'audit doivent être entre 0€ et 20 000€'
            },
            qualityAssuranceCosts: {
                min: 0,
                max: 15000,
                type: 'number',
                message: 'Les coûts qualité doivent être entre 0€ et 15 000€'
            },
            legalComplianceCosts: {
                min: 0,
                max: 10000,
                type: 'number',
                message: 'Les coûts de conformité légale doivent être entre 0€ et 10 000€'
            }
        };
    }

    /**
     * Validate a single parameter
     * @param {string} paramName - Parameter name
     * @param {*} value - Parameter value
     * @returns {Object} Validation result
     */
    validateParameter(paramName, value) {
        const rule = this.validationRules[paramName];
        if (!rule) {
            return { valid: true, error: null, warning: null };
        }

        const result = { valid: true, error: null, warning: null };

        // Type validation
        const numValue = parseFloat(value);
        if (isNaN(numValue) || numValue === null || numValue === undefined) {
            result.valid = false;
            result.error = `${paramName}: Valeur numérique requise`;
            return result;
        }

        // Integer validation
        if (rule.type === 'integer' && !Number.isInteger(numValue)) {
            result.valid = false;
            result.error = `${paramName}: Nombre entier requis`;
            return result;
        }

        // Range validation
        if (numValue < rule.min) {
            result.valid = false;
            result.error = `${paramName}: ${rule.message} (minimum: ${rule.min})`;
            return result;
        }

        if (numValue > rule.max) {
            result.valid = false;
            result.error = `${paramName}: ${rule.message} (maximum: ${rule.max})`;
            return result;
        }

        // Warning thresholds (optional)
        this.checkWarnings(paramName, numValue, result);

        return result;
    }

    /**
     * Check for warning conditions
     * @param {string} paramName - Parameter name
     * @param {number} value - Parameter value
     * @param {Object} result - Result object to modify
     */
    checkWarnings(paramName, value, result) {
        const warnings = {
            tuitionFee: {
                low: 2000,
                high: 8000,
                lowMessage: 'Frais de scolarité très bas pour une école IT',
                highMessage: 'Frais de scolarité élevés - vérifiez la compétitivité'
            },
            retentionRate: {
                low: 70,
                lowMessage: 'Taux de rétention faible - risque de déficit'
            },
            teacherSalary: {
                low: 2000,
                high: 6000,
                lowMessage: 'Salaire professeur bas - risque de turnover',
                highMessage: 'Salaire professeur élevé - impact sur rentabilité'
            }
        };

        const warning = warnings[paramName];
        if (warning) {
            if (warning.low && value < warning.low) {
                result.warning = warning.lowMessage;
            } else if (warning.high && value > warning.high) {
                result.warning = warning.highMessage;
            }
        }
    }

    /**
     * Validate all parameters
     * @param {Object} params - All parameters object
     * @returns {Object} Complete validation result
     */
    validateAllParameters(params) {
        this.errors = [];
        this.warnings = [];

        // Check for empty parameters object
        if (!params || Object.keys(params).length === 0) {
            this.errors.push('Aucun paramètre fourni - paramètres requis manquants');
            return {
                valid: false,
                errors: this.errors,
                warnings: this.warnings,
                parameterResults: {}
            };
        }

        const results = {};

        for (const [paramName, value] of Object.entries(params)) {
            const validation = this.validateParameter(paramName, value);
            results[paramName] = validation;

            if (!validation.valid) {
                this.errors.push(validation.error);
            }
            if (validation.warning) {
                this.warnings.push(validation.warning);
            }
        }

        // Cross-parameter validations
        this.validateCrossParameters(params, results);

        return {
            valid: this.errors.length === 0,
            errors: this.errors,
            warnings: this.warnings,
            parameterResults: results
        };
    }

    /**
     * Validate relationships between parameters
     * @param {Object} params - All parameters
     * @param {Object} results - Validation results to modify
     */
    validateCrossParameters(params, results) {
        // Student capacity check
        const totalNewStudents = parseInt(params.studentsMarch) + parseInt(params.studentsSeptember);
        if (totalNewStudents > parseInt(params.maxCapacity)) {
            this.errors.push('Le nombre total d\'étudiants recrutés dépasse la capacité maximale');
        }

        // Tax rates consistency
        if (parseFloat(params.reducedCorpTax) >= parseFloat(params.normalCorpTax)) {
            this.errors.push('Le taux réduit d\'IS doit être inférieur au taux normal');
        }

        // Financial coherence warnings
        const monthlyRevenue = totalNewStudents * parseFloat(params.tuitionFee) * 2; // 2 semesters
        const monthlyCosts = (parseInt(params.permanentTeachers) * parseFloat(params.teacherSalary) * 1.42) +
                           (parseInt(params.adminStaff) * parseFloat(params.adminSalary) * 1.42) +
                           parseFloat(params.rent);

        if (monthlyCosts > monthlyRevenue * 1.5) {
            this.warnings.push('Les coûts fixes dépassent largement les revenus - vérifiez la viabilité');
        }

        // Capacity utilization warning
        if (totalNewStudents < parseInt(params.maxCapacity) * 0.3) {
            this.warnings.push('Faible utilisation de la capacité - optimisation possible');
        }
    }

    /**
     * Get user-friendly error summary
     * @returns {string} Formatted error message
     */
    getErrorSummary() {
        if (this.errors.length === 0) return '';
        
        return `Erreurs de validation (${this.errors.length}):\n` + 
               this.errors.map(error => `• ${error}`).join('\n');
    }

    /**
     * Get user-friendly warning summary
     * @returns {string} Formatted warning message
     */
    getWarningSummary() {
        if (this.warnings.length === 0) return '';
        
        return `Avertissements (${this.warnings.length}):\n` + 
               this.warnings.map(warning => `• ${warning}`).join('\n');
    }

    /**
     * Auto-correct invalid parameters to valid ranges
     * @param {Object} params - Parameters to correct
     * @returns {Object} Corrected parameters
     */
    autoCorrectParameters(params) {
        const corrected = { ...params };
        const corrections = [];

        for (const [paramName, value] of Object.entries(params)) {
            const rule = this.validationRules[paramName];
            if (!rule) continue;

            const numValue = parseFloat(value);
            if (isNaN(numValue)) continue;

            let correctedValue = numValue;
            
            if (numValue < rule.min) {
                correctedValue = rule.min;
                corrections.push(`${paramName}: ajusté à ${rule.min} (minimum)`);
            } else if (numValue > rule.max) {
                correctedValue = rule.max;
                corrections.push(`${paramName}: ajusté à ${rule.max} (maximum)`);
            }

            if (rule.type === 'integer') {
                correctedValue = Math.round(correctedValue);
            }

            corrected[paramName] = correctedValue;
        }

        return { corrected, corrections };
    }
}

// Make ValidationService globally available
window.ValidationService = ValidationService;