import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { AuthModule } from './auth/auth.module';
import { ModerationModule } from './moderation/moderation.module';
import { ReportsModule } from './reports/reports.module';
import { AdminModule } from './admin/admin.module';
import { CommunityModule } from './community/community.module';
import { ResourceModule } from './resource/resource.module';
import { UploadModule } from './upload/upload.module';
// import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { ConversationsModule } from './conversations/conversations.module';
import { MessagesModule } from './messages/messages.module';
import { SwipesModule } from './swipes/swipes.module';
import { MatchesModule } from './matches/matches.module';
import { MatchingEngineModule } from './matching-engine/matching-engine.module';

console.log("onfig.get('MAIL_HOST')", process.env.MAIL_USER)
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // --- CẤU HÌNH GỬI MAIL (GIỮ NGUYÊN) ---
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => ({
        transport: {
          host: process.env.MAIL_HOST,
          secure: false,
          auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASSWORD,
          },
        },
        defaults: {
          from: config.get('MAIL_FROM'),
        },
      }),
    }),
    PrismaModule,
    // LoggerMiddleware,
    AuthModule,
    UsersModule,
    // AuthModule,
    ModerationModule,
    ReportsModule,
    AdminModule,
    ConversationsModule,
    MessagesModule,
    CommunityModule,
    ResourceModule,
    UploadModule,
  ],
  controllers: [AppController],
  providers: [AppService],

})
export class AppModule { }
