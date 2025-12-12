import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailerModule } from '@nestjs-modules/mailer'; // Import Mailer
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
