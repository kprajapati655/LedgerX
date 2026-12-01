import { Module } from '@nestjs/common';
import { TrialBalanceModule } from '../trial-balance/trial-balance.module';
import { Ifrs18Controller } from './ifrs18.controller';
import { Ifrs18Service } from './ifrs18.service';

@Module({
  imports: [TrialBalanceModule],
  controllers: [Ifrs18Controller],
  providers: [Ifrs18Service],
  exports: [Ifrs18Service],
})
export class Ifrs18Module {}
