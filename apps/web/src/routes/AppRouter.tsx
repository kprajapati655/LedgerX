import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { AdministrationPage } from '../features/administration/AdministrationPage';
import { AdjustmentsPage } from '../features/adjustments/AdjustmentsPage';
import { FinancialAnalysisPage } from '../features/analysis/FinancialAnalysisPage';
import { AuditAssurancePage } from '../features/audit/AuditAssurancePage';
import { BusinessManagementPage } from '../features/business/BusinessManagementPage';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { ChartOfAccountsPage } from '../features/chart-of-accounts/ChartOfAccountsPage';
import { ConsolidationPage } from '../features/consolidation/ConsolidationPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { FinancialStatementStudioPage } from '../features/financial-statements/FinancialStatementStudioPage';
import { Ifrs18Page } from '../features/ifrs18/Ifrs18Page';
import { LearningAcademyPage } from '../features/learning/LearningAcademyPage';
import { GeneralLedgerPage } from '../features/ledger/GeneralLedgerPage';
import { ReconciliationPage } from '../features/reconciliation/ReconciliationPage';
import { ScheduleIIIPage } from '../features/schedule-iii/ScheduleIIIPage';
import { StandardsIntelligencePage } from '../features/standards/StandardsIntelligencePage';
import { TaxationPage } from '../features/taxation/TaxationPage';
import { TrialBalancePage } from '../features/trial-balance/TrialBalancePage';
import { VoucherLabPage } from '../features/voucher-lab/VoucherLabPage';
import { VouchersPage } from '../features/vouchers/VouchersPage';
import { ModulePlaceholderPage } from '../features/workspace/ModulePlaceholderPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/workspace" element={<AdministrationPage />} />
        <Route path="/modules/administration" element={<AdministrationPage />} />
        <Route path="/modules/chart-of-accounts" element={<ChartOfAccountsPage />} />
        <Route path="/modules/journal-entries" element={<VouchersPage />} />
        <Route path="/modules/vouchers" element={<VouchersPage />} />
        <Route path="/modules/general-ledger" element={<GeneralLedgerPage />} />
        <Route path="/modules/trial-balance" element={<TrialBalancePage />} />
        <Route path="/modules/adjustments" element={<AdjustmentsPage />} />
        <Route
          path="/modules/financial-statements"
          element={<FinancialStatementStudioPage />}
        />
        <Route path="/modules/reconciliation" element={<ReconciliationPage />} />
        <Route path="/modules/standards" element={<StandardsIntelligencePage />} />
        <Route path="/modules/schedule-iii" element={<ScheduleIIIPage />} />
        <Route path="/modules/ifrs18" element={<Ifrs18Page />} />
        <Route path="/modules/voucher-lab" element={<VoucherLabPage />} />
        <Route path="/modules/audit" element={<AuditAssurancePage />} />
        <Route path="/modules/taxation" element={<TaxationPage />} />
        <Route path="/modules/analysis" element={<FinancialAnalysisPage />} />
        <Route path="/modules/business" element={<BusinessManagementPage />} />
        <Route path="/modules/learning" element={<LearningAcademyPage />} />
        <Route path="/modules/consolidation" element={<ConsolidationPage />} />
        <Route path="/modules/:moduleSlug" element={<ModulePlaceholderPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
