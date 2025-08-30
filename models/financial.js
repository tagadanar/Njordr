class FinancialModel {
    constructor(params) {
        this.params = params;
        this.startDate = dayjs('2026-03-01');
        this.endDate = dayjs('2031-02-28');
        this.months = [];
        this.generateMonths();
    }

    generateMonths() {
        let currentDate = this.startDate;
        while (currentDate.isBefore(this.endDate) || currentDate.isSame(this.endDate)) {
            this.months.push({
                date: currentDate.format('YYYY-MM'),
                month: currentDate.month() + 1,
                year: currentDate.year(),
                // Academic semesters: Sept-Jan (S1), Feb-June (S2)
                academicSemester: (currentDate.month() >= 8 || currentDate.month() <= 0) ? 1 : 2,
                // Financial semesters for reporting
                semester: (currentDate.month() >= 2 && currentDate.month() <= 7) ? 1 : 2,
                isMarch: currentDate.month() === 2,
                isSeptember: currentDate.month() === 8,
                isJanuary: currentDate.month() === 0,
                isApril: currentDate.month() === 3
            });
            currentDate = currentDate.add(1, 'month');
        }
    }

    calculateStudentEvolution() {
        let students = 0;
        let studentData = [];
        let cohorts = []; // Track each cohort with their entry date and size
        
        this.months.forEach((month, index) => {
            let newStudents = 0;
            
            if (month.isMarch) {
                newStudents = parseInt(this.params.studentsMarch);
            } else if (month.isSeptember) {
                newStudents = parseInt(this.params.studentsSeptember);
            }
            
            // Apply gradual annual growth (compound monthly)
            const annualGrowthRate = parseFloat(this.params.annualGrowth) / 100;
            const monthlyGrowthRate = Math.pow(1 + annualGrowthRate, 1/12) - 1;
            const growthFactor = Math.pow(1 + monthlyGrowthRate, index);
            newStudents = Math.round(newStudents * growthFactor);
            
            const retentionRate = parseFloat(this.params.retentionRate) / 100;
            const monthlyRetentionRate = Math.pow(retentionRate, 1/12);
            
            // Add new cohort if there are new students
            if (newStudents > 0) {
                cohorts.push({
                    entryMonth: index,
                    entryDate: month.date,
                    size: newStudents
                });
            }
            
            // Apply retention to each cohort
            let totalStudents = 0;
            let studentsYear1_2 = 0;
            let studentsYear3_5 = 0;
            let dropouts = 0;
            
            cohorts = cohorts.map(cohort => {
                // Calculate months since entry
                const monthsSinceEntry = index - cohort.entryMonth;
                const yearOfStudy = Math.floor(monthsSinceEntry / 12) + 1;
                
                // Apply retention more carefully to avoid premature loss
                const oldSize = cohort.size;
                // Use rounding instead of floor to be less aggressive
                cohort.size = Math.round(cohort.size * monthlyRetentionRate);
                // Ensure we don't drop below 1 student until very low retention
                if (cohort.size === 0 && oldSize > 0 && monthlyRetentionRate > 0.5) {
                    cohort.size = 1; // Keep at least 1 student unless retention is very low
                }
                dropouts += oldSize - cohort.size;
                
                // Count students by year group
                if (yearOfStudy <= 2) {
                    studentsYear1_2 += cohort.size;
                } else if (yearOfStudy <= 5) {
                    studentsYear3_5 += cohort.size;
                }
                // Students beyond year 5 are considered graduated and not counted
                
                if (yearOfStudy <= 5) {
                    totalStudents += cohort.size;
                }
                
                return cohort;
            }).filter(cohort => cohort.size > 0); // Remove cohorts with no students
            
            // Apply capacity limit
            if (totalStudents > parseInt(this.params.maxCapacity)) {
                const ratio = parseInt(this.params.maxCapacity) / totalStudents;
                studentsYear1_2 = Math.floor(studentsYear1_2 * ratio);
                studentsYear3_5 = Math.floor(studentsYear3_5 * ratio);
                totalStudents = parseInt(this.params.maxCapacity);
            }
            
            // Validate all values to prevent NaN
            const validTotalStudents = isNaN(totalStudents) ? 0 : Math.floor(totalStudents);
            const validStudentsYear1_2 = isNaN(studentsYear1_2) ? 0 : Math.floor(studentsYear1_2);
            const validStudentsYear3_5 = isNaN(studentsYear3_5) ? 0 : Math.floor(studentsYear3_5);
            const validNewStudents = isNaN(newStudents) ? 0 : Math.floor(newStudents);
            const validDropouts = isNaN(dropouts) ? 0 : Math.floor(dropouts);
            
            studentData.push({
                month: month.date,
                totalStudents: validTotalStudents,
                studentsYear1_2: validStudentsYear1_2,
                studentsYear3_5: validStudentsYear3_5,
                newStudents: validNewStudents,
                dropouts: validDropouts,
                cohorts: cohorts.map(c => ({...c})) // Store cohort snapshot
            });
        });
        
        return studentData;
    }

    calculateStaffEvolution(studentData) {
        let permanentTeachers = parseInt(this.params.permanentTeachers);
        let adminStaff = parseInt(this.params.adminStaff);
        let staffData = [];
        
        const teacherRecruitmentInterval = parseInt(this.params.teacherRecruitmentInterval);
        const adminRecruitmentInterval = parseInt(this.params.adminRecruitmentInterval);
        
        this.months.forEach((month, index) => {
            let newTeachers = 0;
            let newAdmins = 0;
            
            // Teacher recruitment based on interval (if > 0)
            if (teacherRecruitmentInterval > 0 && index > 0 && index % teacherRecruitmentInterval === 0) {
                // Add 1 teacher every recruitment interval
                newTeachers = 1;
                permanentTeachers += 1;
            }
            
            // Admin recruitment based on interval (if > 0)
            if (adminRecruitmentInterval > 0 && index > 0 && index % adminRecruitmentInterval === 0) {
                // Add 1 admin every recruitment interval
                newAdmins = 1;
                adminStaff += 1;
            }
            
            // Calculate student-to-teacher ratio using passed studentData
            const currentStudents = studentData[index]?.totalStudents || 0;
            const studentToTeacherRatio = permanentTeachers > 0 ? currentStudents / permanentTeachers : 0;
            
            // Calculate total FTE including external teachers
            const externalHours = parseInt(this.params.externalHours);
            const externalTeacherFTE = externalHours / 120; // Standard 120h/month = 1 FTE (30h/week × 4 weeks)
            const totalTeachingFTE = permanentTeachers + externalTeacherFTE;
            
            staffData.push({
                month: month.date,
                permanentTeachers: permanentTeachers,
                adminStaff: adminStaff,
                newTeachers: newTeachers,
                newAdmins: newAdmins,
                totalStaff: permanentTeachers + adminStaff,
                studentToTeacherRatio: Math.round(studentToTeacherRatio * 10) / 10,
                totalTeachingFTE: Math.round(totalTeachingFTE * 10) / 10,
                externalTeacherFTE: Math.round(externalTeacherFTE * 10) / 10
            });
        });
        
        return staffData;
    }

    calculateFinancingCashFlows() {
        const financingData = [];
        const hasLoan = this.params.hasLoan === true || this.params.hasLoan === 'true';
        const loanAmount = Math.max(0, parseFloat(this.params.loanAmount) || 0); // Ensure non-negative
        const annualRate = parseFloat(this.params.loanInterestRate) / 100;
        const loanTermMonths = Math.max(0, parseInt(this.params.loanTermMonths) ?? 60); // Ensure non-negative
        const loanStartMonth = parseInt(this.params.loanStartMonth) || 0;
        
        // Calculate monthly payment using standard amortization formula
        const monthlyRate = annualRate / 12;
        let monthlyPayment = 0;
        
        // Only proceed if loan is valid (positive amount, positive term)
        if (hasLoan && loanAmount > 0 && loanTermMonths > 0) {
            if (monthlyRate > 0) {
                monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, loanTermMonths)) / 
                                (Math.pow(1 + monthlyRate, loanTermMonths) - 1);
            } else {
                monthlyPayment = loanAmount / loanTermMonths; // 0% interest case
            }
        }
        
        let remainingBalance = (hasLoan && loanAmount > 0 && loanTermMonths > 0) ? loanAmount : 0;
        
        this.months.forEach((month, index) => {
            let loanProceeds = 0;
            let principalPayment = 0;
            let interestPayment = 0;
            
            // Only provide loan proceeds if loan is valid
            if (hasLoan && loanAmount > 0 && loanTermMonths > 0 && index === loanStartMonth) {
                loanProceeds = loanAmount;
            }
            
            // Only make payments if loan is valid and active
            if (hasLoan && loanAmount > 0 && loanTermMonths > 0 && index >= loanStartMonth && remainingBalance > 0) {
                // Calculate interest for this month
                interestPayment = remainingBalance * monthlyRate;
                principalPayment = Math.min(monthlyPayment - interestPayment, remainingBalance);
                remainingBalance -= principalPayment;
                
                // Handle rounding on final payment
                if (remainingBalance < 1) {
                    remainingBalance = 0;
                }
            }
            
            financingData.push({
                month: month.date,
                loanProceeds,
                principalPayment,
                interestPayment,
                totalPayment: principalPayment + interestPayment,
                remainingBalance,
                netFinancingFlow: loanProceeds - principalPayment - interestPayment
            });
        });
        
        return financingData;
    }
    
    calculateDonationsAndGrants(studentData) {
        const donationData = [];
        let cumulativeAlumni = 0;
        
        this.months.forEach((month, index) => {
            const inflationFactor = Math.pow(1 + parseFloat(this.params.inflation) / 100, index / 12);
            const growthFactor = Math.pow(1 + parseFloat(this.params.donationGrowthRate) / 100, index / 12);
            
            // Calculate alumni base (students who graduated 3+ years ago)
            if (index >= 36) { // After 3 years
                const graduatedIndex = index - 36; // 3 years ago
                if (graduatedIndex >= 0 && studentData[graduatedIndex]) {
                    // Rough estimate: 20% of students graduate each year
                    cumulativeAlumni += studentData[graduatedIndex].totalStudents * 0.2;
                }
            }
            
            // Alumni donations (annual in December)
            let alumniDonations = 0;
            if (month.month === 12 && cumulativeAlumni > 0) {
                const donatingAlumni = cumulativeAlumni * (parseFloat(this.params.alumniDonationRate) / 100);
                alumniDonations = donatingAlumni * parseFloat(this.params.avgAlumniDonation) * 
                                 inflationFactor * growthFactor;
            }
            
            // Major donor contributions (quarterly)
            let majorDonations = 0;
            if ((month.month % 3) === 0) { // March, June, September, December
                majorDonations = parseInt(this.params.majorDonorCount) * 
                               parseFloat(this.params.majorDonorAmount) * inflationFactor / 4;
            }
            
            // Grant income
            let grantIncome = 0;
            
            // One-time grants (randomly distributed based on success rate)
            if (month.month === 6 || month.month === 12) { // Twice yearly grant cycles
                const applications = parseInt(this.params.grantApplications) / 2;
                const successRate = parseFloat(this.params.grantSuccessRate) / 100;
                const expectedGrants = applications * successRate;
                grantIncome += expectedGrants * parseFloat(this.params.avgGrantAmount) * inflationFactor;
            }
            
            // Recurring grants (monthly distribution)
            const recurringMonthly = (parseInt(this.params.recurringGrants) * 
                                     parseFloat(this.params.recurringGrantAmount) * inflationFactor) / 12;
            grantIncome += recurringMonthly;
            
            donationData.push({
                month: month.date,
                alumniDonations,
                majorDonations,
                grantIncome,
                totalPhilanthropy: alumniDonations + majorDonations + grantIncome,
                cumulativeAlumni: Math.round(cumulativeAlumni)
            });
        });
        
        return donationData;
    }
    
    calculateRevenue(studentData, staffData) {
        return this.months.map((month, index) => {
            const student = studentData[index];
            const inflationFactor = Math.pow(1 + parseFloat(this.params.inflation) / 100, index / 12);
            
            // Get student counts by year group
            const studentsYear1_2 = student.studentsYear1_2 || 0;
            const studentsYear3_5 = student.studentsYear3_5 || 0;
            
            let tuitionRevenue = 0;
            // French school semester payment schedule: September (S1) and March (S2)
            const isPaymentMonth = month.isSeptember || month.isMarch;
            
            if (isPaymentMonth) {
                // Years 1-2: Students pay regular tuition
                const tuitionYear1_2 = parseFloat(this.params.tuitionFee);
                tuitionRevenue += studentsYear1_2 * tuitionYear1_2 * inflationFactor;
                
                // Years 3-5: Students in apprenticeship pay higher tuition
                const tuitionYear3_5 = parseFloat(this.params.apprenticeTuitionFee || 5000);
                tuitionRevenue += studentsYear3_5 * tuitionYear3_5 * inflationFactor;
            }
            
            let roomRental = parseFloat(this.params.roomRental) * inflationFactor;
            if (index < parseInt(this.params.rentFreeMonths)) {
                roomRental = 0;
            }
            
            // Apprenticeship tax and government funding
            let apprenticeshipRevenue = 0;
            let governmentSubsidies = 0;
            let companyPartnerships = 0;
            
            if (month.isSeptember) {
                // Apprenticeship tax received from regional collection (annual in September)
                const yearsPassed = Math.floor(index / 12);
                const annualGrowthRate = 1 + (parseFloat(this.params.annualGrowth) / 100);
                apprenticeshipRevenue = parseFloat(this.params.apprenticeshipTax) * 
                                       Math.pow(annualGrowthRate, yearsPassed) * inflationFactor;
            }
            
            // Company partnerships for apprentices (monthly funding)
            // Companies pay approximately 3000€/year per apprentice for training costs
            const companyFundingPerApprenticePerYear = 3000;
            companyPartnerships = (studentsYear3_5 * companyFundingPerApprenticePerYear / 12) * inflationFactor;
            
            // Government subsidies (monthly based on student operations)
            const governmentSubsidyRate = parseFloat(this.params.governmentSubsidyRate) / 100;
            // Use weighted average tuition for operational base calculation
            const avgTuitionPerStudent = student.totalStudents > 0 ? 
                ((studentsYear1_2 * parseFloat(this.params.tuitionFee) + 
                  studentsYear3_5 * parseFloat(this.params.apprenticeTuitionFee || 5000)) / student.totalStudents) : 0;
            const monthlyOperationalBase = student.totalStudents * (avgTuitionPerStudent * 2 / 12);
            governmentSubsidies = monthlyOperationalBase * governmentSubsidyRate * inflationFactor;
            
            // CPF funding for continuing education (quarterly)
            let cpfFunding = 0;
            const isQuarterlyMonth = month.month === 3 || month.month === 6 || 
                                     month.month === 9 || month.month === 12;
            if (isQuarterlyMonth) {
                // CPF is based on continuing education students (estimate 10% of total)
                const continuingEdStudents = student.totalStudents * 0.1;
                const cpfRate = parseFloat(this.params.cpfFundingRate) / 100;
                const avgCpfAmount = 2000; // Average CPF funding per student per year
                cpfFunding = (continuingEdStudents * avgCpfAmount * cpfRate) / 4 * inflationFactor;
            }
            
            const totalRevenue = tuitionRevenue + roomRental + apprenticeshipRevenue + 
                               governmentSubsidies + cpfFunding + companyPartnerships;
            
            return {
                month: month.date,
                tuition: tuitionRevenue,
                roomRental: roomRental,
                apprenticeship: apprenticeshipRevenue,
                governmentSubsidies: governmentSubsidies,
                cpfFunding: cpfFunding,
                companyPartnerships: companyPartnerships,
                total: totalRevenue,
                // Breakdown for analysis
                studentsYear1_2: studentsYear1_2,
                studentsYear3_5: studentsYear3_5,
                tuitionYear1_2: studentsYear1_2 > 0 ? parseFloat(this.params.tuitionFee) : 0,
                tuitionYear3_5: studentsYear3_5 > 0 ? parseFloat(this.params.apprenticeTuitionFee || 5000) : 0
            };
        });
    }

    calculateExpenses(studentData, staffData, depreciationData = null) {
        return this.months.map((month, index) => {
            const inflationFactor = Math.pow(1 + parseFloat(this.params.inflation) / 100, index / 12);
            
            // Use dynamic staff numbers from staffData instead of static params
            const currentStaff = staffData[index];
            const teacherSalaries = currentStaff.permanentTeachers * 
                                   parseFloat(this.params.teacherSalary) * inflationFactor;
            
            const adminSalaries = currentStaff.adminStaff * 
                                 parseFloat(this.params.adminSalary) * inflationFactor;
            
            const socialCharges = (teacherSalaries + adminSalaries) * 
                                 (parseFloat(this.params.socialCharges) / 100);
            
            const externalTeachersCost = parseFloat(this.params.externalTeacherRate) * 
                                        parseInt(this.params.externalHours) * inflationFactor;
            const externalTeachers = externalTeachersCost * (1 + parseFloat(this.params.socialCharges) / 100);
            
            let rent = parseFloat(this.params.rent) * inflationFactor;
            if (index < parseInt(this.params.rentFreeMonths)) {
                rent = 0;
            }
            
            const itEquipment = parseFloat(this.params.itEquipment) * inflationFactor;
            const softwareLicenses = parseFloat(this.params.softwareLicenses) * inflationFactor;
            const marketing = parseFloat(this.params.marketing) * inflationFactor;
            const insurance = parseFloat(this.params.insurance) * inflationFactor;
            const supplies = parseFloat(this.params.supplies) * inflationFactor;
            const utilities = parseFloat(this.params.utilities) * inflationFactor;
            
            // Regulatory Compliance Costs
            let qualiopiCosts = 0;
            let auditCosts = 0;
            let qualityAssuranceCosts = 0;
            let legalComplianceCosts = 0;
            
            // Qualiopi initial cost (one-time in first year)
            if (index === 0) {
                qualiopiCosts += parseFloat(this.params.qualiopiInitialCost);
            }
            
            // Annual Qualiopi maintenance (in September each year)
            if (month.isSeptember) {
                qualiopiCosts += parseFloat(this.params.qualiopiAnnualCost) * inflationFactor;
            }
            
            // Monthly distribution of annual compliance costs
            auditCosts = (parseFloat(this.params.auditCosts) * inflationFactor) / 12;
            qualityAssuranceCosts = (parseFloat(this.params.qualityAssuranceCosts) * inflationFactor) / 12;
            legalComplianceCosts = (parseFloat(this.params.legalComplianceCosts) * inflationFactor) / 12;
            
            const totalComplianceCosts = qualiopiCosts + auditCosts + qualityAssuranceCosts + legalComplianceCosts;
            
            // Add depreciation if available
            const monthlyDepreciation = depreciationData && depreciationData[index] ? 
                depreciationData[index].totalDepreciation : 0;
            
            const totalExpenses = teacherSalaries + adminSalaries + socialCharges + 
                                 externalTeachers + rent + itEquipment + softwareLicenses + 
                                 marketing + insurance + supplies + utilities + totalComplianceCosts + monthlyDepreciation;
            
            return {
                month: month.date,
                teacherSalaries: teacherSalaries,
                adminSalaries: adminSalaries,
                salaries: teacherSalaries + adminSalaries,
                socialCharges: socialCharges,
                externalTeachers: externalTeachers,
                rent: rent,
                itEquipment: itEquipment,
                softwareLicenses: softwareLicenses,
                marketing: marketing,
                insurance: insurance,
                supplies: supplies,
                utilities: utilities,
                
                // Compliance Costs Breakdown
                qualiopiCosts: qualiopiCosts,
                auditCosts: auditCosts,
                qualityAssuranceCosts: qualityAssuranceCosts,
                legalComplianceCosts: legalComplianceCosts,
                totalComplianceCosts: totalComplianceCosts,
                depreciation: monthlyDepreciation,
                
                total: totalExpenses,
                staffCount: currentStaff.totalStaff
            };
        });
    }

    calculateEnhancedCashFlow(revenue, expenses, financingCashFlows) {
        let cashBalance = parseFloat(this.params.initialCapital);
        const paymentDelayDays = parseInt(this.params.paymentDelay);
        
        // Add initial loan proceeds to starting capital if loan starts at month 0
        if (financingCashFlows && financingCashFlows[0]) {
            cashBalance += financingCashFlows[0].loanProceeds;
        }
        
        // Track accounts receivable and delayed payments
        let accountsReceivable = 0;
        const delayedPayments = new Array(this.months.length).fill(0);
        
        return this.months.map((month, index) => {
            let monthlyRevenue = 0;
            const currentRevenue = revenue[index].total;
            
            // Apply payment delays (same logic as before)
            if (month.isMarch || month.isSeptember) {
                if (paymentDelayDays === 0) {
                    monthlyRevenue = currentRevenue;
                    accountsReceivable = 0;
                } else if (paymentDelayDays <= 15) {
                    monthlyRevenue = currentRevenue * 0.8;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.2;
                    }
                    accountsReceivable = currentRevenue * 0.2;
                } else if (paymentDelayDays <= 30) {
                    monthlyRevenue = currentRevenue * 0.6;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.3;
                    }
                    if (index < delayedPayments.length - 2) {
                        delayedPayments[index + 2] += currentRevenue * 0.1;
                    }
                    accountsReceivable = currentRevenue * 0.4;
                } else {
                    monthlyRevenue = currentRevenue * 0.4;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.4;
                    }
                    if (index < delayedPayments.length - 2) {
                        delayedPayments[index + 2] += currentRevenue * 0.2;
                    }
                    accountsReceivable = currentRevenue * 0.6;
                }
            } else {
                monthlyRevenue = currentRevenue;
            }
            
            monthlyRevenue += delayedPayments[index];
            
            // Include financing flows
            const financing = financingCashFlows[index];
            const loanInflow = financing.loanProceeds;
            const loanOutflow = financing.principalPayment;
            
            const monthlyExpenses = expenses[index].totalWithFinancing || expenses[index].totalWithTaxes || expenses[index].total;
            const operationalFlow = monthlyRevenue - monthlyExpenses;
            const financingFlow = loanInflow - loanOutflow;
            const netCashFlow = operationalFlow + financingFlow;
            
            cashBalance += netCashFlow;
            
            // Validate all values to prevent NaN in cash flow data
            const validRevenue = isNaN(monthlyRevenue) ? 0 : monthlyRevenue;
            const validExpenses = isNaN(monthlyExpenses) ? 0 : monthlyExpenses;
            const validOperationalFlow = isNaN(operationalFlow) ? 0 : operationalFlow;
            const validFinancingFlow = isNaN(financingFlow) ? 0 : financingFlow;
            const validNetFlow = isNaN(netCashFlow) ? 0 : netCashFlow;
            const validBalance = isNaN(cashBalance) ? 0 : cashBalance;
            const validAccountsReceivable = isNaN(accountsReceivable) ? 0 : accountsReceivable;
            const validDebtBalance = isNaN(financing.remainingBalance) ? 0 : financing.remainingBalance;
            
            return {
                month: month.date,
                revenue: validRevenue,
                expenses: validExpenses,
                operationalFlow: validOperationalFlow,
                financingFlow: validFinancingFlow,
                netFlow: validNetFlow,
                balance: validBalance,
                accountsReceivable: validAccountsReceivable,
                debtBalance: validDebtBalance
            };
        });
    }
    
    calculateCashFlow(revenue, expenses) {
        let cashBalance = parseFloat(this.params.initialCapital);
        const paymentDelayDays = parseInt(this.params.paymentDelay);
        
        // Track accounts receivable and delayed payments
        let accountsReceivable = 0;
        const delayedPayments = new Array(this.months.length).fill(0);
        
        return this.months.map((month, index) => {
            let monthlyRevenue = 0;
            const currentRevenue = revenue[index].total;
            
            // Education-specific payment delay modeling
            // Semester payments (March/September) have different payment patterns than monthly revenue
            if (month.isMarch || month.isSeptember) {
                // Large semester payments - realistic payment schedule
                if (paymentDelayDays === 0) {
                    monthlyRevenue = currentRevenue;
                    accountsReceivable = 0;
                } else if (paymentDelayDays <= 15) {
                    // Short delay: 80% immediate, 20% next month
                    monthlyRevenue = currentRevenue * 0.8;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.2;
                    }
                    accountsReceivable = currentRevenue * 0.2;
                } else if (paymentDelayDays <= 30) {
                    // Medium delay: 60% immediate, 30% next month, 10% in 2 months
                    monthlyRevenue = currentRevenue * 0.6;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.3;
                    }
                    if (index < delayedPayments.length - 2) {
                        delayedPayments[index + 2] += currentRevenue * 0.1;
                    }
                    accountsReceivable = currentRevenue * 0.4;
                } else {
                    // Long delay: 40% immediate, 40% next month, 20% in 2 months
                    monthlyRevenue = currentRevenue * 0.4;
                    if (index < delayedPayments.length - 1) {
                        delayedPayments[index + 1] += currentRevenue * 0.4;
                    }
                    if (index < delayedPayments.length - 2) {
                        delayedPayments[index + 2] += currentRevenue * 0.2;
                    }
                    accountsReceivable = currentRevenue * 0.6;
                }
            } else {
                // Regular monthly revenue (room rental, apprenticeship tax, etc.)
                monthlyRevenue = currentRevenue;
            }
            
            // Add any delayed payments from previous months
            monthlyRevenue += delayedPayments[index];
            
            const monthlyExpenses = expenses[index].totalWithTaxes || expenses[index].total;
            const netCashFlow = monthlyRevenue - monthlyExpenses;
            cashBalance += netCashFlow;
            
            return {
                month: month.date,
                revenue: monthlyRevenue,
                expenses: monthlyExpenses,
                netFlow: netCashFlow,
                balance: cashBalance,
                accountsReceivable: accountsReceivable
            };
        });
    }

    calculateMetrics(studentData, revenue, expenses, cashFlow) {
        const totalStudents = studentData[studentData.length - 1].totalStudents;
        const monthlyRevenue = revenue[revenue.length - 1].total;
        const monthlyExpenses = expenses[expenses.length - 1].total;
        
        const totalRevenue = revenue.reduce((sum, r) => sum + r.total, 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + e.total, 0);
        const netIncome = totalRevenue - totalExpenses;
        
        const marketingCosts = expenses.reduce((sum, e) => sum + e.marketing, 0);
        const totalNewStudents = studentData.reduce((sum, s) => sum + s.newStudents, 0);
        const cac = totalNewStudents > 0 ? marketingCosts / totalNewStudents : 0;
        
        const retentionRate = parseFloat(this.params.retentionRate) / 100;
        const inflationRate = parseFloat(this.params.inflation) / 100;
        const tuitionPerSemester = parseFloat(this.params.tuitionFee);
        
        // Enhanced LTV calculation with cohort-based analysis
        const ltv = this.calculateEnhancedLTV({
            tuitionPerSemester,
            retentionRate,
            inflationRate,
            studentsMarch: parseInt(this.params.studentsMarch),
            studentsSeptember: parseInt(this.params.studentsSeptember),
            annualGrowth: parseFloat(this.params.annualGrowth) / 100
        });
        
        const currentCash = cashFlow[cashFlow.length - 1].balance;
        
        // Calculate runway using rolling average considering seasonal revenue patterns
        let avgMonthlyBurn = 0;
        let burnRate = 0;
        
        // Use different window sizes based on available data
        const dataPoints = cashFlow.length;
        let windowSize = Math.min(6, dataPoints); // Default to 6 months or available data
        
        if (dataPoints >= 12) {
            // If we have a full year, use 12-month rolling average for better accuracy
            windowSize = 12;
        } else if (dataPoints >= 6) {
            // Use 6-month window for semester cycle
            windowSize = 6;
        } else if (dataPoints >= 3) {
            // Use 3-month window for quarterly view
            windowSize = 3;
        }
        
        if (windowSize > 0) {
            const recentMonths = cashFlow.slice(-windowSize);
            const totalNetFlow = recentMonths.reduce((sum, month) => sum + month.netFlow, 0);
            avgMonthlyBurn = -totalNetFlow / windowSize; // Negative net flow = burn
            
            // Weight recent months more heavily for trend detection
            if (windowSize >= 3) {
                const lastMonth = cashFlow[cashFlow.length - 1].netFlow;
                const secondLastMonth = cashFlow[cashFlow.length - 2]?.netFlow || lastMonth;
                const thirdLastMonth = cashFlow[cashFlow.length - 3]?.netFlow || secondLastMonth;
                
                // Weighted average: 50% last month, 30% second last, 20% third last
                const weightedBurn = -(lastMonth * 0.5 + secondLastMonth * 0.3 + thirdLastMonth * 0.2);
                
                // Blend simple and weighted averages
                burnRate = avgMonthlyBurn * 0.6 + weightedBurn * 0.4;
            } else {
                burnRate = avgMonthlyBurn;
            }
        } else {
            // Fallback for first month
            burnRate = monthlyExpenses - monthlyRevenue;
        }
        
        // Calculate runway with safety margin
        const runway = burnRate > 100 ? Math.max(0, Math.floor(currentCash / burnRate * 0.9)) : Infinity;
        
        const maxCapacity = parseInt(this.params.maxCapacity) || 1;
        const fillRate = (totalStudents / maxCapacity) * 100;
        const netMargin = totalRevenue > 0 ? ((totalRevenue - totalExpenses) / totalRevenue) * 100 : 0;
        
        // Calculate comprehensive break-even metrics for school context
        let breakEvenMonth = null;
        let operationalBreakEvenMonth = null;
        let studentBreakEvenNumber = 0;
        let sustainableBreakEvenMonth = null;
        
        // Calculate student break-even: minimum students needed to cover monthly costs
        const avgMonthlyExpenses = totalExpenses / this.months.length;
        const revenuePerStudent = (parseFloat(this.params.tuitionFee) * 2) / 12; // Monthly revenue per student (2 semesters per year / 12 months)
        studentBreakEvenNumber = Math.ceil(avgMonthlyExpenses / revenuePerStudent);
        
        // Track operational break-even: when monthly revenue >= monthly expenses
        for (let i = 0; i < revenue.length; i++) {
            if (revenue[i].total >= expenses[i].total) {
                // Check if it stays profitable for at least 3 consecutive months
                let isProfitableFor3Months = true;
                for (let j = i; j < Math.min(i + 3, revenue.length); j++) {
                    if (revenue[j].total < expenses[j].total) {
                        isProfitableFor3Months = false;
                        break;
                    }
                }
                if (isProfitableFor3Months) {
                    operationalBreakEvenMonth = this.months[i].date;
                    break;
                }
            }
        }
        
        // Track cash break-even: when cumulative cash becomes positive
        let goesBankrupt = false;
        let bankruptcyMonth = null;
        
        for (let i = 0; i < cashFlow.length; i++) {
            if (cashFlow[i].balance < 0) {
                goesBankrupt = true;
                bankruptcyMonth = this.months[i].date;
                break;
            }
        }
        
        if (!goesBankrupt) {
            for (let i = 0; i < cashFlow.length; i++) {
                if (cashFlow[i].balance > 0) {
                    // Check sustainability: must stay positive for 6+ months
                    let isSustainable = true;
                    for (let j = i + 1; j < Math.min(i + 6, cashFlow.length); j++) {
                        if (cashFlow[j].balance <= 0) {
                            isSustainable = false;
                            break;
                        }
                    }
                    if (isSustainable) {
                        breakEvenMonth = this.months[i].date;
                        break;
                    }
                }
            }
        }
        
        // Track sustainable break-even: operational profit covers all costs including growth
        for (let i = 6; i < revenue.length; i++) {
            // Calculate 6-month rolling average (semester cycle)
            let sixMonthRevenue = 0;
            let sixMonthExpenses = 0;
            for (let j = i - 5; j <= i; j++) {
                sixMonthRevenue += revenue[j].total;
                sixMonthExpenses += expenses[j].total;
            }
            
            // Check if rolling average is profitable and growing
            if (sixMonthRevenue > sixMonthExpenses * 1.1) { // 10% margin for sustainability
                sustainableBreakEvenMonth = this.months[i].date;
                break;
            }
        }
        
        return {
            totalStudents,
            monthlyRevenue,
            monthlyExpenses,
            currentCash,
            netIncome,
            cac,
            ltv,
            burnRate,
            runway,
            fillRate,
            netMargin,
            breakEvenMonth,
            operationalBreakEvenMonth,
            studentBreakEvenNumber,
            sustainableBreakEvenMonth,
            roi: parseFloat(this.params.initialCapital) > 0 ? (netIncome / parseFloat(this.params.initialCapital)) * 100 : 0,
            liquidityRatio: monthlyExpenses > 0 ? currentCash / monthlyExpenses : currentCash > 0 ? 999 : 0,
            debtRatio: 0
        };
    }

    generateAlerts(metrics, cashFlow) {
        const alerts = [];
        
        if (metrics.currentCash < 0) {
            alerts.push({
                type: 'danger',
                message: `Trésorerie négative: ${this.formatCurrency(metrics.currentCash)}`
            });
        } else if (metrics.currentCash < metrics.monthlyExpenses * 3) {
            alerts.push({
                type: 'warning',
                message: `Trésorerie faible: moins de 3 mois de charges`
            });
        }
        
        if (metrics.runway < 6 && metrics.runway !== Infinity) {
            alerts.push({
                type: 'danger',
                message: `Runway critique: ${metrics.runway} mois restants`
            });
        }
        
        if (metrics.cac > metrics.ltv) {
            alerts.push({
                type: 'warning',
                message: `CAC supérieur à LTV: acquisition non rentable`
            });
        }
        
        if (metrics.fillRate > 90) {
            alerts.push({
                type: 'success',
                message: `Capacité presque atteinte: ${metrics.fillRate.toFixed(0)}%`
            });
        }
        
        const negativeCashMonths = cashFlow.filter(cf => cf.balance < 0).length;
        if (negativeCashMonths > 0) {
            alerts.push({
                type: 'danger',
                message: `${negativeCashMonths} mois avec trésorerie négative`
            });
        }
        
        return alerts;
    }

    formatCurrency(value) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(value);
    }

    runSimulation() {
        const studentData = this.calculateStudentEvolution();
        const staffData = this.calculateStaffEvolution(studentData);
        const baseRevenue = this.calculateRevenue(studentData, staffData);
        const donationsAndGrants = this.calculateDonationsAndGrants(studentData);
        const financingCashFlows = this.calculateFinancingCashFlows();
        
        // Enhance revenue with donations and grants
        const revenue = baseRevenue.map((rev, index) => ({
            ...rev,
            donations: donationsAndGrants[index].totalPhilanthropy,
            total: rev.total + donationsAndGrants[index].totalPhilanthropy
        }));
        
        const depreciation = this.calculateDepreciationSchedule();
        const expenses = this.calculateExpenses(studentData, staffData, depreciation);
        
        // Enhance expenses with loan payments
        const enhancedExpenses = expenses.map((exp, index) => ({
            ...exp,
            loanInterest: financingCashFlows[index].interestPayment,
            totalWithFinancing: exp.total + financingCashFlows[index].interestPayment
        }));
        
        const cashFlow = this.calculateEnhancedCashFlow(revenue, enhancedExpenses, financingCashFlows);
        const workingCapital = this.calculateWorkingCapitalMetrics(revenue, enhancedExpenses);
        const threeWayCashFlow = this.calculateThreeWayCashFlow(revenue, enhancedExpenses, depreciation);
        const advancedKPIs = this.calculateAdvancedKPIs(studentData, revenue, enhancedExpenses, cashFlow);
        const metrics = this.calculateMetrics(studentData, revenue, enhancedExpenses, cashFlow);
        const workingCapitalInsights = this.generateWorkingCapitalInsights(workingCapital);
        const alerts = this.generateAlerts(metrics, cashFlow).concat(workingCapitalInsights);
        
        return {
            students: studentData,
            staff: staffData,
            revenue,
            expenses: enhancedExpenses,
            cashFlow,
            workingCapital,
            depreciation,
            threeWayCashFlow,
            advancedKPIs,
            metrics,
            alerts,
            months: this.months,
            financing: financingCashFlows,
            donations: donationsAndGrants,
            // Keep backward compatibility
            studentData,
            staffData
        };
    }

    /**
     * Enhanced LTV calculation with cohort-based analysis
     * @param {Object} params - LTV calculation parameters
     * @returns {number} Enhanced LTV value
     */
    calculateEnhancedLTV({ tuitionPerSemester, retentionRate, inflationRate, studentsMarch, studentsSeptember, annualGrowth }) {
        // Define cohort characteristics
        const cohorts = {
            march: {
                students: studentsMarch,
                retentionMultiplier: 0.95, // March students slightly less likely to stay (summer break effect)
                seasonalBonus: 1.0, // Base tuition
                paymentSchedule: [3, 9] // March and September payments
            },
            september: {
                students: studentsSeptember,
                retentionMultiplier: 1.05, // September students more committed (new year effect)
                seasonalBonus: 1.02, // Slightly higher willingness to pay (beginning of school year)
                paymentSchedule: [9, 3] // September then March payments
            }
        };

        let totalLTV = 0;
        const maxYears = 5; // Cap at 5 years for realistic modeling

        // Calculate LTV for each cohort
        Object.entries(cohorts).forEach(([cohortName, cohort]) => {
            if (cohort.students <= 0) return;

            let cohortLTV = 0;
            let survivingStudents = cohort.students;

            for (let year = 0; year < maxYears; year++) {
                // Enhanced retention model with cohort-specific factors
                const baseRetention = retentionRate * cohort.retentionMultiplier;
                
                // Retention curve: higher drop-off in first year, then stabilizes
                const retentionCurve = year === 0 ? 0.85 : (year === 1 ? 0.90 : 0.95);
                const adjustedRetention = baseRetention * retentionCurve;
                
                // Calculate year-specific retention probability
                const yearRetentionRate = Math.min(adjustedRetention, 0.98); // Cap at 98%
                survivingStudents *= yearRetentionRate;

                // Stop if student count becomes negligible
                if (survivingStudents < 0.1) break;

                // Variable pricing model with strategic increases
                let semesterTuition = tuitionPerSemester;
                
                // Apply inflation
                semesterTuition *= Math.pow(1 + inflationRate, year);
                
                // Apply strategic price increases (market positioning)
                const strategicIncrease = 1 + (annualGrowth * 0.3); // 30% of growth rate as price increase
                semesterTuition *= Math.pow(strategicIncrease, year);
                
                // Apply seasonal bonus
                semesterTuition *= cohort.seasonalBonus;

                // Calculate revenue for this year
                const annualRevenue = semesterTuition * 2 * survivingStudents; // 2 semesters
                
                // Apply discount rate for time value of money (NPV calculation)
                const discountRate = 0.08; // 8% discount rate
                const discountedRevenue = annualRevenue / Math.pow(1 + discountRate, year);
                cohortLTV += discountedRevenue;
            }

            totalLTV += cohortLTV;
        });

        // Add value from potential upselling/additional services
        const upsellValue = totalLTV * 0.15; // 15% additional revenue from courses, certifications, etc.
        
        return totalLTV + upsellValue;
    }

    /**
     * Enhanced Working Capital Management with aging analysis
     * @param {Array} revenue - Monthly revenue data
     * @param {Array} expenses - Monthly expense data
     * @returns {Array} Working capital analysis data
     */
    calculateWorkingCapitalMetrics(revenue, expenses) {
        const paymentDelayDays = parseInt(this.params.paymentDelay);
        const workingCapitalData = [];

        // Supplier payment terms (educational institutions typically pay on NET 30-60)
        const supplierPaymentDays = {
            salaries: 0,      // Immediate payment
            rent: 30,         // NET 30
            equipment: 45,    // NET 45
            software: 30,     // NET 30
            marketing: 30,    // NET 30
            utilities: 30,    // NET 30
            supplies: 30,     // NET 30
            insurance: 15     // NET 15
        };

        let accountsReceivableAging = { current: 0, days30: 0, days60: 0, days90: 0 };
        let accountsPayableAging = { current: 0, days30: 0, days60: 0, days90: 0 };

        this.months.forEach((month, index) => {
            const monthRevenue = revenue[index].total;
            const monthExpenses = expenses[index].total;

            // Calculate DSO (Days Sales Outstanding)
            const avgMonthlyRevenue = revenue.slice(Math.max(0, index - 2), index + 1)
                .reduce((sum, r) => sum + r.total, 0) / Math.min(3, index + 1);
            const dso = avgMonthlyRevenue > 0 ? (accountsReceivableAging.current + accountsReceivableAging.days30) / (avgMonthlyRevenue / 30) : 0;

            // Calculate DPO (Days Payable Outstanding)
            const avgMonthlyExpenses = expenses.slice(Math.max(0, index - 2), index + 1)
                .reduce((sum, e) => sum + e.total, 0) / Math.min(3, index + 1);
            const dpo = avgMonthlyExpenses > 0 ? (accountsPayableAging.current + accountsPayableAging.days30) / (avgMonthlyExpenses / 30) : 0;

            // Cash Conversion Cycle (CCC) = DSO - DPO
            const cashConversionCycle = dso - dpo;

            // Working Capital = Current Assets - Current Liabilities
            const workingCapital = (accountsReceivableAging.current + accountsReceivableAging.days30) 
                                 - (accountsPayableAging.current + accountsPayableAging.days30);

            // Working Capital Ratio
            const currentRatio = accountsPayableAging.current + accountsPayableAging.days30 > 0 
                ? (accountsReceivableAging.current + accountsReceivableAging.days30) / (accountsPayableAging.current + accountsPayableAging.days30)
                : 1;

            workingCapitalData.push({
                month: month.date,
                dso: Math.round(dso),
                dpo: Math.round(dpo),
                cashConversionCycle: Math.round(cashConversionCycle),
                workingCapital,
                currentRatio,
                accountsReceivableAging: { ...accountsReceivableAging },
                accountsPayableAging: { ...accountsPayableAging },
                // Key insights
                insights: {
                    dsoBenchmark: dso > 45 ? 'high' : dso > 30 ? 'medium' : 'good',
                    dpoBenchmark: dpo > 45 ? 'good' : dpo > 30 ? 'medium' : 'low',
                    cccBenchmark: cashConversionCycle > 60 ? 'poor' : cashConversionCycle > 30 ? 'medium' : 'good',
                    liquidityRisk: currentRatio < 1.2 ? 'high' : currentRatio < 1.5 ? 'medium' : 'low'
                }
            });

            // Age the receivables and payables
            this.ageWorkingCapitalBalances(accountsReceivableAging, accountsPayableAging, monthRevenue, monthExpenses, paymentDelayDays);
        });

        return workingCapitalData;
    }

    /**
     * Age accounts receivable and payable balances
     */
    ageWorkingCapitalBalances(receivableAging, payableAging, monthRevenue, monthExpenses, paymentDelayDays) {
        // Collect payments from aged receivables
        const collected90 = receivableAging.days90 * 0.95; // Collect 95% of 90+ days
        const collected60 = receivableAging.days60 * 0.85; // Collect 85% of 60-89 days
        const collected30 = receivableAging.days30 * 0.70; // Collect 70% of 30-59 days
        const collectedCurrent = receivableAging.current * 0.50; // Collect 50% of current
        
        // Age remaining receivables forward
        receivableAging.days90 = receivableAging.days90 * 0.05 + receivableAging.days60 * 0.15;
        receivableAging.days60 = receivableAging.days30 * 0.30;
        receivableAging.days30 = receivableAging.current * 0.50;

        // Add new receivables based on payment delay
        if (paymentDelayDays <= 30) {
            receivableAging.current = monthRevenue * 0.4; // 40% still outstanding after month
        } else if (paymentDelayDays <= 60) {
            receivableAging.current = monthRevenue * 0.6; // 60% still outstanding
        } else {
            receivableAging.current = monthRevenue * 0.8; // 80% still outstanding
        }

        // Pay aged payables
        const paid90 = payableAging.days90; // Pay all 90+ days immediately
        const paid60 = payableAging.days60 * 0.80; // Pay 80% of 60-89 days
        const paid30 = payableAging.days30 * 0.50; // Pay 50% of 30-59 days
        const paidCurrent = payableAging.current * 0.20; // Pay 20% of current
        
        // Age remaining payables forward
        payableAging.days90 = payableAging.days60 * 0.20;
        payableAging.days60 = payableAging.days30 * 0.50;
        payableAging.days30 = payableAging.current * 0.80;
        payableAging.current = monthExpenses; // Add new month's expenses
    }

    /**
     * Generate working capital insights and recommendations
     */
    generateWorkingCapitalInsights(workingCapitalData) {
        if (workingCapitalData.length === 0) return [];

        const latestData = workingCapitalData[workingCapitalData.length - 1];
        const insights = [];

        // DSO Analysis
        if (latestData.insights.dsoBenchmark === 'high') {
            insights.push({
                type: 'warning',
                category: 'working_capital',
                title: 'DSO Élevé',
                description: `Délai de recouvrement de ${latestData.dso} jours. Optimiser les processus de facturation.`,
                impact: 'cash_flow'
            });
        }

        // Cash Conversion Cycle
        if (latestData.insights.cccBenchmark === 'poor') {
            insights.push({
                type: 'danger',
                category: 'working_capital',
                title: 'Cycle de Conversion Long',
                description: `Cycle de ${latestData.cashConversionCycle} jours impacte la trésorerie. Réviser les termes de paiement.`,
                impact: 'liquidity'
            });
        }

        // Liquidity Risk
        if (latestData.insights.liquidityRisk === 'high') {
            insights.push({
                type: 'danger',
                category: 'working_capital',
                title: 'Risque de Liquidité',
                description: `Ratio de liquidité de ${latestData.currentRatio.toFixed(2)}. Surveiller la trésorerie.`,
                impact: 'solvency'
            });
        }

        return insights;
    }

    /**
     * Depreciation Calculator Module
     * Handles asset depreciation and replacement planning
     */
    calculateDepreciationSchedule() {
        const method = this.params.depreciationMethod || 'straight-line';
        const depreciationData = [];
        
        // Asset categories with their lifespans (with defaults for safety)
        const assetCategories = {
            itEquipment: {
                initialValue: parseFloat(this.params.itEquipment || 0) * 12, // Annual purchase
                lifespan: parseInt(this.params.itEquipmentLifespan || 3),
                monthlyPurchase: parseFloat(this.params.itEquipment || 0)
            },
            furniture: {
                initialValue: 25000, // Estimated initial furniture investment
                lifespan: parseInt(this.params.furnitureLifespan || 10),
                monthlyPurchase: 0 // Furniture not purchased monthly
            },
            software: {
                initialValue: parseFloat(this.params.softwareLicenses || 0) * 12, // Annual licenses
                lifespan: parseInt(this.params.softwareLifespan || 1),
                monthlyPurchase: parseFloat(this.params.softwareLicenses || 0)
            }
        };

        // Track assets by purchase date
        const assetRegister = {};

        this.months.forEach((month, index) => {
            const inflationFactor = Math.pow(1 + parseFloat(this.params.inflation) / 100, index / 12);
            let totalDepreciation = 0;
            let assetReplacementCosts = 0;
            const currentAssets = {};

            // Add new assets (monthly purchases)
            Object.entries(assetCategories).forEach(([category, asset]) => {
                if (asset.monthlyPurchase > 0) {
                    const purchaseValue = asset.monthlyPurchase * inflationFactor;
                    const assetKey = `${category}_${index}`;
                    
                    if (!assetRegister[assetKey]) {
                        assetRegister[assetKey] = {
                            category,
                            purchaseDate: index,
                            originalValue: purchaseValue,
                            lifespan: asset.lifespan,
                            accumulatedDepreciation: 0
                        };
                    }
                }
            });

            // Add initial assets in first month
            if (index === 0) {
                Object.entries(assetCategories).forEach(([category, asset]) => {
                    if (asset.initialValue > 0) {
                        const assetKey = `${category}_initial`;
                        assetRegister[assetKey] = {
                            category,
                            purchaseDate: 0,
                            originalValue: asset.initialValue,
                            lifespan: asset.lifespan,
                            accumulatedDepreciation: 0
                        };
                    }
                });
            }

            // Calculate depreciation for all assets
            Object.entries(assetRegister).forEach(([assetKey, asset]) => {
                const ageInMonths = index - asset.purchaseDate;
                const lifespanMonths = asset.lifespan * 12;
                
                if (ageInMonths >= 0 && ageInMonths < lifespanMonths) {
                    let monthlyDepreciation = 0;
                    
                    if (method === 'straight-line') {
                        monthlyDepreciation = asset.originalValue / lifespanMonths;
                    } else if (method === 'declining-balance') {
                        const rate = 2 / asset.lifespan; // Double declining balance
                        const bookValue = asset.originalValue - asset.accumulatedDepreciation;
                        monthlyDepreciation = (bookValue * rate) / 12;
                    }

                    asset.accumulatedDepreciation += monthlyDepreciation;
                    totalDepreciation += monthlyDepreciation;

                    // Track current book value
                    const bookValue = asset.originalValue - asset.accumulatedDepreciation;
                    if (!currentAssets[asset.category]) {
                        currentAssets[asset.category] = { bookValue: 0, count: 0 };
                    }
                    currentAssets[asset.category].bookValue += bookValue;
                    currentAssets[asset.category].count++;
                }

                // Asset replacement planning
                if (this.params.enableAssetReplacement && ageInMonths === lifespanMonths) {
                    const replacementCost = asset.originalValue * (1 + parseFloat(this.params.assetReplacementBuffer)) * inflationFactor;
                    assetReplacementCosts += replacementCost;
                }
            });

            depreciationData.push({
                month: month.date,
                totalDepreciation,
                assetReplacementCosts,
                currentAssets,
                // Depreciation by category
                itEquipmentDepreciation: this.getDepreciationByCategory(assetRegister, index, 'itEquipment'),
                furnitureDepreciation: this.getDepreciationByCategory(assetRegister, index, 'furniture'),
                softwareDepreciation: this.getDepreciationByCategory(assetRegister, index, 'software'),
                // Asset values
                totalAssetValue: Object.values(currentAssets).reduce((sum, asset) => sum + asset.bookValue, 0)
            });
        });

        return depreciationData;
    }

    /**
     * Helper method to get depreciation by asset category
     */
    getDepreciationByCategory(assetRegister, monthIndex, category) {
        let categoryDepreciation = 0;
        const method = this.params.depreciationMethod;

        Object.entries(assetRegister).forEach(([assetKey, asset]) => {
            if (asset.category === category) {
                const ageInMonths = monthIndex - asset.purchaseDate;
                const lifespanMonths = asset.lifespan * 12;
                
                if (ageInMonths >= 0 && ageInMonths < lifespanMonths) {
                    if (method === 'straight-line') {
                        categoryDepreciation += asset.originalValue / lifespanMonths;
                    } else if (method === 'declining-balance') {
                        const rate = 2 / asset.lifespan;
                        const bookValue = asset.originalValue - asset.accumulatedDepreciation;
                        categoryDepreciation += (bookValue * rate) / 12;
                    }
                }
            }
        });

        return categoryDepreciation;
    }

    /**
     * Enhanced Three-Way Cash Flow Model
     * Separates operating, investing, and financing cash flows
     */
    calculateThreeWayCashFlow(revenue, expenses, depreciation) {
        return this.months.map((month, index) => {
            const monthRevenue = revenue[index];
            const monthExpenses = expenses[index];
            const monthDepreciation = depreciation[index];

            // Operating Cash Flow
            const operatingRevenue = monthRevenue.total;
            // Depreciation is already included in monthExpenses.total, so we need to subtract it for cash expenses
            const operatingExpenses = monthExpenses.total; // Total expenses including depreciation
            const cashOperatingExpenses = operatingExpenses - (monthExpenses.depreciation || 0);
            const netIncome = operatingRevenue - operatingExpenses; // Include depreciation for net income
            const operatingCashFlow = operatingRevenue - cashOperatingExpenses; // Cash flow excludes non-cash depreciation

            // Investing Cash Flow
            const assetPurchases = monthExpenses.itEquipment + monthExpenses.softwareLicenses;
            const assetReplacements = monthDepreciation.assetReplacementCosts;
            const investingCashFlow = -(assetPurchases + assetReplacements);

            // Financing Cash Flow (simplified - could include loans, equity, etc.)
            const financingCashFlow = 0; // No financing activities modeled

            // Net Cash Flow
            const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow;

            return {
                month: month.date,
                // Operating Activities
                operatingRevenue,
                operatingExpenses,
                netIncome,
                operatingCashFlow,
                
                // Investing Activities
                assetPurchases,
                assetReplacements,
                investingCashFlow,
                
                // Financing Activities
                financingCashFlow,
                
                // Net Cash Flow
                netCashFlow,
                
                // Additional Metrics
                ebitda: operatingRevenue - cashOperatingExpenses, // Earnings before interest, taxes, depreciation, amortization
                depreciation: monthDepreciation.totalDepreciation,
                totalAssetValue: monthDepreciation.totalAssetValue
            };
        });
    }

    /**
     * Advanced KPIs Calculator
     * Student acquisition, operational efficiency, and business metrics
     */
    calculateAdvancedKPIs(studentData, revenue, expenses, cashFlow) {
        const advancedKPIs = [];

        this.months.forEach((month, index) => {
            const currentMonth = studentData[index];
            const currentRevenue = revenue[index];
            const currentExpenses = expenses[index];
            const currentCashFlow = cashFlow[index];

            // Student Acquisition Metrics
            const newStudents = index === 0 ? currentMonth.totalStudents : 
                              currentMonth.totalStudents - (studentData[index - 1]?.totalStudents || 0);
            
            const marketingSpend = currentExpenses.marketing;
            const customerAcquisitionCost = newStudents > 0 ? marketingSpend / newStudents : 0;

            // Operational Efficiency Metrics
            const totalStaff = currentExpenses.staffCount || 1;
            const studentsPerStaff = currentMonth.totalStudents / totalStaff;
            const revenuePerStudent = currentMonth.totalStudents > 0 ? currentRevenue.total / currentMonth.totalStudents : 0;
            const revenuePerStaff = currentRevenue.total / totalStaff;

            // Financial Performance Metrics
            const grossMargin = currentRevenue.total > 0 ? ((currentRevenue.total - currentExpenses.total) / currentRevenue.total) * 100 : 0;
            const operatingMargin = currentRevenue.total > 0 ? ((currentRevenue.total - currentExpenses.total + (currentExpenses.socialCharges || 0)) / currentRevenue.total) * 100 : 0;

            // Business Health Metrics
            const burnRate = currentCashFlow.balance < 0 ? Math.abs(currentRevenue.total - currentExpenses.total) : 0;
            const runwayMonths = burnRate > 0 && currentCashFlow.balance > 0 ? currentCashFlow.balance / burnRate : 999;

            // Growth Metrics (compared to same month previous year if available)
            const yearAgoIndex = index - 12;
            let studentGrowthRate = 0;
            let revenueGrowthRate = 0;

            if (yearAgoIndex >= 0) {
                const yearAgoStudents = studentData[yearAgoIndex].totalStudents;
                const yearAgoRevenue = revenue[yearAgoIndex].total;
                
                studentGrowthRate = yearAgoStudents > 0 ? ((currentMonth.totalStudents - yearAgoStudents) / yearAgoStudents) * 100 : 0;
                revenueGrowthRate = yearAgoRevenue > 0 ? ((currentRevenue.total - yearAgoRevenue) / yearAgoRevenue) * 100 : 0;
            }

            // Apprenticeship Metrics (years 3-5 students)
            const apprenticeStudents = currentMonth.studentsYear3_5 || 0;
            const apprenticeTuitionPerStudent = apprenticeStudents > 0 ? 
                parseFloat(this.params.apprenticeTuitionFee || 5000) : 0;

            advancedKPIs.push({
                month: month.date,
                
                // Student Acquisition
                newStudents,
                customerAcquisitionCost,
                marketingROI: marketingSpend > 0 ? (currentRevenue.total - marketingSpend) / marketingSpend : 0,
                
                // Operational Efficiency
                studentsPerStaff,
                revenuePerStudent,
                revenuePerStaff,
                teacherUtilization: totalStaff > 0 ? (currentMonth.totalStudents / (totalStaff * 30)) * 100 : 0, // Assuming 30 students per teacher max
                
                // Financial Performance
                grossMargin,
                operatingMargin,
                burnRate,
                runwayMonths: Math.min(runwayMonths, 999),
                
                // Growth Metrics
                studentGrowthRate,
                revenueGrowthRate,
                
                // Apprenticeship Metrics
                apprenticeStudents,
                apprenticeTuitionPerStudent,
                apprenticeshipRatio: currentMonth.totalStudents > 0 ? (apprenticeStudents / currentMonth.totalStudents) * 100 : 0,
                
                // Business Health Indicators
                liquidityRatio: currentExpenses.total > 0 ? currentCashFlow.balance / currentExpenses.total : 1,
                debtToEquity: 0, // Simplified - no debt modeling
                returnOnAssets: currentCashFlow.balance > 0 ? (currentRevenue.total - currentExpenses.total) / currentCashFlow.balance : 0
            });
        });

        return advancedKPIs;
    }
}