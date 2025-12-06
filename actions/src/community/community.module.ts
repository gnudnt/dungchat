// src/community/community.module.ts

import { Module } from '@nestjs/common';
import { CommunityService } from './community.service';
import { CommunityController } from './community.controller';
import { PrismaModule } from '../prisma/prisma.module'; // <-- Cần import module của Prisma
import { RequestController } from './request.controller'; // <-- Cần import controller mới cho Connection Request

@Module({
  imports: [PrismaModule], // <-- Cung cấp PrismaModule để service có thể sử dụng PrismaService
  controllers: [CommunityController, RequestController], // <-- Thêm RequestController vào đây
  providers: [CommunityService],
})
export class CommunityModule {}