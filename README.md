# Njörðr - IT School Financial Simulator

> 🏫 **Complete 5-year financial projection tool for IT education institutions (2026-2031)**

![Status](https://img.shields.io/badge/status-production%20ready-brightgreen)
![Tests](https://img.shields.io/badge/tests-passing-brightgreen)
![Framework](https://img.shields.io/badge/framework-Alpine.js-blue)
![License](https://img.shields.io/badge/license-MIT-blue)

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/tagadanar/Njordr.git
cd Njordr

# Start the application (auto-opens browser)
./start.sh

# Or start without browser
./start.sh --no-browser

# Access at: http://localhost:8000
```

## ✨ Features

### 💰 **Complete Financial Model**
- **Real-time parameter adjustment** with 300ms debounced updates
- **All parameters configurable**: tuition, staff, costs, growth rates
- **French tax system integration**: IS, charges sociales (42%), CFE, CVAE
- **Monthly projections** over 60 months (March 2026 - February 2031)

### 📊 **Interactive Visualizations**
- **6 specialized views**: Dashboard, Treasury, P&L, Students, Sensitivity, Ratios
- **Chart.js integration** with zoom levels (Year/Semester/Month)
- **Real-time chart updates** when parameters change
- **Professional financial tables** with running totals

### 🎛️ **Parameter Categories**
1. **Revenus**: Tuition fees, enrollment
2. **Charges**: Teachers, admin staff, rent, equipment, marketing
3. **Hypothèses**: Capital, retention rate, growth, inflation
4. **Fiscalité**: Tax rates and business costs

### 🔄 **Scenario Analysis**
- **3 pre-configured scenarios**: Pessimistic, Realistic, Optimistic
- **Sensitivity analysis** on key variables
- **Monte Carlo simulation** (1000 iterations)
- **Import/Export** scenarios in JSON format

### 📈 **Financial Intelligence**
- **Break-even analysis** with monthly precision
- **KPI dashboard**: ROI, CAC, LTV, burn rate, runway
- **Automated alerts** for critical financial states
- **Professional PDF export** for business plans

## 🏗️ Technical Architecture

### Frontend Stack
- **Alpine.js 3.x** - Reactive framework (15kb)
- **Chart.js 4.4** - Interactive visualizations
- **Day.js** - Date handling with French localization
- **Pure CSS Grid/Flexbox** - Responsive design

### Performance Optimizations
- **Debounced updates** (300ms) prevent excessive recalculations
- **Smart chart rendering** - only active views update
- **Loading indicators** during calculations
- **Error handling** with user-friendly messages

### File Structure
```
Njordr/
├── index.html              # Main application
├── styles.css             # Complete styling
├── app.js                 # Alpine.js application
├── models/
│   ├── financial.js       # Core financial calculations
│   ├── taxes.js          # French tax system
│   └── simulation.js     # Simulation engine
├── utils/
│   ├── charts.js         # Chart management
│   └── export.js         # Import/export functionality
├── data/
│   └── presets.json      # Scenario configurations
├── tests/                # Playwright test suite
└── start.sh             # Launch script
```

## 🧪 Testing & Quality Assurance

### Comprehensive Test Suite
```bash
# Run all functionality tests
npx playwright test

# Run screenshot-only tests
npx playwright test tests/screenshot-test.spec.js

# Generate test report
npx playwright show-report
```

### Test Coverage
- ✅ **Parameter reactivity** - All 25+ parameters trigger chart updates
- ✅ **View navigation** - All 6 views render correctly
- ✅ **Scenario loading** - 3 presets work perfectly
- ✅ **Chart interactions** - Zoom levels, data updates
- ✅ **Error handling** - Graceful failure states
- ✅ **Mobile responsiveness** - Works on all screen sizes

## 📊 Business Model Validation

### Realistic Projections
- **IT High School** focus with technical education
- **Semester-based enrollment** (March/September spikes)
- **French private education** compliance (hors contrat)
- **Professional staff ratios** and salary ranges

### Financial Intelligence
- **Break-even typically**: September 2026 (+15,440€/month)
- **Student capacity planning**: 150-300 students max
- **Tax optimization**: Educational VAT exemptions included
- **Risk analysis**: Monte Carlo shows 70%+ success probability

## 🔧 Advanced Usage

### Custom Scenarios
```bash
# Load pessimistic scenario
Click "Scénario Pessimiste"

# Export current parameters
Click "Exporter JSON" → Save your configuration

# Import saved scenario
Click "Importer JSON" → Select .json file
```

### Development Mode
```bash
# Start with custom port
./start.sh --port 9000

# Check server status
./start.sh --status

# View logs
./start.sh --logs

# Stop server
./start.sh --stop
```

## 📝 Configuration Options

### Environment Variables
- `PORT`: Server port (default: 8000)
- `NODE_ENV`: Development/production mode

### Customization
All parameters are configurable through the UI:
- **Revenue streams**: Tuition, facility rental
- **Cost structure**: Fixed vs variable costs
- **Growth assumptions**: Student acquisition, retention
- **Financial policies**: Payment delays, capacity limits

## 🚀 Deployment

### Local Development
```bash
./start.sh
# Access: http://localhost:8000
```

### Production Deployment
1. **Static hosting**: Upload all files to web server
2. **CDN requirements**: All dependencies loaded from CDN
3. **Browser compatibility**: Modern browsers (ES6+)
4. **Mobile ready**: Responsive design included

## 📄 Export Capabilities

### JSON Export
- Complete simulation parameters
- Historical calculation results
- Scenario comparison data
- Timestamp and version info

### PDF Business Plan
- Executive summary with KPIs
- 5-year financial projections
- Risk analysis and alerts
- Scenario comparison tables
- Tax optimization recommendations

## 🎯 Use Cases

### Educational Institutions
- **Budget planning** for new IT schools
- **Scenario modeling** for different growth paths
- **Investment presentations** with professional exports
- **Risk assessment** before major decisions

### Financial Analysis
- **Break-even analysis** with precision
- **Sensitivity testing** on critical variables
- **Monte Carlo risk assessment**
- **Tax optimization** for French entities

## 🛠️ Troubleshooting

### Common Issues
```bash
# Port already in use
./start.sh --stop  # Kills existing servers

# Parameters not updating
Check browser console for JavaScript errors

# Charts not rendering
Ensure Chart.js CDN is accessible

# Slow performance
Reduce update frequency in app.js (increase debounce)
```

### Support
- Check `server.log` for server issues
- Use browser dev tools for client errors
- Run diagnostic: `node diagnostic.js`
- Test basic functionality: Open `debug.html`

---

**Built with ❤️ for educational excellence and financial transparency**

*Last updated: August 2025 | Version 1.0*