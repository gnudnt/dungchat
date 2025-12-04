import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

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
      // Khi đổi mật khẩu thành công, cũng nên reset luôn các giới hạn đăng nhập
      failedLoginAttempts: 0,
      lockUntil: null,
    });
  }

  // --- HÀM MỚI: Xử lý khóa tài khoản ---
  async updateFailedLogin(userId: string, attempts: number, lockUntil: Date | null) {
    return this.usersRepository.update(userId, {
      failedLoginAttempts: attempts,
      lockUntil: lockUntil,
    });
  }

  // --- HÀM MỚI: Reset lại trạng thái bình thường ---
  async resetLoginAttempts(userId: string) {
    return this.usersRepository.update(userId, {
      failedLoginAttempts: 0,
      lockUntil: null,
    });
  }
  // -------------------------------------

  findAll() { return `This action returns all users`; }
  findOne(id: number) { return `This action returns a #${id} user`; }
  update(id: number, updateUserDto: any) { return `This action updates a #${id} user`; }
  remove(id: number) { return `This action removes a #${id} user`; }
}