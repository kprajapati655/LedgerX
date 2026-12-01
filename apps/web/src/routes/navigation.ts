export interface NavItem {
  id: string;
  label: string;
  path: string;
  phase: string;
  implemented: boolean;
  description: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

export const NAVIGATION_GROUPS: readonly NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Home Dashboard',
        path: '/',
        phase: 'Phase 1',
        implemented: true,
        description: 'System overview and accounting workspace readiness.',
      },
      {
        id: 'workspace',
        label: 'Workspace',
        path: '/workspace',
        phase: 'Phase 1',
        implemented: true,
        description: 'Entity, fiscal period, and module readiness overview.',
      },
    ],
  },
  {
    id: 'accounting',
    label: 'Accounting Engine',
    items: [
      {
        id: 'chart-of-accounts',
        label: 'Chart of Accounts',
        path: '/modules/chart-of-accounts',
        phase: 'Phase 3',
        implemented: true,
        description: 'Hierarchical Assets, Liabilities, Equity, Income, and Expense accounts.',
      },
      {
        id: 'journal-entries',
        label: 'Journal Entries',
        path: '/modules/journal-entries',
        phase: 'Phase 3',
        implemented: true,
        description: 'Double-entry journal creation, approvals, and reversals.',
      },
      {
        id: 'vouchers',
        label: 'Voucher Management',
        path: '/modules/vouchers',
        phase: 'Phase 3',
        implemented: true,
        description: 'Sales, Purchase, Receipt, Payment, Contra, and Adjustment vouchers.',
      },
      {
        id: 'general-ledger',
        label: 'General Ledger',
        path: '/modules/general-ledger',
        phase: 'Phase 3',
        implemented: true,
        description: 'Account-level running balances and voucher drill-down.',
      },
      {
        id: 'trial-balance',
        label: 'Trial Balance',
        path: '/modules/trial-balance',
        phase: 'Phase 3',
        implemented: true,
        description: 'Unadjusted, adjusted, and post-closing trial balances.',
      },
      {
        id: 'adjustments',
        label: 'Accounting Adjustments',
        path: '/modules/adjustments',
        phase: 'Phase 6',
        implemented: true,
        description: 'Depreciation, amortisation, accruals, prepayments, and ECL schedules.',
      },
      {
        id: 'voucher-lab',
        label: 'Voucher Lab',
        path: '/modules/voucher-lab',
        phase: 'Phase 12',
        implemented: true,
        description: 'Source document extraction simulator and verified posting.',
      },
    ],
  },
  {
    id: 'reporting',
    label: 'Financial Reporting',
    items: [
      {
        id: 'financial-statements',
        label: 'Statement Studio',
        path: '/modules/financial-statements',
        phase: 'Phase 7',
        implemented: true,
        description: 'Balance Sheet, Profit & Loss, OCI, Equity, and Cash Flow.',
      },
      {
        id: 'reconciliation',
        label: 'Cross-Statement Reconciliation',
        path: '/modules/reconciliation',
        phase: 'Phase 8',
        implemented: true,
        description: 'Mandatory cross-statement tie-outs and release-readiness gate.',
      },
      {
        id: 'standards',
        label: 'Standards Intelligence',
        path: '/modules/standards',
        phase: 'Phase 9',
        implemented: true,
        description: 'IFRS, Ind AS, US GAAP, and accounting policy mapping.',
      },
      {
        id: 'schedule-iii',
        label: 'Schedule III & CARO',
        path: '/modules/schedule-iii',
        phase: 'Phase 10',
        implemented: true,
        description: 'Division I/II/III statutory formats and CARO 2020 compliance.',
      },
      {
        id: 'ifrs18',
        label: 'IFRS 18 Engine',
        path: '/modules/ifrs18',
        phase: 'Phase 11',
        implemented: true,
        description: 'Operating, Investing, Financing P&L categories & MPM reconciliations.',
      },
    ],
  },
  {
    id: 'assurance',
    label: 'Assurance & Tax',
    items: [
      {
        id: 'audit',
        label: 'Audit & Assurance',
        path: '/modules/audit',
        phase: 'Phase 13',
        implemented: true,
        description: 'Immutable audit trail, working papers, and CARO checks.',
      },
      {
        id: 'taxation',
        label: 'Taxation',
        path: '/modules/taxation',
        phase: 'Phase 14',
        implemented: true,
        description: 'GST, Income Tax, TDS/TCS, and Deferred Tax.',
      },
    ],
  },
  {
    id: 'intelligence',
    label: 'Analysis & Academy',
    items: [
      {
        id: 'analysis',
        label: 'Financial Analysis',
        path: '/modules/analysis',
        phase: 'Phase 15',
        implemented: true,
        description: 'Ratio analysis, cost accounting, and budgeting.',
      },
      {
        id: 'business',
        label: 'Business Management',
        path: '/modules/business',
        phase: 'Phase 16',
        implemented: true,
        description:
          'Customers, vendors, sales/purchases, inventory, treasury, fixed assets, payroll & centres.',
      },
      {
        id: 'learning',
        label: 'Commerce Academy',
        path: '/modules/learning',
        phase: 'Phase 17',
        implemented: true,
        description: 'CA, ACCA, CMA, and CPA structured learning tracks.',
      },
      {
        id: 'consolidation',
        label: 'Global & Consolidation',
        path: '/modules/consolidation',
        phase: 'Phase 18',
        implemented: true,
        description:
          'Multi-entity, FX translation, intercompany eliminations, and localized reporting.',
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      {
        id: 'administration',
        label: 'Administration',
        path: '/modules/administration',
        phase: 'Phase 2',
        implemented: true,
        description: 'Organisations, entities, users, roles, and fiscal periods.',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: readonly NavItem[] = NAVIGATION_GROUPS.flatMap(
  (group) => group.items,
);
