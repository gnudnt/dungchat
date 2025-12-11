import { Module } from '@nestjs/common';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ViolationDetectionService } from './violation-detection.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ModerationController],
  providers: [ModerationService, ViolationDetectionService],
  exports: [ViolationDetectionService, ModerationService],
})
export class ModerationModule {}

