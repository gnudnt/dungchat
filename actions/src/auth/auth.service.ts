import { BadRequestException, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { MailerService } from '@nestjs-modules/mailer';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private mailerService: MailerService,
  ) {}

  // --- REGISTER (Giữ nguyên) ---
  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new BadRequestException('Email đã tồn tại');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const verificationToken = uuidv4();

    const newUser = await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
      isVerified: false,
      verificationToken: verificationToken,
    });

    const verifyLink = `http://localhost:3000/auth/verify?token=${verificationToken}`;
    
    await this.mailerService.sendMail({
      to: newUser.email,
      subject: 'Verify your email for Study Buddy Match',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f4f6f8; padding: 20px;">
          <div style="background-color: #000000; padding: 20px; border-top-left-radius: 8px; border-top-right-radius: 8px;">
            <h2 style="color: #f1c40f; margin: 0; font-size: 24px;">Study Buddy Match</h2>
          </div>
          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333333;">
            <h2 style="margin-top: 0; font-size: 22px;">Welcome!</h2>
            <p>Please verify your email address to continue.</p>
            <div style="text-align: center; margin-bottom: 30px;">
              <a href="${verifyLink}" style="background-color: #000000; color: #ffffff; text-decoration: none; padding: 15px 30px; font-weight: bold; border-radius: 5px; display: inline-block;">Verify Email</a>
            </div>
            <p style="font-size: 14px; color: #666;">Or click here: <a href="${verifyLink}">Welcome to Study Buddy Match</a></p>
          </div>
        </div>
      `,
    });

    return { message: 'Đăng ký thành công! Vui lòng kiểm tra email.' };
  }

  // --- VERIFY (Giữ nguyên) ---
  async verifyEmail(token: string) {
    const user = await this.usersService.findByVerificationToken(token);
    if (!user) {
      throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã hết hạn');
    }
    await this.usersService.markEmailAsVerified(user.id);
    return { message: 'Xác thực email thành công! Bây giờ bạn có thể đăng nhập.' };
  }

  // --- LOGIN (CÓ LOGIC CHỐNG BRUTE FORCE) ---
  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    
    // 1. Nếu không tìm thấy user, báo lỗi chung chung (để tránh lộ email)
    if (!user) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác');
    }

    // 2. CHECK: Tài khoản có đang bị khóa không?
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingTime = Math.ceil((user.lockUntil.getTime() - new Date().getTime()) / 60000);
      throw new ForbiddenException(`Tài khoản tạm thời bị khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${remainingTime} phút.`);
    }

    // 3. Nếu thời gian khóa đã hết (lockUntil < now), ta coi như reset lại từ đầu nếu người dùng thử đăng nhập lại
    if (user.lockUntil && user.lockUntil <= new Date()) {
       // Tự động reset ngầm trong logic bên dưới nếu đăng nhập đúng, 
       // hoặc nếu đăng nhập sai thì sẽ tính lại số lần sai tiếp.
    }

    // 4. CHECK VERIFY
    if (!user.isVerified) {
      throw new UnauthorizedException('Tài khoản chưa được xác thực. Vui lòng kiểm tra email.');
    }

    // 5. SO SÁNH PASSWORD
    const isMatch = await bcrypt.compare(loginDto.password, user.password);
    
    // --- TRƯỜNG HỢP: SAI MẬT KHẨU ---
    if (!isMatch) {
      // Tăng số lần sai lên 1
      const newAttempts = (user.failedLoginAttempts || 0) + 1;
      let newLockUntil = null;

      // Nếu sai quá 5 lần -> Khóa 5 phút
      if (newAttempts >= 5) {
        const lockDate = new Date();
        lockDate.setMinutes(lockDate.getMinutes() + 5); // Cộng thêm 5 phút
        newLockUntil = lockDate;
      }

      // Lưu vào DB
      await this.usersService.updateFailedLogin(user.id, newAttempts, newLockUntil);

      if (newAttempts >= 5) {
        throw new ForbiddenException('Bạn đã nhập sai quá 5 lần. Tài khoản bị khóa trong 5 phút.');
      } else {
        throw new UnauthorizedException(`Mật khẩu không đúng. Bạn còn ${5 - newAttempts} lần thử.`);
      }
    }

    // --- TRƯỜNG HỢP: ĐÚNG MẬT KHẨU ---
    // Reset mọi thông số về 0
    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      await this.usersService.resetLoginAttempts(user.id);
    }

    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwtService.sign(payload),
      user: { id: user.id, email: user.email, name: user.fullName }
    };
  }

  // --- FORGOT PASS (Giữ nguyên) ---
  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message: 'Nếu email tồn tại, mã xác thực sẽ được gửi đi.' };
    }

    const resetToken = Math.floor(1000 + Math.random() * 9000).toString();
    const expiryDate = new Date();
    expiryDate.setMinutes(expiryDate.getMinutes() + 10); 

    await this.usersService.updateResetToken(email, resetToken, expiryDate);

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Reset Password Code - Study Buddy Match',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f4f6f8; padding: 20px;">
          <div style="background-color: #000000; padding: 20px; border-top-left-radius: 8px; border-top-right-radius: 8px;">
            <h2 style="color: #f1c40f; margin: 0; font-size: 24px;">Study Buddy Match</h2>
          </div>
          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333333;">
            <h2 style="margin-top: 0; font-size: 22px;">Reset Password Code</h2>
            <div style="background-color: #f1f1f1; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; border-radius: 8px; margin-bottom: 30px; color: #000;">
              ${resetToken}
            </div>
            <p style="font-size: 14px; color: #666;">Code expires in 10 minutes.</p>
          </div>
        </div>
      `,
    });

    return { message: 'Mã xác thực 4 số đã được gửi vào email của bạn.' };
  }

  // --- RESET PASS (Giữ nguyên) ---
  async resetPassword(token: string, newP: string) {
    const user = await this.usersService.findByResetToken(token);
    if (!user) throw new BadRequestException('Mã xác thực sai hoặc hết hạn');
    const newHash = await bcrypt.hash(newP, 10);
    await this.usersService.updatePassword(user.id, newHash);
    return { message: 'Đổi mật khẩu thành công.' };
  }

  // --- LOGOUT (Giữ nguyên) ---
  async logout(userId: string) {
    return { message: 'Đăng xuất thành công. Vui lòng xóa token ở client.' };
  }
}