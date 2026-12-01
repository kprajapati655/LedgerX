import { Module } from '@nestjs/common';
import { TrialBalanceModule } from '../trial-balance/trial-balance.module';
import { FinancialStatementsController } from './financial-statements.controller';
import { FinancialStatementsService } from './financial-statements.service';

@Module({
  imports: [TrialBalanceModule],
  controllers: [FinancialStatementsController],
  providers: [FinancialStatementsService],
  exports: [FinancialStatementsService],
})
export class FinancialStatementsModule {}
