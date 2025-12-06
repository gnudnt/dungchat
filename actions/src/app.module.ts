import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CommunityModule } from './community/community.module';
import { UploadModule } from './upload/upload.module';
@Module({

  imports: [
    PrismaModule, 
    UsersModule, 
    AuthModule, 
    CommunityModule,
    UploadModule, 
  ],
  controllers: [AppController],
  providers: [AppService],
  
})
export class AppModule {}