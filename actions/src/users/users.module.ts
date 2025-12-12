import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity'; // Đảm bảo đường dẫn đúng

@Module({
  imports: [
    // Đăng ký Entity User để Service có thể dùng Repository<User>
    TypeOrmModule.forFeature([User]) 
  ],
  controllers: [UsersController],
  providers: [UsersService],
  
  // QUAN TRỌNG NHẤT: Phải export thì AuthModule mới nhìn thấy để dùng
  exports: [UsersService], 
})
export class UsersModule {}