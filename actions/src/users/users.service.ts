import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  // Tìm user theo ID (để hiển thị profile)
  async findOne(id: string): Promise<User> {
    return this.usersRepository.findOne({ where: { id } });
  }

  // Cập nhật Profile (Dùng cho cả 6 bước)
  async update(id: string, updateProfileDto: UpdateProfileDto) {
  //Lệnh này tương đương SQL: UPDATE users SET avatar = 'data:image...' WHERE id = ...
    await this.usersRepository.update(id, updateProfileDto);
    return this.findOne(id); // Trả về user mới sau khi update
  }

  // --- CÁC HÀM CŨ (GIỮ NGUYÊN) ---
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async create(userData: Partial<User>): Promise<User> {
    const newUser = this.usersRepository.create(userData);
    return this.usersRepository.save(newUser);
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { verificationToken: token } });
  }

  async markEmailAsVerified(userId: string) {
    return this.usersRepository.update(userId, { 
      isVerified: true, 
      verificationToken: null 
    });
  }

  async updateResetToken(email: string, token: string, expiry: Date) {
    return this.usersRepository.update(
      { email }, 
      { resetPasswordToken: token, resetPasswordExpires: expiry }
    );
  }

  async findByResetToken(token: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .where('user.resetPasswordToken = :token', { token })
      .andWhere('user.resetPasswordExpires > :now', { now: new Date() })
      .getOne();
  }

  async updatePassword(userId: string, newHash: string) {
    return this.usersRepository.update(userId, { 
      password: newHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      failedLoginAttempts: 0,
      lockUntil: null,
    });
  }

  async updateFailedLogin(userId: string, attempts: number, lockUntil: Date | null) {
    return this.usersRepository.update(userId, {
      failedLoginAttempts: attempts,
      lockUntil: lockUntil,
    });
  }

  async resetLoginAttempts(userId: string) {
    return this.usersRepository.update(userId, {
      failedLoginAttempts: 0,
      lockUntil: null,
    });
  }
}