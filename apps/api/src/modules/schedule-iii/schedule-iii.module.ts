import { Module } from '@nestjs/common';
import { TrialBalanceModule } from '../trial-balance/trial-balance.module';
import { ScheduleIiiController } from './schedule-iii.controller';
import { ScheduleIiiService } from './schedule-iii.service';

@Module({
  imports: [TrialBalanceModule],
  controllers: [ScheduleIiiController],
  providers: [ScheduleIiiService],
  exports: [ScheduleIiiService],
})
export class ScheduleIiiModule {}
