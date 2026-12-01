import { Module } from '@nestjs/common';
import { PoliciesController } from './policies.controller';
import { StandardsController } from './standards.controller';
import { StandardsService } from './standards.service';

@Module({
  controllers: [StandardsController, PoliciesController],
  providers: [StandardsService],
  exports: [StandardsService],
})
export class StandardsModule {}
