# Income Distribution Planner

A dynamic, editable personal finance tool that helps you visualize and manage how your income is distributed across spending categories. It's a "pull up when curious" tool for understanding your monthly cash flow, not a daily expense tracker.

## Features

### Dashboard
- Monthly take-home pay calculation (gross - pre-tax deductions - taxes)
- Spending group pie chart with four categories:
  - Fixed Costs (rent, utilities, insurance, subscriptions)
  - Long-Term Investments (401k, IRA, taxable brokerage)
  - Savings Goals (HYSA, emergency fund)
  - Guilt-Free Spending (discretionary)
- Expandable tables showing detailed breakdowns
- Warnings for issues (take-home below fixed costs, emergency fund below target, etc.)

### Edit Plan Wizard
Step-by-step questionnaire to configure:
- Income sources (salary, bonuses) with pay frequency
- Pre-tax deductions (401k, health insurance, HSA, FSA)
- Tax withholdings (federal, state, local, SS, Medicare)
- Fixed monthly costs by category
- Retirement accounts with contribution limits and employer match
- Taxable investment contributions
- Savings accounts with APY tracking
- Emergency fund with target and redirect rules

### Scenario Management
- Create multiple scenarios (e.g., "2024 Baseline", "Higher Rent")
- Duplicate scenarios for what-if comparisons
- Archive/restore scenarios
- Switch between scenarios to compare outcomes

### Accounts Summary
- View all account balances by type
- Track retirement, savings, taxable, and bank accounts
- Add/remove bank accounts with APY and minimum balance info

### Debt & Credit Cards
- Track debts with APR, minimum payments, and payoff strategy
- Credit card management with utilization targets
- Visual utilization progress bars

### Automatic Changelog
- Every change is automatically tracked with diff summaries
- Human-readable change descriptions (e.g., "401(k) 10% → 12%")
- Add personal notes to changes
- Full version snapshots for rollback capability

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Zustand** - State management with localStorage persistence
- **Recharts** - Pie chart visualization
- **date-fns** - Date formatting
- **React Router** - Navigation

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Usage

1. Open `http://localhost:5173` in your browser
2. Create your first scenario (e.g., "Current Plan")
3. Use the Edit Plan wizard to enter your financial data
4. View your monthly breakdown on the Dashboard
5. Create additional scenarios to compare different situations

## Project Structure

```
src/
├── components/
│   └── Layout.tsx          # Main app layout with navigation
├── pages/
│   ├── Dashboard.tsx       # Monthly breakdown with charts
│   ├── EditPlan.tsx        # Questionnaire wizard
│   ├── Accounts.tsx        # Account balances summary
│   ├── DebtCards.tsx       # Debt and credit card tracking
│   ├── Changelog.tsx       # Version history
│   ├── ScenarioSelector.tsx # Scenario management
│   └── Welcome.tsx         # First-time setup
├── store/
│   └── index.ts            # Zustand store with all state logic
├── types/
│   └── index.ts            # TypeScript interfaces
├── utils/
│   ├── calculations.ts     # Financial calculation engine
│   └── validation.ts       # Input validation and warnings
├── App.tsx                 # Main app with routing
├── main.tsx                # Entry point
└── index.css               # Global styles
```

## Key Calculations

### Take-Home Pay
```
Take-Home = Monthly Gross - Pre-Tax Deductions - Taxes
```

### Spending Group Percentages
Each group's percentage is calculated as a portion of take-home pay:
```
Group % = (Group Total / Take-Home Pay) × 100
```

### Retirement Contribution Targeting
The app can target a specific percentage of IRS limits (e.g., 99%) to avoid over-contribution while maximizing tax-advantaged space.

### Emergency Fund Rules
When the emergency fund reaches its target, contributions can be automatically redirected to other savings/investments.

## Validation & Guardrails

### Hard Validations (Blocking)
- No negative values
- Percentages between 0-100
- Required fields for core calculations

### Soft Warnings (Non-blocking)
- Take-home pay below fixed costs
- Emergency fund below target
- Retirement contribution above target % of limit
- Credit card utilization above target
- Large unallocated remainder

## Data Storage

All data is stored in the browser's localStorage. No server or external accounts required. Your financial data stays on your device.

To export/backup your data, you can copy the `income-distribution-planner` key from localStorage.

## Out of Scope

This tool intentionally does NOT include:
- Account linking (Plaid)
- Transaction importing
- Paystub upload/OCR
- Notifications/reminders
- Bill pay automation
- Investment return forecasting

## License

Private use only.
