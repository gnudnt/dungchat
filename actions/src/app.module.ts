import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { SwipesModule } from './swipes/swipes.module';
import { MatchesModule } from './matches/matches.module';


@Module({
  imports: [PrismaModule, UsersModule, AuthModule, SwipesModule, MatchesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
