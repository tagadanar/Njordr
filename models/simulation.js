class SimulationEngine {
    constructor(params) {
        this.params = params;
        this.financialModel = new FinancialModel(params);
        this.taxCalculator = new FrenchTaxCalculator(params);
    }

    runCompleteSimulation() {
        const baseSimulation = this.financialModel.runSimulation();
        const taxReport = this.taxCalculator.generateTaxReport(baseSimulation);
        
        const simulationWithTaxes = this.integrateTaxes(baseSimulation, taxReport);
        const pnlData = this.generatePnLData(simulationWithTaxes);
        const scenarioAnalysis = this.generateScenarioAnalysis();
        
        return {
            ...simulationWithTaxes,
            taxReport,
            pnlData,
            scenarioAnalysis
        };
    }

    integrateTaxes(simulation, taxReport) {
        // Calculate taxes annually instead of cumulatively to fix the retention rate bug
        
        // First, calculate annual tax amounts for each year
        const annualTaxData = [];
        const totalMonths = simulation.expenses.length;
        const totalYears = Math.ceil(totalMonths / 12);
        
        for (let year = 0; year < totalYears; year++) {
            const startMonth = year * 12;
            const endMonth = Math.min((year + 1) * 12, totalMonths);
            
            // Calculate this year's revenue, expenses, and salaries
            let yearRevenue = 0;
            let yearExpenses = 0;
            let yearSalaries = 0;
            let yearDepreciation = 0;
            
            for (let month = startMonth; month < endMonth; month++) {
                yearRevenue += simulation.revenue[month].total;
                yearExpenses += simulation.expenses[month].total;
                yearSalaries += simulation.expenses[month].salaries;
                yearDepreciation += simulation.expenses[month].depreciation || 0;
            }
            
            // Taxable income excludes depreciation (non-cash expense)
            const yearTaxableIncome = yearRevenue - (yearExpenses - yearDepreciation);
            
            // Calculate this year's taxes
            const yearTaxes = {
                formationTaxes: this.taxCalculator.calculateFormationTaxes(yearSalaries),
                taxeSurSalaires: this.taxCalculator.calculateTaxeSurSalaires(yearSalaries),
                cfe: parseFloat(this.params.cfe),
                cvae: this.taxCalculator.calculateCVAE(yearRevenue),
                corporateTax: this.taxCalculator.calculateCorporateTax(yearTaxableIncome)
            };
            
            annualTaxData.push(yearTaxes);
        }
        
        // Now apply taxes to monthly expenses with proper timing
        const updatedExpenses = simulation.expenses.map((expense, index) => {
            const monthNumber = index + 1;
            const yearIndex = Math.floor(index / 12);
            const monthInYear = (index % 12) + 1;
            let monthlyTaxes = 0;
            
            if (yearIndex < annualTaxData.length) {
                const yearTaxes = annualTaxData[yearIndex];
                
                // Formation taxes - monthly (1/12 of this year's amount)
                monthlyTaxes += yearTaxes.formationTaxes / 12;
                
                // Taxe sur les salaires - monthly (1/12 of this year's amount)
                monthlyTaxes += yearTaxes.taxeSurSalaires / 12;
                
                // CFE - annual payment in December (month 12 of each year)
                if (monthInYear === 12) {
                    monthlyTaxes += yearTaxes.cfe;
                }
                
                // Corporate tax - quarterly payments (months 3, 6, 9, 12)
                if (monthInYear % 3 === 0) {
                    monthlyTaxes += yearTaxes.corporateTax / 4;
                }
                
                // CVAE - annual payment in December (month 12 of each year)
                if (monthInYear === 12) {
                    monthlyTaxes += yearTaxes.cvae;
                }
            }
            
            return {
                ...expense,
                taxes: monthlyTaxes,
                totalWithTaxes: expense.total + monthlyTaxes
            };
        });
        
        // Recalculate cash flow with updated expenses including proper payment delays
        // Use enhanced cash flow to preserve all required fields (operationalFlow, financingFlow, debtBalance)
        const financingCashFlows = this.financialModel.calculateFinancingCashFlows();
        const updatedCashFlow = this.financialModel.calculateEnhancedCashFlow(simulation.revenue, updatedExpenses, financingCashFlows);
        
        // CRITICAL: Recalculate metrics with updated cash flow to fix treasury discrepancy
        const updatedMetrics = this.financialModel.calculateMetrics(
            simulation.studentData, 
            simulation.revenue, 
            updatedExpenses, 
            updatedCashFlow
        );
        
        return {
            ...simulation,
            expenses: updatedExpenses,
            cashFlow: updatedCashFlow,
            metrics: updatedMetrics
        };
    }

    generatePnLData(simulation) {
        const monthlyPnL = simulation.months.map((month, index) => {
            const revenue = simulation.revenue[index].total;
            const expensesWithoutTaxes = simulation.expenses[index].total;
            const taxes = simulation.expenses[index].taxes || 0;
            const ebitda = revenue - expensesWithoutTaxes;  // EBITDA = revenue minus operating expenses (before taxes)
            const netIncome = ebitda - taxes;  // Net income = EBITDA minus taxes
            
            return {
                period: month.date,
                revenue,
                expenses: expensesWithoutTaxes + taxes,  // Total expenses including taxes for P&L display
                expensesWithoutTaxes,  // Operating expenses before taxes
                ebitda,
                taxes,
                netIncome,
                cumulative: index === 0 ? netIncome : 0
            };
        });
        
        for (let i = 1; i < monthlyPnL.length; i++) {
            monthlyPnL[i].cumulative = monthlyPnL[i - 1].cumulative + monthlyPnL[i].netIncome;
        }
        
        const yearlyPnL = this.aggregateByYear(monthlyPnL);
        const semesterPnL = this.aggregateBySemester(monthlyPnL);
        
        return {
            monthly: monthlyPnL,
            semester: semesterPnL,
            yearly: yearlyPnL
        };
    }

    aggregateByYear(monthlyData) {
        const years = {};
        
        monthlyData.forEach(month => {
            const year = month.period.split('-')[0];
            if (!years[year]) {
                years[year] = {
                    period: year,
                    revenue: 0,
                    expenses: 0,
                    ebitda: 0,
                    taxes: 0,
                    netIncome: 0
                };
            }
            
            years[year].revenue += month.revenue;
            years[year].expenses += month.expenses;
            years[year].ebitda += month.ebitda;
            years[year].taxes += month.taxes;
            years[year].netIncome += month.netIncome;
        });
        
        const yearlyData = Object.values(years);
        yearlyData.forEach((year, index) => {
            year.cumulative = index === 0 ? 
                year.netIncome : 
                yearlyData[index - 1].cumulative + year.netIncome;
        });
        
        return yearlyData;
    }

    aggregateBySemester(monthlyData) {
        const semesters = {};
        
        monthlyData.forEach(month => {
            const [year, monthNum] = month.period.split('-');
            const semester = (parseInt(monthNum) >= 3 && parseInt(monthNum) <= 8) ? 'S1' : 'S2';
            const key = `${year}-${semester}`;
            
            if (!semesters[key]) {
                semesters[key] = {
                    period: key,
                    revenue: 0,
                    expenses: 0,
                    ebitda: 0,
                    taxes: 0,
                    netIncome: 0
                };
            }
            
            semesters[key].revenue += month.revenue;
            semesters[key].expenses += month.expenses;
            semesters[key].ebitda += month.ebitda;
            semesters[key].taxes += month.taxes;
            semesters[key].netIncome += month.netIncome;
        });
        
        const semesterData = Object.values(semesters);
        semesterData.forEach((semester, index) => {
            semester.cumulative = index === 0 ? 
                semester.netIncome : 
                semesterData[index - 1].cumulative + semester.netIncome;
        });
        
        return semesterData;
    }

    generateScenarioAnalysis() {
        const scenarios = {
            pessimistic: this.runScenario(-20),
            realistic: this.runScenario(0),
            optimistic: this.runScenario(20)
        };
        
        return scenarios;
    }

    runScenario(variationPercent) {
        const modifiedParams = { ...this.params };
        
        modifiedParams.studentsMarch = Math.round(
            parseInt(this.params.studentsMarch) * (1 + variationPercent / 100)
        );
        modifiedParams.studentsSeptember = Math.round(
            parseInt(this.params.studentsSeptember) * (1 + variationPercent / 100)
        );
        modifiedParams.tuitionFee = parseFloat(this.params.tuitionFee) * (1 + variationPercent / 200);
        
        modifiedParams.rent = parseFloat(this.params.rent) * (1 - variationPercent / 200);
        modifiedParams.marketing = parseFloat(this.params.marketing) * (1 - variationPercent / 100);
        
        const scenarioModel = new FinancialModel(modifiedParams);
        const result = scenarioModel.runSimulation();
        
        return {
            finalCash: result.cashFlow[result.cashFlow.length - 1].balance,
            totalRevenue: result.revenue.reduce((sum, r) => sum + r.total, 0),
            totalExpenses: result.expenses.reduce((sum, e) => sum + e.total, 0),
            netIncome: result.metrics.netIncome,
            breakEvenMonth: result.metrics.breakEvenMonth,
            roi: result.metrics.roi
        };
    }

    runSensitivityAnalysis(variable, customRange = null) {
        // Define variable-specific ranges for meaningful analysis
        const variableRanges = {
            // High-impact revenue variables - smaller ranges
            'tuitionFee': [-50, -30, -20, -10, 0, 10, 20, 30, 50],
            'studentsMarch': [-60, -40, -20, -10, 0, 10, 20, 40, 60],
            'studentsSeptember': [-60, -40, -20, -10, 0, 10, 20, 40, 60],
            
            // Medium-impact revenue variables
            'roomRental': [-100, -50, -25, -10, 0, 10, 25, 50, 100],
            'apprenticeshipTax': [-80, -50, -25, -10, 0, 10, 25, 50, 80],
            
            // Staff cost variables - medium ranges
            'teacherSalary': [-40, -25, -15, -5, 0, 5, 15, 25, 40],
            'adminSalary': [-40, -25, -15, -5, 0, 5, 15, 25, 40],
            'externalTeacherRate': [-50, -30, -15, -5, 0, 5, 15, 30, 50],
            'externalHours': [-80, -50, -25, -10, 0, 10, 25, 50, 80],
            
            // Fixed cost variables - larger ranges needed
            'rent': [-30, -20, -10, -5, 0, 5, 10, 20, 30],
            'itEquipment': [-100, -75, -50, -25, 0, 25, 50, 75, 100],
            'softwareLicenses': [-100, -75, -50, -25, 0, 25, 50, 75, 100],
            'marketing': [-100, -75, -50, -25, 0, 25, 50, 75, 100],
            'insurance': [-50, -30, -15, -5, 0, 5, 15, 30, 50],
            'supplies': [-100, -75, -50, -25, 0, 25, 50, 75, 100],
            'utilities': [-60, -40, -20, -10, 0, 10, 20, 40, 60],
            
            // Business assumption variables - use absolute changes for percentages
            'retentionRate': [-20, -15, -10, -5, 0, 5, 10, 15, 20], // Absolute percentage points
            'annualGrowth': [-15, -10, -5, -2, 0, 2, 5, 10, 15], // Absolute percentage points
            'inflation': [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3], // Absolute percentage points
            'paymentDelay': [-30, -20, -10, -5, 0, 5, 10, 20, 30], // Absolute days
            'maxCapacity': [-40, -25, -15, -5, 0, 5, 15, 25, 40],
            
            // Composite variables
            'students': [-50, -30, -20, -10, 0, 10, 20, 30, 50],
            'costs': [-25, -15, -10, -5, 0, 5, 10, 15, 25]
        };
        
        const range = customRange || variableRanges[variable] || [-30, -20, -10, 0, 10, 20, 30];
        const results = [];
        
        range.forEach(variation => {
            const modifiedParams = { ...this.params };
            
            switch(variable) {
                // Revenue parameters
                case 'tuitionFee':
                    modifiedParams.tuitionFee = parseFloat(this.params.tuitionFee) * (1 + variation / 100);
                    break;
                case 'studentsMarch':
                    modifiedParams.studentsMarch = Math.max(0, Math.round(
                        parseInt(this.params.studentsMarch) * (1 + variation / 100)
                    ));
                    break;
                case 'studentsSeptember':
                    modifiedParams.studentsSeptember = Math.max(0, Math.round(
                        parseInt(this.params.studentsSeptember) * (1 + variation / 100)
                    ));
                    break;
                case 'roomRental':
                    modifiedParams.roomRental = Math.max(0, parseFloat(this.params.roomRental) * (1 + variation / 100));
                    break;
                case 'apprenticeshipTax':
                    modifiedParams.apprenticeshipTax = Math.max(0, parseFloat(this.params.apprenticeshipTax) * (1 + variation / 100));
                    break;
                
                // Staff cost parameters
                case 'teacherSalary':
                    modifiedParams.teacherSalary = parseFloat(this.params.teacherSalary) * (1 + variation / 100);
                    break;
                case 'adminSalary':
                    modifiedParams.adminSalary = parseFloat(this.params.adminSalary) * (1 + variation / 100);
                    break;
                case 'externalTeacherRate':
                    modifiedParams.externalTeacherRate = Math.max(0, parseFloat(this.params.externalTeacherRate) * (1 + variation / 100));
                    break;
                case 'externalHours':
                    modifiedParams.externalHours = Math.max(0, parseFloat(this.params.externalHours) * (1 + variation / 100));
                    break;
                
                // Fixed cost parameters
                case 'rent':
                    modifiedParams.rent = Math.max(0, parseFloat(this.params.rent) * (1 + variation / 100));
                    break;
                case 'itEquipment':
                    modifiedParams.itEquipment = Math.max(0, parseFloat(this.params.itEquipment) * (1 + variation / 100));
                    break;
                case 'softwareLicenses':
                    modifiedParams.softwareLicenses = Math.max(0, parseFloat(this.params.softwareLicenses) * (1 + variation / 100));
                    break;
                case 'marketing':
                    modifiedParams.marketing = Math.max(0, parseFloat(this.params.marketing) * (1 + variation / 100));
                    break;
                case 'insurance':
                    modifiedParams.insurance = Math.max(0, parseFloat(this.params.insurance) * (1 + variation / 100));
                    break;
                case 'supplies':
                    modifiedParams.supplies = Math.max(0, parseFloat(this.params.supplies) * (1 + variation / 100));
                    break;
                case 'utilities':
                    modifiedParams.utilities = Math.max(0, parseFloat(this.params.utilities) * (1 + variation / 100));
                    break;
                
                // Business assumption parameters - use absolute changes for these
                case 'retentionRate':
                    modifiedParams.retentionRate = Math.min(100, Math.max(0, 
                        parseFloat(this.params.retentionRate) + variation
                    ));
                    break;
                case 'annualGrowth':
                    modifiedParams.annualGrowth = Math.max(-50, Math.min(100, 
                        parseFloat(this.params.annualGrowth) + variation
                    ));
                    break;
                case 'inflation':
                    modifiedParams.inflation = Math.max(0, parseFloat(this.params.inflation) + variation);
                    break;
                case 'paymentDelay':
                    modifiedParams.paymentDelay = Math.max(0, Math.min(365, 
                        parseFloat(this.params.paymentDelay) + variation
                    ));
                    break;
                case 'maxCapacity':
                    modifiedParams.maxCapacity = Math.max(20, Math.round(
                        parseInt(this.params.maxCapacity) * (1 + variation / 100)
                    ));
                    break;
                
                // Composite variables
                case 'students':
                    modifiedParams.studentsMarch = Math.max(0, Math.round(
                        parseInt(this.params.studentsMarch) * (1 + variation / 100)
                    ));
                    modifiedParams.studentsSeptember = Math.max(0, Math.round(
                        parseInt(this.params.studentsSeptember) * (1 + variation / 100)
                    ));
                    break;
                case 'costs':
                    // Apply variation to all major cost categories
                    modifiedParams.rent = parseFloat(this.params.rent) * (1 + variation / 100);
                    modifiedParams.teacherSalary = parseFloat(this.params.teacherSalary) * (1 + variation / 100);
                    modifiedParams.adminSalary = parseFloat(this.params.adminSalary) * (1 + variation / 100);
                    modifiedParams.marketing = parseFloat(this.params.marketing) * (1 + variation / 100);
                    modifiedParams.itEquipment = parseFloat(this.params.itEquipment) * (1 + variation / 100);
                    modifiedParams.softwareLicenses = parseFloat(this.params.softwareLicenses) * (1 + variation / 100);
                    modifiedParams.insurance = parseFloat(this.params.insurance) * (1 + variation / 100);
                    modifiedParams.supplies = parseFloat(this.params.supplies) * (1 + variation / 100);
                    modifiedParams.utilities = parseFloat(this.params.utilities) * (1 + variation / 100);
                    break;
            }
            
            const model = new FinancialModel(modifiedParams);
            const simulation = model.runSimulation();
            
            // Calculate the actual parameter value for display
            let actualValue;
            const percentageVariables = ['retentionRate', 'annualGrowth', 'inflation'];
            const dayVariables = ['paymentDelay'];
            const studentVariables = ['studentsMarch', 'studentsSeptember', 'maxCapacity'];
            
            if (variable === 'students') {
                actualValue = `${parseInt(modifiedParams.studentsMarch) + parseInt(modifiedParams.studentsSeptember)} étudiants/an`;
            } else if (variable === 'costs') {
                actualValue = `${variation >= 0 ? '+' : ''}${variation}% tous coûts`;
            } else if (percentageVariables.includes(variable)) {
                actualValue = `${modifiedParams[variable]}%`;
            } else if (dayVariables.includes(variable)) {
                actualValue = `${modifiedParams[variable]} jours`;
            } else if (studentVariables.includes(variable)) {
                actualValue = `${Math.round(modifiedParams[variable])} ${variable.includes('student') ? 'étudiants' : 'places'}`;
            } else if (variable === 'externalTeacherRate') {
                actualValue = `${Math.round(modifiedParams[variable])}€/h`;
            } else if (variable === 'externalHours') {
                actualValue = `${Math.round(modifiedParams[variable])} h/mois`;
            } else {
                // For monetary values
                actualValue = new Intl.NumberFormat('fr-FR', {
                    style: 'currency',
                    currency: 'EUR',
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0
                }).format(modifiedParams[variable]);
            }
            
            results.push({
                variation,
                actualValue,
                finalCash: simulation.cashFlow[simulation.cashFlow.length - 1].balance,
                netIncome: simulation.metrics.netIncome,
                roi: simulation.metrics.roi
            });
        });
        
        return results;
    }

    runMonteCarlo(iterations = 1000) {
        const results = [];
        
        for (let i = 0; i < iterations; i++) {
            const randomParams = this.generateRandomParams();
            const model = new FinancialModel(randomParams);
            const simulation = model.runSimulation();
            
            results.push({
                finalCash: simulation.cashFlow[simulation.cashFlow.length - 1].balance,
                netIncome: simulation.metrics.netIncome,
                roi: simulation.metrics.roi,
                breakEven: simulation.metrics.breakEvenMonth !== null
            });
        }
        
        results.sort((a, b) => a.finalCash - b.finalCash);
        
        return {
            successRate: (results.filter(r => r.finalCash > 0).length / iterations) * 100,
            median: results[Math.floor(iterations / 2)].finalCash,
            percentile5: results[Math.floor(iterations * 0.05)].finalCash,
            percentile95: results[Math.floor(iterations * 0.95)].finalCash,
            avgROI: results.reduce((sum, r) => sum + r.roi, 0) / iterations,
            breakEvenRate: (results.filter(r => r.breakEven).length / iterations) * 100
        };
    }

    generateRandomParams() {
        const randomVariation = () => (Math.random() - 0.5) * 0.4;
        
        return {
            ...this.params,
            studentsMarch: Math.round(
                parseInt(this.params.studentsMarch) * (1 + randomVariation())
            ),
            studentsSeptember: Math.round(
                parseInt(this.params.studentsSeptember) * (1 + randomVariation())
            ),
            tuitionFee: parseFloat(this.params.tuitionFee) * (1 + randomVariation() * 0.3),
            retentionRate: Math.min(100, Math.max(70, 
                parseFloat(this.params.retentionRate) + randomVariation() * 20
            )),
            rent: parseFloat(this.params.rent) * (1 + randomVariation() * 0.2),
            teacherSalary: parseFloat(this.params.teacherSalary) * (1 + randomVariation() * 0.2),
            marketing: parseFloat(this.params.marketing) * (1 + randomVariation() * 0.5),
            inflation: Math.max(0, parseFloat(this.params.inflation) + randomVariation() * 3)
        };
    }
}