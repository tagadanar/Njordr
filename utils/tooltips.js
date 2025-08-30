class TooltipManager {
    constructor() {
        this.tooltipData = {};
        this.currentTooltip = null;
        this.init();
    }

    init() {
        this.createTooltipElement();
        this.loadTooltipData();
    }

    createTooltipElement() {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip-popup';
        tooltip.id = 'global-tooltip';
        tooltip.style.display = 'none';
        document.body.appendChild(tooltip);
        this.tooltipElement = tooltip;
    }

    loadTooltipData() {
        // Base de données des explications
        this.tooltipData = {
            // PARAMÈTRES REVENUS
            'tuitionFee': {
                title: 'Frais de scolarité Année 1-2 (€/semestre)',
                formula: 'CA Semestriel = Étudiants Année 1-2 × Frais scolarité Année 1-2',
                explanation: 'Frais facturés aux étudiants en première et deuxième année d\'études. Encaissement en Mars et Septembre.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Le paramètre "Délai paiement" affecte l\'encaissement réel de ces frais. Avec 0 jour: 100% encaissé immédiatement. Avec 15 jours: 80% encaissé le mois même, 20% le mois suivant. Avec 30 jours: 60% immédiat, 30% à M+1, 10% à M+2. Avec 60 jours: 40% immédiat, 40% à M+1, 20% à M+2. Ce décalage crée un besoin en fonds de roulement (BFR) et peut impacter significativement la trésorerie, surtout au démarrage.',
                impact: 'Augmenter de 500€ = +1000€/an par étudiant en année 1-2. Prix généralement plus bas car école.',
                example: '30 étudiants année 1-2 × 4000€ = 120k€ par semestre'
            },
            'apprenticeTuitionFee': {
                title: 'Frais de scolarité Année 3-5 (€/semestre)',
                formula: 'CA Semestriel = Étudiants Année 3-5 × Frais scolarité Année 3-5',
                explanation: 'Frais facturés aux étudiants en apprentissage (années 3 à 5). Généralement plus élevés car valeur ajoutée entreprise.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Comme pour les frais année 1-2, le paramètre "Délai paiement" décale l\'encaissement. Les entreprises payant pour leurs apprentis ont souvent des délais plus longs (30-60 jours). Avec 30 jours de délai sur 185k€ de frais apprentis, seulement 111k€ (60%) sont encaissés immédiatement, créant un besoin de trésorerie de 74k€ à financer temporairement.',
                impact: 'Augmenter de 500€ = +1000€/an par apprenti. Prix plus élevé justifié par expérience professionnelle.',
                example: '37 apprentis année 3-5 × 5000€ = 185k€ par semestre'
            },
            'studentsMarch': {
                title: 'Étudiants recrutés (Mars)',
                formula: 'Effectifs Mars = Étudiants retenus + Nouveaux Mars',
                explanation: 'Nouveaux recrutements semestriels de printemps. S\'ajoutent aux étudiants retenus.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Les frais de scolarité collectés en Mars subissent le délai de paiement paramétré. Plus le recrutement de Mars est important, plus l\'impact trésorerie du délai sera significatif. Par exemple, 55 étudiants × 4000€ = 220k€ facturés en Mars. Avec 30 jours de délai, seulement 132k€ (60%) sont encaissés en Mars, le reste étant étalé sur avril (66k€) et mai (22k€).',
                impact: 'Chaque nouveau = +8000€/an revenus + densification ratio étudiant/prof.',
                example: '10 nouveaux + 45 retenus = 55 étudiants payent en Mars'
            },
            'studentsSeptember': {
                title: 'Étudiants recrutés (Septembre)', 
                formula: 'Effectifs Septembre = Étudiants retenus + Nouveaux Septembre',
                explanation: 'Nouveaux recrutements rentrée principale. Généralement plus élevé que Mars.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Les frais collectés en Septembre représentent le pic de revenus annuel et sont fortement impactés par le délai de paiement. Avec 67 étudiants × 4000€ = 268k€ facturés en Septembre et un délai de 30 jours, seulement 161k€ sont encaissés immédiatement. Ce décalage peut créer des tensions de trésorerie importantes en octobre-novembre si non anticipé dans le plan de financement.',
                impact: 'Pic principal de croissance. Détermine la dynamique annuelle.',
                example: '15 nouveaux + 52 retenus = 67 étudiants payent en Septembre'
            },
            'roomRental': {
                title: 'Revenus annexes (€/mois)',
                formula: 'Revenus annexes = Montant mensuel × 12 × taux inflation',
                explanation: 'Formations courtes, VAE, location salles, événements. Revenus complémentaires réguliers.',
                impact: 'Diversification revenus. Indépendant des effectifs étudiants classiques.',
                example: '1000€/mois × 12 mois = 12k€/an revenus annexes'
            },
            'apprenticeshipTax': {
                title: 'Taxe d\'apprentissage (€/an)',
                formula: 'Subvention annuelle = Versement direct entreprises partenaires',
                explanation: 'Aide française versée par les entreprises pour financer la formation professionnelle.',
                impact: 'Revenus publics stables. Diversifie les sources de financement.',
                example: '15000€/an taxe apprentissage = 1250€/mois revenus publics'
            },
            'cpfFundingRate': {
                title: 'Financement CPF (% formation continue)',
                formula: 'CPF = Revenus formation continue × Taux financement CPF',
                explanation: 'Part des formations continues financées via Compte Personnel Formation.',
                impact: 'Accélère conversions. Réduit barrières financières apprenants.',
                example: '30% CPF sur 50k€ formation continue = 15k€ via CPF'
            },
            'governmentSubsidyRate': {
                title: 'Subventions publiques (% du CA)',
                formula: 'Subventions = CA total × Taux subvention',
                explanation: 'Aides publiques diverses: région, département, Europe, innovation.',
                impact: 'Stabilise financement. Réduit dépendance frais scolarité.',
                example: '5% subventions sur 540k€ CA = 27k€ aides publiques'
            },

            // PARAMÈTRES CHARGES
            'permanentTeachers': {
                title: 'Professeurs permanents (initial)',
                formula: 'Coût initial = Nombre × Salaire × (1 + Charges sociales)',
                explanation: 'Nombre initial d\'enseignants en CDI au démarrage. Evolue avec croissance.',
                impact: 'Base de calcul personnel. Augmente avec paramètre croissance.',
                example: '3 profs + 1/semestre = 13 profs sur 5 ans'
            },
            'teacherSalary': {
                title: 'Salaire moyen prof (€/mois)',
                formula: 'Charges salariales = Salaire brut × (1 + 42%)',
                explanation: 'Salaire mensuel brut. Charges sociales ajoutées automatiquement.',
                impact: '+500€ salaire = +710€ coût réel avec charges',
                example: '3000€ brut = 4260€ coût employeur'
            },
            'adminStaff': {
                title: 'Personnel administratif (initial)',
                formula: 'Coût initial = Nombre × Salaire × (1 + Charges sociales)',
                explanation: 'Staff support initial (secrétariat, comptabilité, direction). Evolue avec croissance.',
                impact: 'Base de calcul admin. Augmente avec paramètre croissance annuelle.',
                example: '2 admins + 1/an = 7 admins sur 5 ans'
            },
            'adminSalary': {
                title: 'Salaire moyen admin (€/mois)',
                formula: 'Charges admin = Salaire brut × (1 + 42%)',
                explanation: 'Salaire mensuel brut administratifs. Charges sociales automatiques.',
                impact: '+300€ salaire = +426€ coût réel avec charges',
                example: '2200€ brut = 3124€ coût employeur'
            },
            'externalTeacherRate': {
                title: 'Profs externes (€/heure)',
                formula: 'Coût mensuel = Taux horaire × Volume heures × (1 + charges sociales)',
                explanation: 'Intervenants experts externes, spécialistes métier. Complément à l\'encadrement permanent.',
                impact: 'Flexibilité pédagogique vs coût. Équilibre 70% perm/30% externe recommandé.',
                example: '60€/h × 60h/mois × 1.42 = 5,112€/mois coût externe'
            },
            'externalHours': {
                title: 'Heures externes/mois',
                formula: 'Coût externes = Heures × Taux horaire × (1 + Charges)',
                explanation: 'Volume mensuel cours assurés par intervenants externes.',
                impact: '+20h = +1704€/mois (20h × 60€ × 1.42)',
                example: '60h × 60€ × 1.42 = 5,112€/mois'
            },
            'rent': {
                title: 'Loyer mensuel (€)',
                formula: 'Coût annuel = Loyer × (12 - Mois gratuits)',
                explanation: 'Loyer locaux d\'enseignement. Peut bénéficier de mois de grâce.',
                impact: '+1000€ loyer = +12k€/an (si pas de mois gratuits)',
                example: '4000€ × (12-6 mois gratuits) = 24k€/an'
            },
            'rentFreeMonths': {
                title: 'Mois sans loyer (début)',
                formula: 'Économie = Loyer mensuel × Nombre mois gratuits',
                explanation: 'Période de grâce négociée avec le propriétaire au démarrage.',
                impact: '+3 mois = -12k€ économisés (4000€ × 3)',
                example: '6 mois gratuits × 4000€ = 24k€ économisés'
            },
            'itEquipment': {
                title: 'Équipement IT (€/mois)',
                formula: 'Coût IT = Matériel + Maintenance + Renouvellement mensuel',
                explanation: 'Ordinateurs, serveurs, réseau, maintenance technique.',
                impact: 'Coût essentiel pour école IT. Amortissement mensuel.',
                example: '2000€/mois = 24k€/an équipements IT'
            },
            'softwareLicenses': {
                title: 'Licences logicielles (€/mois)',
                formula: 'Coût licences = Abonnements outils pédagogiques × Nb utilisateurs',
                explanation: 'IDE, cloud, plateformes e-learning, outils métier.',
                impact: 'Coût par étudiant. Augmente avec les effectifs.',
                example: '800€/mois = 9,6k€/an licences logicielles'
            },
            'marketing': {
                title: 'Marketing (€/mois)',
                formula: 'Budget mensuel = Digital + Événements + Partenariats + Contenu + Sales',
                explanation: 'Investissement acquisition et retention. Moteur croissance durable.',
                impact: 'Benchmark: 8-15% du CA. ROI minimal 3:1. Tracking attribution essentiel.',
                example: '2k€/mois = 5% du CA moyen = ratio conservateur = potentiel'
            },
            'insurance': {
                title: 'Assurances (€/mois)',
                formula: 'Coût fixe = RC professionnelle + Multirisques locaux',
                explanation: 'Responsabilité civile, dommages, protection juridique établissement.',
                impact: 'Coût fixe obligatoire. Non négociable.',
                example: '700€/mois = 8,4k€/an assurances'
            },
            'supplies': {
                title: 'Fournitures (€/mois)',
                formula: 'Coût variable = Matériel pédagogique + Fournitures bureau',
                explanation: 'Matériel cours, impression, fournitures administratives.',
                impact: 'Coût variable selon effectifs et activité.',
                example: '500€/mois = 6k€/an fournitures'
            },
            'utilities': {
                title: 'Énergie/Utilities (€/mois)',
                formula: 'Coût utilities = Électricité + Internet + Téléphone + Eau',
                explanation: 'Services publics et télécommunications essentiels.',
                impact: 'Coût fixe incompressible. Augmente avec surface locaux.',
                example: '700€/mois = 8,4k€/an utilities'
            },
            'qualiopiInitialCost': {
                title: 'Certification Qualiopi initiale (€)',
                formula: 'Coût unique = Audit initial + Accompagnement + Frais dossier',
                explanation: 'Certification obligatoire pour accès financements publics formation.',
                impact: 'Investissement indispensable. Conditionne accès OPCO/CPF.',
                example: '15k€ certification = accès à 300k€/an financements'
            },
            'qualiopiAnnualCost': {
                title: 'Maintenance Qualiopi (€/an)',
                formula: 'Coût récurrent = Audit surveillance + Mise à jour processus',
                explanation: 'Maintien certification: audits annuels, amélioration continue.',
                impact: 'Coût obligatoire pour garder certification active.',
                example: '5k€/an maintenance = 417€/mois coût récurrent'
            },
            'auditCosts': {
                title: 'Audits & Contrôles (€/an)',
                formula: 'Coût audits = Audit financier + Contrôles pédagogiques + Compliance',
                explanation: 'Vérifications externes obligatoires: comptable, académique, réglementaire.',
                impact: 'Garantit conformité. Évite sanctions et perte agréments.',
                example: '8k€/an audits = 667€/mois coût conformité'
            },
            'qualityAssuranceCosts': {
                title: 'Assurance Qualité (€/an)',
                formula: 'Coût qualité = Process + Documentation + Formation interne',
                explanation: 'Démarche qualité continue: procédures, satisfaction, amélioration.',
                impact: 'Améliore rétention. Renforce réputation. Exigence Qualiopi.',
                example: '6k€/an qualité = 500€/mois investissement excellence'
            },
            'legalComplianceCosts': {
                title: 'Conformité Juridique (€/an)',
                formula: 'Coût juridique = Avocat + Veille réglementaire + Mises à jour',
                explanation: 'Conseil juridique, RGPD, contrats, réglementation formation.',
                impact: 'Prévient litiges. Sécurise opérations. Protège responsabilité.',
                example: '4k€/an juridique = 333€/mois sécurité légale'
            },

            // PARAMÈTRES HYPOTHÈSES
            'initialCapital': {
                title: 'Capital initial (€)',
                formula: 'Trésorerie départ = Capital propre + Prêts + Investisseurs',
                explanation: 'Fonds propres disponibles au lancement. Base de calcul runway.',
                impact: 'Détermine autonomie financière. Runway = Capital / Burn rate.',
                example: '100k€ capital = 5 mois runway si 20k€/mois burn'
            },
            'retentionRate': {
                title: 'Taux rétention étudiants (%)',
                formula: 'Rétention mensuelle = (Taux annuel)^(1/12). Abandons = Effectifs × (1-rétention mensuelle)',
                explanation: 'Pourcentage annuel d\'étudiants terminant leur formation. Appliqué mensuellement.',
                impact: '90% = 1.1% abandons/mois. Critical pour prédictibilité revenus.',
                example: '90% annuel → 99% mensuel → 1 abandon/mois sur 67 étudiants'
            },
            'annualGrowth': {
                title: 'Croissance annuelle (%)',
                formula: 'Nouveaux étudiants an N+1 = Année N × (1 + Croissance%)',
                explanation: 'Taux de croissance YoY du recrutement. Appliqué aux nouveaux.',
                impact: '10% croissance = +2-3 étudiants/an supplémentaires.',
                example: '25 étudiants an 1 → 27 étudiants an 2 (+10%)'
            },
            'inflation': {
                title: 'Inflation (%)',
                formula: 'Valeur réelle = Valeur nominale × (1 + taux inflation)^(mois/12)',
                explanation: 'Ajustement mensuel progressif de TOUS les flux financiers. Protection pouvoir achat.',
                impact: 'Essentiel plan 5 ans. Impact cumulé: 2.5%/an = +13% sur 5 ans.',
                example: '4000€ an 1 → 4525€ an 5 (cumul 2.5%/an sur 5 ans)'
            },
            'paymentDelay': {
                title: 'Délai paiement (jours)',
                formula: 'Cash encaissé = (1-ratio délai) × CA immédiat + ratio délai × CA mois précédent',
                explanation: 'BFR Working Capital. Modelise décalage encaissement vs facturation.\n\n⏰ IMPACT SUR LES REVENUS : Le délai de paiement s\'applique principalement aux frais de scolarité collectés en Mars et Septembre. Avec 0 jour: encaissement immédiat à 100%. Avec 15 jours: 80% immédiat, 20% différé à M+1. Avec 30 jours: 60% immédiat, 30% à M+1, 10% à M+2. Avec 60 jours: 40% immédiat, 40% à M+1, 20% à M+2. Sur 270k€ de frais en Septembre, un délai de 30j crée un BFR de 108k€ à financer temporairement.',
                impact: 'Impact majeur cash flow. 30j délai sur 270k€ = 22.5k€ BFR.',
                example: '15j délai = 50% immédiat + 50% décalé = BFR optimisé'
            },
            'teacherRecruitmentInterval': {
                title: 'Recrutement prof tous les X mois (0=jamais)',
                formula: 'Si mois % intervalle = 0 alors +1 professeur permanent',
                explanation: 'Automatisation du recrutement selon croissance planifiée. 0 = recrutement manuel uniquement.',
                impact: 'Optimise ratio étudiant/prof. 12 mois = +5 profs sur 5 ans (+coût 255k€).',
                example: 'Intervalle 12: mois 12,24,36,48,60 → +1 prof à chaque fois'
            },
            'adminRecruitmentInterval': {
                title: 'Recrutement admin tous les X mois (0=jamais)',
                formula: 'Si mois % intervalle = 0 alors +1 administratif permanent',
                explanation: 'Planification automatique du support administratif selon croissance. 0 = gestion manuelle.',
                impact: 'Anticipe besoins admin. 24 mois = +2-3 admins sur 5 ans (+coût 158k€).',
                example: 'Intervalle 24: mois 24,48 → +1 admin toutes les 2 années'
            },
            'maxCapacity': {
                title: 'Capacité max étudiants',
                formula: 'Contrainte: Effectifs ≤ min(Capacité salles, Équipements, Encadrement optimal)',
                explanation: 'Seuil physique et pédagogique. Détermine investissements futurs et scalabilité.',
                impact: 'Plafond stratégique. 85%+ = signal expansion. Calcul ROI nouveaux locaux.',
                example: '200 max = 1.6M€ CA potentiel. 80% utilisation = signal expansion'
            },

            // PARAMÈTRES FISCALITÉ
            'socialCharges': {
                title: 'Charges sociales (%)',
                formula: 'Coût employeur = Salaire brut × (1 + taux charges sociales)',
                explanation: 'Charges patronales obligatoires: Sécu, chômage, retraite, formation, accident travail.',
                impact: 'Standard 42-45% en France. Non négociable. Base calcul coût réel personnel.',
                example: '3000€ brut → 3000 × 1.42 = 4260€ coût total employeur'
            },
            'reducedCorpTax': {
                title: 'IS taux réduit (%)', 
                formula: 'IS réduit = Bénéfices × 15% (si < seuil PME)',
                explanation: 'Impôt sur les sociétés taux réduit PME sur premiers bénéfices.',
                impact: '15% au lieu de 25% = économie 10% sur bénéfices < seuil.',
                example: '50k€ bénéfices × 15% = 7,5k€ IS (vs 12,5k€)'
            },
            'normalCorpTax': {
                title: 'IS taux normal (%)',
                formula: 'IS normal = Bénéfices × 25% (au-delà seuil PME)',
                explanation: 'Impôt sur les sociétés taux normal au-delà seuil PME.',
                impact: '25% sur bénéfices > seuil. Standard entreprises.',
                example: '100k€ bénéfices × 25% = 25k€ IS'
            },
            'cfe': {
                title: 'CFE annuelle (€)',
                formula: 'CFE = Cotisation foncière entreprises (coût fixe)',
                explanation: 'Taxe locale obligatoire basée sur locaux professionnels.',
                impact: 'Coût fixe annuel non déductible. Varie selon commune.',
                example: '2500€/an CFE = 208€/mois coût fixe'
            },

            // MÉTRIQUES DASHBOARD
            'currentCash': {
                title: 'Trésorerie Actuelle (€)',
                formula: 'Cash position = Capital initial + Flux entrants cumulés - Flux sortants cumulés',
                explanation: 'Liquidités instantanées. Métrique survie #1. Inclut décalages paiements.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : La trésorerie actuelle reflète directement l\'impact des délais de paiement sur les encaissements. Un délai de 30 jours peut réduire la trésorerie de 100-150k€ à certains moments critiques (post-Mars et post-Septembre). Le paramètre "Délai paiement" modélise ces décalages : 0j=encaissement immédiat, 30j=40% différé, 60j=60% différé. Un délai plus long nécessite plus de capital initial pour couvrir le BFR.',
                impact: '<0 = illiquidité. <3 mois charges = danger. >12 mois = sécurité.',
                example: '110k€ initial + 540k€ in - 480k€ out = 170k€ position'
            },
            'totalStudents': {
                title: 'Nombre d\'Étudiants',
                formula: 'Total = Nouveaux recrutés + Anciens × Taux rétention appliquée mensuellement',
                explanation: 'Effectifs actuels avec rétention appliquée chaque mois pour modéliser les abandons.',
                impact: 'Base de calcul revenus. Objectif remplissage capacité max.',
                example: '67 étudiants actuels sur 200 max = 33% taux remplissage'
            },
            'monthlyRevenue': {
                title: 'Revenus du Mois en Cours (€)',
                formula: 'CA = Frais scolarité (si Mars/Sept) + Revenus annexes',
                explanation: 'Revenus bruts du mois actuel. Très saisonnier: gros pics Mars/Septembre.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Les revenus affichés représentent les montants FACTURÉS, mais l\'ENCAISSEMENT réel dépend du délai de paiement. En Mars/Septembre avec 30 jours de délai, seuls 60% des revenus sont encaissés le mois même. Les 40% restants arrivent sur les 2 mois suivants (30% en M+1, 10% en M+2). Cela crée un décalage important entre chiffre d\'affaires comptable et cash disponible.',
                impact: 'Attention saisonnalité forte! Sept=270k€, autres mois=1-2k€.',
                example: 'Sept: 67×4000€ + 1000€ = 269k€. Fév: 0€ + 1000€ = 1k€'
            },
            'annualRevenue': {
                title: 'Revenus Annuels Projetés (€)',
                formula: 'Projection = (Étudiants × Frais × 2 semestres) + (Revenus annexes × 12) + Taxe apprentissage',
                explanation: 'Estimation annualisée basée sur les effectifs actuels et paramètres.\n\n⏰ IMPACT DU DÉLAI DE PAIEMENT : Cette projection représente le chiffre d\'affaires FACTURÉ, pas forcément ENCAISSÉ dans l\'année. Avec des délais de paiement, une partie des revenus de décembre sera encaissée l\'année suivante. Le délai de paiement n\'affecte pas le montant total annuel mais décale les flux de trésorerie, créant un besoin permanent de fonds de roulement égal à environ 1-2 mois de CA selon le délai paramétré.',
                impact: 'Métrique clé pour business plan et comparaisons secteur.',
                example: '67 étudiants × 4k€ × 2 + 1k€ × 12 + 15k€ = 563k€/an'
            },
            'monthlyExpenses': {
                title: 'Charges Mensuelles (€)',
                formula: 'Charges = Salaires + Charges sociales + Coûts fixes + Variables + inflation',
                explanation: 'COÛTS RÉELS mensuels (≠ revenus). Relativement stables vs saisonnalité CA.',
                impact: 'Si > CA récurrent = burn. Comparer aux revenus moyens, pas aux pics.',
                example: 'Fin période: ~37k€ charges vs 2.25k€ CA récurrent = burn 35k€/mois'
            },
            'breakEvenPoint': {
                title: 'Points Morts École',
                formula: '4 métriques complémentaires pour analyse complète',
                explanation: 'Trésorerie: Quand le solde devient positif. Opérationnel: Recettes≥Dépenses mensuelles. Nb Étudiants: Seuil de rentabilité. Durable: Rentabilité sur 6 mois.',
                impact: 'Vision complète: viabilité court terme (opérationnel), équilibre financier (trésorerie), dimensionnement (étudiants), pérennité (durable).',
                example: 'École viable si: 150 étudiants minimum, rentable opérationnellement en M+18, trésorerie positive M+24, durable M+30'
            },
            'netMargin': {
                title: 'Marge Nette (%)',
                formula: 'Marge nette = (CA total - Charges totales) / CA total × 100',
                explanation: 'Profitabilité globale après toutes charges. Métrique clé performance financière.',
                impact: 'Écoles: 15-25% excellent, 8-15% bon, <5% préoccupant.',
                example: '(540k€ CA - 450k€ charges) / 540k€ = 16.7% (très bon)'
            },
            'fillRate': {
                title: 'Taux de Remplissage (%)',
                formula: 'Taux utilisation = Effectifs réels / Capacité théorique maximale × 100',
                explanation: 'Efficacité utilisation actifs. Benchmark performance commerciale vs concurrence.',
                impact: '<50% = sous-performance. 70-85% = optimal. >90% = goulot croissance.',
                example: '67/200 = 33.5% = sous-utilisation majeure = potentiel commercial'
            },
            'cac': {
                title: 'Coût d\'Acquisition Client (€)',
                formula: 'CAC = Budget marketing total / Nombre nouveaux étudiants recrutés',
                explanation: 'Efficacité commerciale. Inclut digital, événements, salons, partenariats.',
                impact: 'Règle 3:1 minimum (LTV/CAC ≥ 3). Écoles: CAC optimal 800-1500€.',
                example: '24k€ marketing ÷ 25 recrutés = 960€ CAC (excellent ratio)'
            },
            'ltv': {
                title: 'Valeur Vie Client (€)',
                formula: 'LTV = (Frais scolarité × 2 semestres/an) × Durée formation × Taux rétention',
                explanation: 'Revenus actualisés générés sur cycle complet étudiant avec inflation et abandons.',
                impact: 'Benchmark secteur: LTV/CAC entre 4-8. Guide stratégie prix et rétention.',
                example: '(4000€×2)×2.5ans×90% rétention = 18k€ LTV → ratio 18.7:1'
            },
            'liquidityRatio': {
                title: 'Ratio de Liquidité',
                formula: 'Liquidité = Actifs liquides / Passifs à court terme (charges mensuelles)',
                explanation: 'Solvabilité à court terme. Capacité couvrir obligations immediatesi.',
                impact: '>6 = excellent. 3-6 = bon. <3 = risque. <1 = alerte rouge.',
                example: '60k€ cash / 35k€ charges = 1.7 (correct mais serré)'
            },
            'debtRatio': {
                title: 'Ratio d\'Endettement',
                formula: 'Endettement = Dettes / (Capital + Réserves)',
                explanation: 'Niveau d\'endettement par rapport aux fonds propres.',
                impact: 'Maximum 50% recommandé. Indicateur solidité financière.',
                example: '0€ dettes ÷ 110k€ capital = 0% endettement'
            },
            'roi': {
                title: 'ROI - Retour sur Investissement (%)',
                formula: 'ROI annualisé = (Revenus cumulés - Investissement) / Investissement / Années × 100',
                explanation: 'Performance financière globale sur cycle complet vs capital investi.',
                impact: 'Éducation: 20%+ = excellent. 10-20% = bon. <10% = questionnement.',
                example: 'An 5: (2.7M€ revenus - 110k€ capital) / 110k€ / 5ans = 470%/an'
            },
            'burnRate': {
                title: 'Burn Rate Mensuel (€)',
                formula: 'Burn = Moyenne (Charges - Revenus) sur 6 mois pour lisser saisonnalité',
                explanation: 'Consommation moyenne de trésorerie. Lissée sur 6 mois pour neutraliser pics semestriels.',
                impact: 'Si > 0: consommation cash. Si < 0: génération cash (rentable).',
                example: 'Moyenne 6 mois: 35k€ charges - 10k€ revenus moyens = 25k€ burn'
            },
            'runway': {
                title: 'Runway (mois)',
                formula: 'Runway = Trésorerie actuelle / Burn rate moyen (sur 6 mois)',
                explanation: 'Nombre de mois avant épuisement trésorerie au rythme actuel.',
                impact: '<6 mois = critique. 6-12 mois = tendu. >12 mois = confortable. ∞ = rentable.',
                example: '60k€ cash / 25k€ burn = 2.4 mois autonomie (alerte rouge)'
            },
            
            // MÉTRIQUES STUDENTS VIEW (ajoutées)
            'studentTeacherRatio': {
                title: 'Ratio Étudiants/Enseignant',
                formula: 'Ratio = Nombre total étudiants / Nombre professeurs permanents',
                explanation: 'Mesure la charge d\'encadrement par professeur permanent.',
                impact: 'Idéal: 15-20 étudiants/prof. >25 = surcharge. <10 = sous-utilisation.',
                example: '67 étudiants / 4 profs = 16.75 (ratio optimal)'
            },
            'totalStaff': {
                title: 'Personnel Total',
                formula: 'Total = Professeurs permanents + Personnel administratif',
                explanation: 'Effectif total de l\'école hors intervenants externes.',
                impact: 'Croît avec les recrutements programmés et la croissance.',
                example: '4 profs + 2 admins = 6 personnes'
            },
            'teachingFTE': {
                title: 'ETP Enseignement',
                formula: 'ETP = Profs permanents + (Heures externes / 120h)',
                explanation: 'Équivalent temps plein total pour l\'enseignement (120h/mois = 1 ETP).',
                impact: 'Mesure la capacité d\'enseignement totale disponible.',
                example: '4 profs + (60h externes/120) = 4.5 ETP'
            },
            'studentGrowthRate': {
                title: 'Croissance Annuelle Étudiants',
                formula: 'Croissance = ((Effectifs N - Effectifs N-1) / Effectifs N-1) × 100',
                explanation: 'Taux de croissance année sur année des effectifs étudiants.',
                impact: 'Mesure la dynamique de développement de l\'école.',
                example: '+15% = passage de 60 à 69 étudiants sur un an'
            },
            'capacityUtilization': {
                title: 'Utilisation de la Capacité',
                formula: 'Utilisation = (Effectifs actuels / Capacité max) × 100',
                explanation: 'Pourcentage d\'utilisation de la capacité maximale définie.',
                impact: '>85% = besoin expansion. <50% = potentiel inexploité.',
                example: '67 étudiants / 200 max = 33.5% utilisation'
            },
            'teacherStudentTrend': {
                title: 'Tendance Ratio Prof/Étu',
                formula: 'Évolution du ratio enseignant sur les 12 derniers mois',
                explanation: 'Indique si l\'encadrement s\'améliore ou se dégrade.',
                impact: '↗ = amélioration encadrement. ↘ = dégradation.',
                example: 'De 1:20 à 1:16 = amélioration de 20%'
            },
            'staffProductivity': {
                title: 'Productivité par Personnel',
                formula: 'Productivité = CA annuel / Effectif total personnel',
                explanation: 'Chiffre d\'affaires généré par membre du personnel.',
                impact: 'Benchmark secteur: 80-120k€/personne.',
                example: '540k€ CA / 6 personnes = 90k€/personne'
            },
            'monthsToCapacity': {
                title: 'Mois jusqu\'à Saturation',
                formula: 'Projection linéaire basée sur croissance actuelle',
                explanation: 'Estimation du temps avant d\'atteindre 95% de capacité.',
                impact: '<12 mois = planifier expansion. >36 mois = croissance lente.',
                example: 'Au rythme actuel: 24 mois avant saturation'
            },
            'dropoutRate': {
                title: 'Taux de Décrochage Mensuel',
                formula: 'Décrochage = (1 - Taux rétention^(1/12)) × 100',
                explanation: 'Pourcentage d\'étudiants abandonnant chaque mois.',
                impact: '<1% = excellent. 1-2% = normal. >3% = préoccupant.',
                example: '90% rétention annuelle = 0.87% décrochage/mois'
            },

            // MÉTRIQUES AVANCÉES SUPPLÉMENTAIRES
            'customerAcquisitionCost': {
                title: 'Coût d\'Acquisition Client (CAC)',
                formula: 'CAC = Budget marketing annuel / Nombre nouveaux étudiants recrutés',
                explanation: 'Coût moyen pour recruter un nouvel étudiant, incluant tous les investissements marketing.',
                impact: 'Méthode: CAC < LTV/3. Benchmark écoles: 800-1500€. Optimisation ROI marketing.',
                example: '24k€ marketing ÷ 25 recrutés = 960€ CAC (excellent)'
            },
            'studentsPerStaff': {
                title: 'Ratio Étudiants par Personnel',
                formula: 'Ratio = Nombre total étudiants / Effectif total (profs + admins)',
                explanation: 'Efficacité opérationnelle: nombre d\'étudiants par membre du personnel.',
                impact: 'Optimisation ressources. Benchmark: 15-25 étudiants/personne selon type école.',
                example: '67 étudiants ÷ 6 staff = 11.2 étudiants/personne'
            },
            'revenuePerStudent': {
                title: 'Revenu par Étudiant (ARPU)',
                formula: 'ARPU mensuel = CA mensuel total / Nombre étudiants présents',
                explanation: 'Average Revenue Per User mensuel: contribution moyenne de chaque étudiant.',
                impact: 'Pricing power. Comparaison concurrence. Base optimisation tarifaire.',
                example: '1000€ CA mensuel ÷ 67 étudiants = 15€ ARPU mensuel'
            },
            'grossMargin': {
                title: 'Marge Brute',
                formula: 'Marge Brute = (CA - Coûts directs) / CA × 100',
                explanation: 'Rentabilité avant frais généraux: marge après soustraction coûts variables.',
                impact: 'Indicateur pricing et efficacité opérationnelle. >70% = excellent pour services.',
                example: '(540k€ CA - 200k€ coûts directs) / 540k€ = 63% marge brute'
            },
            'apprenticeshipFundingRatio': {
                title: 'Part Financement Alternance',
                formula: 'Part = (OPCO + Taxe apprentissage) / CA total × 100',
                explanation: 'Pourcentage du CA provenant des financements publics alternance.',
                impact: 'Diversification revenus. Stabilité financement. Objectif: 15-25%.',
                example: '(65k€ OPCO + 15k€ taxe) ÷ 540k€ = 14.8% financement public'
            }
        };
    }

    showTooltip(key, element) {
        const data = this.tooltipData[key];
        if (!data) return;

        const rect = element.getBoundingClientRect();
        const tooltip = this.tooltipElement;

        // Contenu du tooltip
        tooltip.innerHTML = `
            <div class="tooltip-header">
                <h4>${data.title}</h4>
            </div>
            <div class="tooltip-body">
                <div class="tooltip-section">
                    <strong>🧮 FORMULE:</strong>
                    <div class="tooltip-formula">${data.formula}</div>
                </div>
                <div class="tooltip-section">
                    <strong>💡 EXPLICATION:</strong>
                    <div>${data.explanation}</div>
                </div>
                <div class="tooltip-section">
                    <strong>📈 IMPACT:</strong>
                    <div class="tooltip-impact">${data.impact}</div>
                </div>
                <div class="tooltip-section">
                    <strong>📊 EXEMPLE:</strong>
                    <div class="tooltip-example">${data.example}</div>
                </div>
            </div>
        `;

        // Positionnement
        this.positionTooltip(tooltip, rect);
        
        // Affichage
        tooltip.style.display = 'block';
        tooltip.style.opacity = '0';
        setTimeout(() => tooltip.style.opacity = '1', 10);
        
        this.currentTooltip = tooltip;
    }

    hideTooltip() {
        if (this.currentTooltip) {
            this.currentTooltip.style.opacity = '0';
            setTimeout(() => {
                if (this.currentTooltip) {
                    this.currentTooltip.style.display = 'none';
                }
            }, 200);
        }
    }

    positionTooltip(tooltip, rect) {
        const tooltipRect = tooltip.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Position par défaut: à droite de l'élément pour ne pas cacher le curseur
        let left = rect.right + 15; // 15px de marge après l'élément
        let top = rect.top + (rect.height / 2) - (tooltipRect.height / 2); // Centré verticalement
        
        // Si pas assez de place à droite, essayer à gauche
        if (left + 350 > viewportWidth - 10) {
            left = rect.left - 365; // 350px width + 15px margin
        }
        
        // Si toujours pas de place (écran très petit), mettre en dessous
        if (left < 10) {
            left = Math.max(10, rect.left + (rect.width / 2) - 175); // Centré horizontalement
            top = rect.bottom + 15; // En dessous avec 15px de marge
        }
        
        // Ajustements verticaux
        if (top < 10) top = 10;
        if (top + tooltipRect.height > viewportHeight - 10) {
            top = viewportHeight - tooltipRect.height - 10;
        }
        
        // Ajustements horizontaux finaux
        if (left < 10) left = 10;
        if (left + 350 > viewportWidth) left = viewportWidth - 360;

        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
    }
}

// Instance globale
window.tooltipManager = new TooltipManager();