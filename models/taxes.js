class FrenchTaxCalculator {
    constructor(params) {
        this.params = params;
        this.IS_THRESHOLD = 42500;
        this.CVAE_THRESHOLD = 500000;
        this.TVA_EDUCATION_EXEMPT = true;
    }

    calculateSocialCharges(grossSalaries) {
        const rate = parseFloat(this.params.socialCharges) / 100;
        return grossSalaries * rate;
    }

    calculateCorporateTax(taxableIncome) {
        if (taxableIncome <= 0) return 0;
        
        const reducedRate = parseFloat(this.params.reducedCorpTax) / 100;
        const normalRate = parseFloat(this.params.normalCorpTax) / 100;
        
        if (taxableIncome <= this.IS_THRESHOLD) {
            return taxableIncome * reducedRate;
        } else {
            const taxOnThreshold = this.IS_THRESHOLD * reducedRate;
            const taxAboveThreshold = (taxableIncome - this.IS_THRESHOLD) * normalRate;
            return taxOnThreshold + taxAboveThreshold;
        }
    }

    calculateCFE() {
        return parseFloat(this.params.cfe) / 12;
    }

    calculateCVAE(annualRevenue) {
        if (annualRevenue < this.CVAE_THRESHOLD) {
            return 0;
        }
        
        let rate = 0;
        if (annualRevenue < 3000000) {
            rate = 0.0025;
        } else if (annualRevenue < 10000000) {
            rate = 0.0045;
        } else if (annualRevenue < 50000000) {
            rate = 0.0125;
        } else {
            rate = 0.015;
        }
        
        return (annualRevenue * rate) / 12;
    }

    calculateTVA(revenue, expenses) {
        if (this.TVA_EDUCATION_EXEMPT) {
            return 0;
        }
        
        const tvaRate = 0.20;
        const outputTVA = revenue * tvaRate;
        const inputTVA = expenses * 0.15 * tvaRate;
        
        return Math.max(0, outputTVA - inputTVA);
    }

    calculateFormationTaxes(grossSalaries) {
        const taxeApprentissage = grossSalaries * 0.0068;
        const formationProfessionnelle = grossSalaries * 0.0168; // 1.68% for companies with 11+ employees (0.55% + 1% + 0.13%)
        
        return taxeApprentissage + formationProfessionnelle;
    }
    
    calculateTaxeSurSalaires(grossSalaries) {
        // Taxe sur les salaires for non-profit educational institutions
        // Progressive rates: 4.25% up to 8,004€, 8.5% from 8,004€ to 15,981€, 13.6% above
        // Simplified calculation using average rate of 6%
        const isNonProfit = true; // Assuming school is non-profit
        if (!isNonProfit) return 0;
        
        return grossSalaries * 0.06; // 6% average rate
    }

    calculateMonthlyTaxes(revenue, expenses, grossSalaries, annualRevenue, taxableIncome) {
        const socialCharges = this.calculateSocialCharges(grossSalaries);
        const cfe = this.calculateCFE();
        const cvae = this.calculateCVAE(annualRevenue);
        const tva = this.calculateTVA(revenue, expenses);
        const formationTaxes = this.calculateFormationTaxes(grossSalaries);
        const taxeSurSalaires = this.calculateTaxeSurSalaires(grossSalaries);
        const corporateTax = this.calculateCorporateTax(taxableIncome) / 12;
        
        return {
            socialCharges,
            cfe,
            cvae,
            tva,
            formationTaxes,
            taxeSurSalaires,
            corporateTax,
            total: socialCharges + cfe + cvae + tva + formationTaxes + taxeSurSalaires + corporateTax
        };
    }

    applyTaxOptimizations(taxes) {
        const cir = 0;
        const jei = 0;
        
        return {
            ...taxes,
            optimizations: {
                cir,
                jei,
                total: cir + jei
            },
            netTaxes: Math.max(0, taxes.total - cir - jei)
        };
    }

    generateTaxReport(simulationData) {
        const annualRevenue = simulationData.revenue.reduce((sum, r) => sum + r.total, 0);
        const annualExpenses = simulationData.expenses.reduce((sum, e) => sum + e.total, 0);
        const annualSalaries = simulationData.expenses.reduce((sum, e) => sum + e.salaries, 0);
        const taxableIncome = annualRevenue - annualExpenses;
        
        const annualTaxes = {
            socialCharges: this.calculateSocialCharges(annualSalaries),
            cfe: parseFloat(this.params.cfe),
            cvae: this.calculateCVAE(annualRevenue) * 12,
            tva: this.calculateTVA(annualRevenue, annualExpenses),
            formationTaxes: this.calculateFormationTaxes(annualSalaries),
            corporateTax: this.calculateCorporateTax(taxableIncome)
        };
        
        annualTaxes.total = Object.values(annualTaxes).reduce((sum, tax) => sum + tax, 0);
        
        const effectiveTaxRate = annualRevenue > 0 ? (annualTaxes.total / annualRevenue) * 100 : 0;
        
        return {
            annualTaxes,
            effectiveTaxRate,
            taxableIncome,
            recommendations: this.generateTaxRecommendations(annualRevenue, annualExpenses, annualTaxes)
        };
    }

    generateTaxRecommendations(revenue, expenses, taxes) {
        const recommendations = [];
        
        if (revenue < 500000) {
            recommendations.push({
                type: 'info',
                message: "Pas de CVAE due (CA < 500k€)"
            });
        }
        
        if (taxes.corporateTax > 0 && revenue - expenses < this.IS_THRESHOLD) {
            recommendations.push({
                type: 'success',
                message: "Bénéficie du taux réduit d'IS (15%)"
            });
        }
        
        if (taxes.socialCharges > expenses * 0.2) {
            recommendations.push({
                type: 'warning',
                message: "Charges sociales élevées - Envisager optimisations (contrats aidés, apprentissage)"
            });
        }
        
        recommendations.push({
            type: 'info',
            message: "Exonération de TVA pour activités d'enseignement (lycée hors contrat)"
        });
        
        if (revenue > 1000000) {
            recommendations.push({
                type: 'info',
                message: "Éligible au Crédit Impôt Recherche (CIR) pour projets innovants"
            });
        }
        
        return recommendations;
    }
}