import { Module } from '@nestjs/common';
import { CommunityService } from './community.service';
import { CommunityController } from './community.controller';
import { RequestController } from './request.controller';
import { RequestService } from './request.service';
import { UploadModule } from '../upload/upload.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [UploadModule, PrismaModule],
  controllers: [CommunityController, RequestController],
  providers: [CommunityService, RequestService],
  exports: [CommunityService],
})
export class CommunityModule { }