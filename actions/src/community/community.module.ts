import { Module } from '@nestjs/common';
import { CommunityService } from './community.service';
import { CommunityController } from './community.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { RequestController } from './request.controller';
import { RequestService } from './request.service'; 

@Module({
  imports: [PrismaModule],
  controllers: [CommunityController, RequestController],
  providers: [CommunityService, RequestService], 
})
export class CommunityModule {}