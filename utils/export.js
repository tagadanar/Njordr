class ExportManager {
    constructor() {
        this.defaultFilename = 'budget_101_simulation';
    }

    exportToJSON(params, simulationData) {
        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            parameters: params,
            results: {
                metrics: simulationData.metrics,
                alerts: simulationData.alerts,
                finalCashFlow: simulationData.cashFlow[simulationData.cashFlow.length - 1],
                taxReport: simulationData.taxReport
            },
            fullSimulation: {
                studentData: simulationData.studentData,
                revenue: simulationData.revenue,
                expenses: simulationData.expenses,
                cashFlow: simulationData.cashFlow,
                pnlData: simulationData.pnlData
            }
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });

        const filename = `${this.defaultFilename}_${this.getTimestamp()}.json`;
        saveAs(blob, filename);
    }


    exportToPDF(params, simulationData) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        let yPosition = 20;
        const lineHeight = 7;
        const pageHeight = 280;
        
        doc.setFontSize(20);
        doc.text('Business Plan - École 101', 105, yPosition, { align: 'center' });
        yPosition += 15;
        
        doc.setFontSize(12);
        doc.text(`Période: Mars 2026 - Février 2031`, 105, yPosition, { align: 'center' });
        yPosition += 10;
        
        doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, 105, yPosition, { align: 'center' });
        yPosition += 20;
        
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Résumé Exécutif', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 10;
        
        doc.setFontSize(10);
        const summary = [
            `Capital initial: ${this.formatCurrency(params.initialCapital)}`,
            `Frais de scolarité: ${this.formatCurrency(params.tuitionFee)}/semestre`,
            `Capacité maximale: ${params.maxCapacity} étudiants`,
            `Trésorerie finale: ${this.formatCurrency(simulationData.metrics.currentCash)}`,
            `ROI sur 5 ans: ${simulationData.metrics.roi.toFixed(1)}%`,
            `Point mort: ${simulationData.metrics.breakEvenMonth || 'Non atteint'}`
        ];
        
        summary.forEach(line => {
            doc.text(line, 20, yPosition);
            yPosition += lineHeight;
        });
        
        yPosition += 10;
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Indicateurs Clés', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 10;
        
        doc.setFontSize(10);
        const kpis = [
            `Nombre d'étudiants (fin): ${simulationData.metrics.totalStudents}`,
            `Taux de remplissage: ${simulationData.metrics.fillRate.toFixed(1)}%`,
            `CA mensuel moyen: ${this.formatCurrency(simulationData.metrics.monthlyRevenue)}`,
            `Charges mensuelles moyennes: ${this.formatCurrency(simulationData.metrics.monthlyExpenses)}`,
            `Marge nette: ${simulationData.metrics.netMargin.toFixed(1)}%`,
            `CAC: ${this.formatCurrency(simulationData.metrics.cac)}`,
            `LTV: ${this.formatCurrency(simulationData.metrics.ltv)}`,
            `Burn rate: ${this.formatCurrency(simulationData.metrics.burnRate)}/mois`,
            `Runway: ${simulationData.metrics.runway === Infinity ? 'Illimité' : simulationData.metrics.runway + ' mois'}`
        ];
        
        kpis.forEach(line => {
            doc.text(line, 20, yPosition);
            yPosition += lineHeight;
        });
        
        if (yPosition > pageHeight - 60) {
            doc.addPage();
            yPosition = 20;
        }
        
        yPosition += 10;
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Analyse Fiscale', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 10;
        
        if (simulationData.taxReport) {
            doc.setFontSize(10);
            const taxes = [
                `Charges sociales annuelles: ${this.formatCurrency(simulationData.taxReport.annualTaxes.socialCharges)}`,
                `IS annuel: ${this.formatCurrency(simulationData.taxReport.annualTaxes.corporateTax)}`,
                `CFE annuelle: ${this.formatCurrency(simulationData.taxReport.annualTaxes.cfe)}`,
                `Taux effectif d'imposition: ${simulationData.taxReport.effectiveTaxRate.toFixed(1)}%`
            ];
            
            taxes.forEach(line => {
                doc.text(line, 20, yPosition);
                yPosition += lineHeight;
            });
        }
        
        if (simulationData.alerts && simulationData.alerts.length > 0) {
            if (yPosition > pageHeight - 60) {
                doc.addPage();
                yPosition = 20;
            }
            
            yPosition += 10;
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Alertes et Recommandations', 20, yPosition);
            doc.setFont(undefined, 'normal');
            yPosition += 10;
            
            doc.setFontSize(10);
            simulationData.alerts.forEach(alert => {
                const prefix = alert.type === 'danger' ? '⚠️ ' : 
                              alert.type === 'warning' ? '⚡ ' : '✓ ';
                doc.text(prefix + alert.message, 20, yPosition);
                yPosition += lineHeight;
                
                if (yPosition > pageHeight - 20) {
                    doc.addPage();
                    yPosition = 20;
                }
            });
        }
        
        doc.addPage();
        yPosition = 20;
        
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Évolution Mensuelle (Première Année)', 20, yPosition);
        doc.setFont(undefined, 'normal');
        yPosition += 10;
        
        doc.setFontSize(9);
        const headers = ['Mois', 'Étudiants', 'Revenus', 'Charges', 'Trésorerie'];
        let xPositions = [20, 50, 80, 110, 140];
        
        headers.forEach((header, i) => {
            doc.setFont(undefined, 'bold');
            doc.text(header, xPositions[i], yPosition);
        });
        doc.setFont(undefined, 'normal');
        yPosition += lineHeight;
        
        const firstYearData = simulationData.cashFlow.slice(0, 12);
        firstYearData.forEach((month, index) => {
            const student = simulationData.studentData[index];
            const revenue = simulationData.revenue[index];
            const expense = simulationData.expenses[index];
            
            doc.text(month.month, xPositions[0], yPosition);
            doc.text(student.totalStudents.toString(), xPositions[1], yPosition);
            doc.text(this.formatCompact(revenue.total), xPositions[2], yPosition);
            doc.text(this.formatCompact(expense.total), xPositions[3], yPosition);
            doc.text(this.formatCompact(month.balance), xPositions[4], yPosition);
            yPosition += 6;
            
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
        });
        
        if (simulationData.scenarioAnalysis) {
            doc.addPage();
            yPosition = 20;
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Analyse de Scénarios', 20, yPosition);
            doc.setFont(undefined, 'normal');
            yPosition += 10;
            
            doc.setFontSize(10);
            const scenarios = ['pessimistic', 'realistic', 'optimistic'];
            const scenarioNames = ['Pessimiste (-20%)', 'Réaliste', 'Optimiste (+20%)'];
            
            scenarios.forEach((scenario, index) => {
                const data = simulationData.scenarioAnalysis[scenario];
                if (data) {
                    doc.setFont(undefined, 'bold');
                    doc.text(scenarioNames[index], 20, yPosition);
                    doc.setFont(undefined, 'normal');
                    yPosition += 7;
                    
                    doc.text(`  Trésorerie finale: ${this.formatCurrency(data.finalCash)}`, 20, yPosition);
                    yPosition += 6;
                    doc.text(`  ROI: ${data.roi.toFixed(1)}%`, 20, yPosition);
                    yPosition += 6;
                    doc.text(`  Point mort: ${data.breakEvenMonth || 'Non atteint'}`, 20, yPosition);
                    yPosition += 10;
                }
            });
        }
        
        const filename = `${this.defaultFilename}_${this.getTimestamp()}.pdf`;
        doc.save(filename);
    }

    formatCurrency(value) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(value);
    }

    formatCompact(value) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
            notation: 'compact'
        }).format(value);
    }

    getTimestamp() {
        const now = new Date();
        return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    }

    
    // Phase 1 - Enhanced export with scenarios and goals
    exportScenarioComparison(scenarios, currentParams) {
        const exportData = {
            version: '1.1',
            exportDate: new Date().toISOString(),
            exportType: 'scenario_comparison',
            scenarios: {},
            summary: this.generateScenarioSummary(scenarios)
        };
        
        // Export all scenarios with data
        Object.keys(scenarios).forEach(key => {
            if (scenarios[key].params && scenarios[key].results) {
                exportData.scenarios[key] = {
                    name: scenarios[key].name,
                    parameters: scenarios[key].params,
                    results: {
                        metrics: scenarios[key].results.metrics,
                        finalCash: scenarios[key].results.cashFlow[scenarios[key].results.cashFlow.length - 1],
                        alerts: scenarios[key].results.alerts
                    }
                };
            }
        });
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });
        
        const filename = `budget_101_scenarios_${this.getTimestamp()}.json`;
        saveAs(blob, filename);
    }
    
    exportGoalsReport(goals, simulationData) {
        const exportData = {
            version: '1.1',
            exportDate: new Date().toISOString(),
            exportType: 'goals_report',
            goals: goals,
            achievements: this.generateAchievementSummary(goals),
            recommendations: this.generateGoalRecommendations(goals, simulationData)
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });
        
        const filename = `budget_101_goals_${this.getTimestamp()}.json`;
        saveAs(blob, filename);
    }
    
    exportExecutiveSummary(params, simulationData, scenarios = null, goals = null) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        let yPosition = 20;
        const lineHeight = 7;
        const pageHeight = 280;
        
        // Header
        doc.setFontSize(24);
        doc.setFont(undefined, 'bold');
        doc.text('Résumé Exécutif', 105, yPosition, { align: 'center' });
        yPosition += 10;
        
        doc.setFontSize(14);
        doc.setFont(undefined, 'normal');
        doc.text('École 101 - Business Plan Financier', 105, yPosition, { align: 'center' });
        yPosition += 8;
        
        doc.setFontSize(12);
        doc.text(`Période: Mars 2026 - Février 2031`, 105, yPosition, { align: 'center' });
        yPosition += 6;
        doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, 105, yPosition, { align: 'center' });
        yPosition += 20;
        
        // Executive Summary
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('🎯 Synthèse Stratégique', 20, yPosition);
        yPosition += 12;
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        const executiveSummary = this.generateExecutiveSummary(simulationData, params);
        const summaryLines = doc.splitTextToSize(executiveSummary, 170);
        summaryLines.forEach(line => {
            doc.text(line, 20, yPosition);
            yPosition += lineHeight;
        });
        
        yPosition += 10;
        
        // Key Metrics Dashboard
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('📊 Indicateurs Clés', 20, yPosition);
        yPosition += 12;
        
        doc.setFontSize(10);
        const keyMetrics = [
            [`Capital initial`, this.formatCurrency(params.initialCapital)],
            [`Trésorerie finale`, this.formatCurrency(simulationData.metrics.currentCash)],
            [`ROI sur 5 ans`, `${simulationData.metrics.roi.toFixed(1)}%`],
            [`Point mort`, simulationData.metrics.breakEvenMonth || 'Non atteint'],
            [`Marge nette`, `${simulationData.metrics.netMargin.toFixed(1)}%`],
            [`Nombre d'étudiants (final)`, simulationData.metrics.totalStudents.toString()],
            [`Taux de remplissage`, `${simulationData.metrics.fillRate.toFixed(1)}%`]
        ];
        
        keyMetrics.forEach(([label, value]) => {
            doc.setFont(undefined, 'bold');
            doc.text(`${label}:`, 20, yPosition);
            doc.setFont(undefined, 'normal');
            doc.text(value, 120, yPosition);
            yPosition += lineHeight;
        });
        
        // Goals Achievement (if available)
        if (goals) {
            yPosition += 10;
            doc.setFontSize(16);
            doc.setFont(undefined, 'bold');
            doc.text('🏆 Objectifs', 20, yPosition);
            yPosition += 12;
            
            doc.setFontSize(10);
            Object.values(goals).forEach(goal => {
                const status = goal.achieved ? '✅' : '⏳';
                doc.text(`${status} ${goal.name}: ${this.formatGoalValue(goal)}`, 20, yPosition);
                yPosition += lineHeight;
            });
        }
        
        // Risk Assessment
        if (yPosition > pageHeight - 80) {
            doc.addPage();
            yPosition = 20;
        }
        
        yPosition += 10;
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('⚠️ Analyse des Risques', 20, yPosition);
        yPosition += 12;
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        const riskAnalysis = this.generateRiskAnalysis(simulationData);
        const riskLines = doc.splitTextToSize(riskAnalysis, 170);
        riskLines.forEach(line => {
            doc.text(line, 20, yPosition);
            yPosition += lineHeight;
        });
        
        // Recommendations
        yPosition += 10;
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('💡 Recommandations', 20, yPosition);
        yPosition += 12;
        
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        const recommendations = this.generateRecommendations(simulationData, params);
        recommendations.forEach(rec => {
            doc.text(`• ${rec}`, 20, yPosition);
            yPosition += lineHeight * 1.5;
            
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
        });
        
        const filename = `budget_101_executive_summary_${this.getTimestamp()}.pdf`;
        doc.save(filename);
    }
    
    // Helper methods for enhanced export
    generateScenarioSummary(scenarios) {
        const summary = {
            totalScenarios: Object.keys(scenarios).length,
            savedScenarios: Object.values(scenarios).filter(s => s.params).length,
            activeScenario: Object.values(scenarios).find(s => s.isActive)?.name || 'Aucun'
        };
        
        return summary;
    }
    
    generateAchievementSummary(goals) {
        const total = Object.keys(goals).length;
        const achieved = Object.values(goals).filter(g => g.achieved).length;
        
        return {
            totalGoals: total,
            achievedGoals: achieved,
            achievementRate: total > 0 ? (achieved / total) * 100 : 0,
            summary: `${achieved}/${total} objectifs atteints (${Math.round((achieved / total) * 100)}%)`
        };
    }
    
    generateGoalRecommendations(goals, simulationData) {
        const recommendations = [];
        
        Object.entries(goals).forEach(([key, goal]) => {
            if (!goal.achieved) {
                switch (key) {
                    case 'breakeven':
                        recommendations.push('Considérer une augmentation des frais de scolarité ou une réduction des coûts fixes');
                        break;
                    case 'cashflowPositive':
                        recommendations.push('Améliorer la gestion de trésorerie et réduire les délais de paiement');
                        break;
                    case 'studentCapacity':
                        recommendations.push('Intensifier les efforts marketing et améliorer le taux de conversion');
                        break;
                    case 'monthlyProfit':
                        recommendations.push('Optimiser le mix revenus/coûts et explorer de nouvelles sources de revenus');
                        break;
                }
            }
        });
        
        return recommendations;
    }
    
    generateExecutiveSummary(simulationData, params) {
        const finalCash = simulationData.metrics.currentCash;
        const roi = simulationData.metrics.roi;
        const breakeven = simulationData.metrics.breakEvenMonth;
        
        let summary = `L'École 101 présente un modèle économique ${roi > 15 ? 'très attractif' : roi > 0 ? 'viable' : 'nécessitant des ajustements'} `;
        summary += `avec un ROI de ${roi.toFixed(1)}% sur 5 ans. `;
        
        if (breakeven) {
            summary += `Le seuil de rentabilité est atteint au mois ${breakeven}, `;
        } else {
            summary += `Le seuil de rentabilité n'est pas atteint sur la période étudiée, `;
        }
        
        summary += `aboutissant à une trésorerie finale de ${this.formatCurrency(finalCash)}. `;
        
        if (finalCash > params.initialCapital * 1.5) {
            summary += `Ce résultat démontre une croissance solide et une capacité à générer de la valeur.`;
        } else if (finalCash > 0) {
            summary += `Les résultats montrent une stabilité financière avec des marges d'amélioration.`;
        } else {
            summary += `Le modèle nécessite des optimisations pour assurer la viabilité long terme.`;
        }
        
        return summary;
    }
    
    generateRiskAnalysis(simulationData) {
        const risks = [];
        
        if (simulationData.metrics.currentCash < 0) {
            risks.push('Risque de trésorerie négative nécessitant un financement externe');
        }
        
        if (simulationData.metrics.burnRate > 20000) {
            risks.push('Burn rate élevé pouvant affecter la pérennité');
        }
        
        if (simulationData.metrics.fillRate < 60) {
            risks.push('Taux de remplissage faible exposant aux variations de recrutement');
        }
        
        if (simulationData.metrics.netMargin < 10) {
            risks.push('Marge nette réduite limitant les capacités d\'investissement');
        }
        
        if (risks.length === 0) {
            return 'L\'analyse révèle un profil de risque maîtrisé avec des indicateurs dans les normes sectorielles.';
        }
        
        return `Principaux risques identifiés: ${risks.join('; ')}.`;
    }
    
    generateRecommendations(simulationData, params) {
        const recommendations = [];
        
        // Revenue optimization
        if (simulationData.metrics.fillRate < 80) {
            recommendations.push('Développer une stratégie marketing ciblée pour améliorer le recrutement étudiant');
        }
        
        // Cost optimization
        if (simulationData.metrics.netMargin < 15) {
            recommendations.push('Analyser les postes de coûts pour identifier des opportunités d\'optimisation');
        }
        
        // Cash flow management
        if (simulationData.metrics.currentCash < params.initialCapital * 0.5) {
            recommendations.push('Mettre en place une gestion de trésorerie prévisionnelle renforcée');
        }
        
        // Growth opportunities
        if (simulationData.metrics.roi > 20) {
            recommendations.push('Envisager une expansion ou des investissements complémentaires');
        }
        
        // Risk mitigation
        if (simulationData.metrics.burnRate > 15000) {
            recommendations.push('Diversifier les sources de revenus pour réduire la dépendance aux frais de scolarité');
        }
        
        return recommendations;
    }
    
    formatGoalValue(goal) {
        if (!goal.current) return 'Non calculé';
        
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
    }
}