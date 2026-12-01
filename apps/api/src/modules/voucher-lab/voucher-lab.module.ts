import { Module } from '@nestjs/common';
import { VoucherLabController } from './voucher-lab.controller';
import { VoucherLabService } from './voucher-lab.service';

@Module({
  controllers: [VoucherLabController],
  providers: [VoucherLabService],
  exports: [VoucherLabService],
})
export class VoucherLabModule {}
