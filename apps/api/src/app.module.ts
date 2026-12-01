import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdjustmentsModule } from './modules/adjustments/adjustments.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/authentication/auth.module';
import { BusinessModule } from './modules/business/business.module';
import { ChartOfAccountsModule } from './modules/chart-of-accounts/chart-of-accounts.module';
import { ConsolidationModule } from './modules/consolidation/consolidation.module';
import { DatabaseModule } from './modules/database/database.module';
import { EntitiesModule } from './modules/entities/entities.module';
import { FinancialStatementsModule } from './modules/financial-statements/financial-statements.module';
import { HealthModule } from './modules/health/health.module';
import { Ifrs18Module } from './modules/ifrs18/ifrs18.module';
import { LearningModule } from './modules/learning/learning.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module';
import { ScheduleIiiModule } from './modules/schedule-iii/schedule-iii.module';
import { StandardsModule } from './modules/standards/standards.module';
import { TaxationModule } from './modules/taxation/taxation.module';
import { TrialBalanceModule } from './modules/trial-balance/trial-balance.module';
import { VoucherLabModule } from './modules/voucher-lab/voucher-lab.module';
import { VouchersModule } from './modules/vouchers/vouchers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/api/.env'],
    }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    OrganisationsModule,
    EntitiesModule,
    ChartOfAccountsModule,
    VouchersModule,
    LedgerModule,
    TrialBalanceModule,
    AdjustmentsModule,
    FinancialStatementsModule,
    ReconciliationModule,
    StandardsModule,
    ScheduleIiiModule,
    Ifrs18Module,
    VoucherLabModule,
    AuditModule,
    TaxationModule,
    AnalysisModule,
    BusinessModule,
    LearningModule,
    ConsolidationModule,
    ApprovalsModule,
  ],
})
export class AppModule {}
