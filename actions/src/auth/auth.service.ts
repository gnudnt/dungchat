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

  // --- 1. REGISTER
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

    const verifyLink = `http://localhost:3001/verify-email?token=${verificationToken}`;
    
    // GỬI MAIL REGISTER 
    await this.mailerService.sendMail({
      to: newUser.email,
      subject: 'Welcome to Study Buddy Match! Please Verify Your Email',
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f4f6f8; padding: 20px;">
          <div style="background-color: #000000; padding: 25px; border-top-left-radius: 8px; border-top-right-radius: 8px; text-align: center;">
            <h2 style="color: #f1c40f; margin: 0; font-size: 24px; font-weight: bold;">Study Buddy Match</h2>
          </div>
          
          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333333; line-height: 1.6;">
            <h2 style="margin-top: 0; font-size: 22px; color: #111;">Hello ${newUser.fullName || 'there'}! 👋</h2>
            
            <p style="font-size: 16px; margin-bottom: 20px;">
              Thank you for joining <strong>Study Buddy Match</strong>. We're excited to help you find the perfect study partner and achieve your learning goals.
            </p>
            
            <p style="font-size: 16px; margin-bottom: 30px;">
              To get started, please verify your email address by clicking the button below. This ensures your account is secure and allows you to access all features.
            </p>

            <div style="text-align: center; margin-bottom: 35px;">
              <a href="${verifyLink}" style="background-color: #f1c40f; color: #000000; text-decoration: none; padding: 15px 35px; font-weight: bold; border-radius: 5px; display: inline-block; font-size: 16px;">Verify Email Address</a>
            </div>

            <p style="font-size: 14px; color: #666; border-top: 1px solid #eee; padding-top: 20px;">
              If the button above doesn't work, copy and paste this link into your browser:<br>
              <a href="${verifyLink}" style="color: #007bff; word-break: break-all;">Welcome to Study Buddy Match</a>
            </p>
            
            <p style="font-size: 14px; color: #999; margin-top: 20px;">
              If you didn't create an account with us, you can safely ignore this email.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #888;">
            © 2025 Study Buddy Match. All rights reserved.
          </div>
        </div>
      `,
    });

    return { message: 'Đăng ký thành công! Vui lòng kiểm tra email.' };
  }

  // --- 2. VERIFY ---
  async verifyEmail(token: string) {
    const user = await this.usersService.findByVerificationToken(token);
    if (!user) {
      throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã hết hạn');
    }
    await this.usersService.markEmailAsVerified(user.id);
    return { message: 'Xác thực email thành công! Bây giờ bạn có thể đăng nhập.' };
  }

  // --- 3. LOGIN ---
  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) throw new UnauthorizedException('Tài khoản không tồn tại.');

    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingTime = Math.ceil((user.lockUntil.getTime() - new Date().getTime()) / 60000);
      throw new ForbiddenException(`Tài khoản tạm thời bị khóa. Vui lòng thử lại sau ${remainingTime} phút.`);
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('Tài khoản chưa được xác thực. Vui lòng kiểm tra email.');
    }

    const isMatch = await bcrypt.compare(loginDto.password, user.password);
    
    if (!isMatch) {
      const newAttempts = (user.failedLoginAttempts || 0) + 1;
      let newLockUntil = null;

      if (newAttempts >= 5) {
        const lockDate = new Date();
        lockDate.setMinutes(lockDate.getMinutes() + 5);
        newLockUntil = lockDate;
      }

      await this.usersService.updateFailedLogin(user.id, newAttempts, newLockUntil);

      if (newAttempts >= 5) {
        // Mail cảnh báo khóa (Giữ nguyên logic cũ)
        try {
           await this.mailerService.sendMail({
            to: user.email,
            subject: 'Security Alert: Account Locked',
            html: `<p>Your account has been locked for 5 minutes due to multiple failed login attempts.</p>`
           });
        } catch(e) {}
        throw new ForbiddenException('Bạn đã nhập sai quá 5 lần. Tài khoản bị khóa trong 5 phút.');
      } else {
        throw new UnauthorizedException(`Mật khẩu không đúng. Bạn còn ${5 - newAttempts} lần thử.`);
      }
    }

    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      await this.usersService.resetLoginAttempts(user.id);
    }

    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwtService.sign(payload),
      user: { id: user.id, email: user.email, name: user.fullName }
    };
  }

  // --- 4. FORGOT PASS  ---
  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message: 'Nếu email tồn tại, mã xác thực sẽ được gửi đi.' };
    }

    const resetToken = Math.floor(1000 + Math.random() * 9000).toString();
    const expiryDate = new Date();
    expiryDate.setMinutes(expiryDate.getMinutes() + 10); 

    await this.usersService.updateResetToken(email, resetToken, expiryDate);

    // GỬI MAIL RESET PASS 
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Reset Password Request - Study Buddy Match',
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f4f6f8; padding: 20px;">
          <div style="background-color: #000000; padding: 25px; border-top-left-radius: 8px; border-top-right-radius: 8px; text-align: center;">
            <h2 style="color: #f1c40f; margin: 0; font-size: 24px; font-weight: bold;">Study Buddy Match</h2>
          </div>
          
          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333333; line-height: 1.6;">
            <h2 style="margin-top: 0; font-size: 22px; color: #111;">Password Reset Request</h2>
            
            <p style="font-size: 16px; margin-bottom: 20px;">
              We received a request to reset the password for your account. If you made this request, please use the verification code below to proceed.
            </p>
            
            <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border: 2px dashed #333; margin: 30px 0; border-radius: 8px;">
              <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #000;">${resetToken}</span>
            </div>

            <p style="font-size: 14px; color: #555; text-align: center; margin-bottom: 30px;">
              This code will expire in <strong>10 minutes</strong>.
            </p>

            <p style="font-size: 14px; color: #999; border-top: 1px solid #eee; padding-top: 20px;">
              If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #888;">
            © 2025 Study Buddy Match. All rights reserved.
          </div>
        </div>
      `,
    });

    return { message: 'Mã xác thực 4 số đã được gửi vào email của bạn.' };
  }

  // --- 5. RESET PASS ---
  async resetPassword(token: string, newP: string) {
    const user = await this.usersService.findByResetToken(token);
    if (!user) throw new BadRequestException('Mã xác thực sai hoặc hết hạn');
    const newHash = await bcrypt.hash(newP, 10);
    await this.usersService.updatePassword(user.id, newHash);
    return { message: 'Đổi mật khẩu thành công.' };
  }

  // --- 6. LOGOUT ---
  async logout(userId: string) {
    return { message: 'Đăng xuất thành công.' };
  }
}