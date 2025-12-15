import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { MailerService } from '@nestjs-modules/mailer';
import { v4 as uuidv4 } from 'uuid';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RoleName } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private mailerService: MailerService,
    private prisma: PrismaService,
  ) { }

  // ==============================
  // 1. ĐĂNG KÝ (REGISTER)
  // ==============================
  async register(registerDto: RegisterDto) {
    // 1. Check email
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) throw new BadRequestException('Email đã tồn tại');

    // 2. Check Role
    const roleUser = await this.prisma.role.findFirst({ where: { name: "USER" } });
    if (!roleUser) throw new BadRequestException('Lỗi hệ thống: Chưa có Role USER');

    // 3. Hash Pass
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // 4. Create User
    const newUser = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        password: hashedPassword,
        isActive: true,
        roleId: roleUser.id,
        profile: {
          create: {
            username: registerDto.fullName || registerDto.email.split('@')[0],
            usernameCode: `u${Date.now()}`,
            //birthday: new Date(2000, 0, 1),
            tagLevel: { connectOrCreate: { where: { code: 'Unknown' }, create: { code: 'Unknown', name: 'Unknown' } } },
            tagSubject: { connectOrCreate: { where: { code: 'General' }, create: { code: 'General', name: 'General' } } }
          }
        }
      },
      include: { profile: true }
    }) as any;
    console.log("user", newUser)
    // 5. Create Token & Send Mail
    const verificationToken = uuidv4();
    console.log("verificationToken", verificationToken)
    await this.usersService.createVerifyCode(existingUser.id, verificationToken, 'REGISTER');

    const verifyLink = `http://localhost:3001/verify-email?token=${verificationToken}`;
    console.log("verifyLink", verifyLink)
    const fullName = registerDto.fullName || newUser.profile?.username || 'Student';
    console.log("fullName", fullName)
    // 👉 EMAIL GIAO DIỆN ĐEN - VÀNG (Chuẩn ảnh 1)
    await this.mailerService.sendMail({
      to: existingUser.email,
      subject: 'Verify your email for Study Buddy Match',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f9f9f9; padding: 20px;">
          <div style="background-color: #000000; padding: 20px; text-align: center; border-top-left-radius: 8px; border-top-right-radius: 8px;">
            <h2 style="color: #f1c40f; margin: 0; font-weight: bold;">Study Buddy Match</h2>
          </div>

          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333;">
            <h2 style="margin-top: 0; color: #000;">Hello ${fullName}! 👋</h2>

            <p style="color: #555; line-height: 1.6;">
              Thank you for joining <strong>Study Buddy Match</strong>. We are excited to have you on board! You are just one step away from finding your perfect study partner.
            </p>

            <p style="color: #555; line-height: 1.6;">
              To ensure the security of your account and access all features, please verify your email address by clicking the button below:
            </p>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${verifyLink}" style="background-color: #f1c40f; color: #000000; text-decoration: none; padding: 15px 30px; font-weight: bold; border-radius: 5px; display: inline-block; font-size: 16px;">
                Verify My Email
              </a>
            </div>

            <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 20px; font-size: 14px; color: #777;">
              <p>If the button above doesn't work, please click here:<br>
              <a href="${verifyLink}" style="color: #007bff; text-decoration: none;">Welcome to Study Buddy Match</a></p>

              <p style="margin-top: 20px; font-size: 12px; color: #999;">
                If you didn't create an account with Study Buddy Match, you can safely ignore this email.
              </p>
            </div>
          </div>

          <div style="text-align: center; margin-top: 20px; color: #888; font-size: 12px;">
            &copy; ${new Date().getFullYear()} Study Buddy Match Inc. All rights reserved.<br>
            Sent with ❤️ for better learning.
          </div>
        </div>
      `,
    });

    return { message: 'Đăng ký thành công! Vui lòng kiểm tra email.' };
  }

  // ==============================
  // 2. VERIFY
  // ==============================
  async verifyEmail(token: string) {
    const record = await this.usersService.findValidVerifyCode(token, 'REGISTER');
    if (!record) throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã hết hạn');

    await this.usersService.markEmailAsVerified(record.userId, record.id);
    return { message: 'Xác thực email thành công! Bây giờ bạn có thể đăng nhập.' };
  }

  // ==============================
  // 3. LOGIN (ĐÃ CẬP NHẬT LOGIC KHÓA 5 PHÚT)
  // ==============================
  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email) as any;
    if (!user) throw new UnauthorizedException('Tài khoản không tồn tại.');

    // 1. KIỂM TRA TÀI KHOẢN CÓ ĐANG BỊ KHÓA KHÔNG?
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingTime = Math.ceil((user.lockUntil.getTime() - new Date().getTime()) / 1000 / 60);
      throw new UnauthorizedException(`Tài khoản tạm thời bị khóa. Vui lòng thử lại sau ${remainingTime} phút.`);
    }

    // 2. KIỂM TRA XÁC THỰC EMAIL
    if (!user.emailVerifiedAt) throw new UnauthorizedException('Tài khoản chưa được xác thực.');

    // 3. KIỂM TRA MẬT KHẨU
    const isMatch = await bcrypt.compare(loginDto.password, user.password);

    // --- NẾU MẬT KHẨU SAI ---
    if (!isMatch) {
      const newAttempts = (user.failedLoginAttempts || 0) + 1;

      // Nếu sai đủ 5 lần -> Khóa 5 phút
      if (newAttempts >= 5) {
        const lockTime = new Date();
        lockTime.setMinutes(lockTime.getMinutes() + 5); // Cộng thêm 5 phút

        await this.usersService.updateFailedLogin(user.id, newAttempts, lockTime);
        throw new UnauthorizedException('Bạn đã nhập sai quá 5 lần. Tài khoản bị khóa 5 phút.');
      }
      // Nếu chưa đủ 5 lần -> Thông báo số lần còn lại
      else {
        await this.usersService.updateFailedLogin(user.id, newAttempts, null);
        throw new UnauthorizedException(`Mật khẩu không đúng. Bạn còn ${5 - newAttempts} lần thử.`);
      }
    }

    // --- NẾU MẬT KHẨU ĐÚNG ---
    // Reset số lần sai về 0 và xóa thời gian khóa (nếu có)
    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      await this.usersService.resetLoginAttempts(user.id);
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role?.name || 'USER'
    };

    const displayName = user.profile?.username || user.email.split('@')[0];

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: displayName,
        avatar: user.profile?.avatarUrl,
        hasProfile: !!user.profile
      }
    };
  }

  // ==============================
  // 4. FORGOT PASSWORD
  // ==============================
  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return { message: 'Nếu email tồn tại, mã xác thực sẽ được gửi đi.' };

    const resetToken = Math.floor(1000 + Math.random() * 9000).toString();
    const expiryDate = new Date();
    expiryDate.setMinutes(expiryDate.getMinutes() + 10);

    await this.usersService.updateResetToken(email, resetToken, expiryDate);

    // 👉 EMAIL GIAO DIỆN ĐEN - VÀNG + KHUNG NÉT ĐỨT (Chuẩn ảnh 2)
    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f9f9f9; padding: 20px;">
          <div style="background-color: #000000; padding: 20px; text-align: center; border-top-left-radius: 8px; border-top-right-radius: 8px;">
            <h2 style="color: #f1c40f; margin: 0; font-weight: bold;">Study Buddy Match</h2>
          </div>
          
          <div style="background-color: #ffffff; padding: 40px; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; color: #333;">
            <h2 style="margin-top: 0; color: #000;">Password Reset Request</h2>
            
            <p style="color: #555; line-height: 1.6;">
              We received a request to reset the password for your account. If you made this request, please use the verification code below:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="display: inline-block; border: 2px dashed #333; padding: 15px 50px; border-radius: 8px; background-color: #fafafa;">
                <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #000;">${resetToken}</span>
              </div>
            </div>

            <p style="text-align: center; color: #e74c3c; font-weight: bold; font-size: 14px;">
              This code will expire in 10 minutes.
            </p>
            
            <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 20px; font-size: 13px; color: #777;">
              <p>If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 20px; color: #888; font-size: 12px;">
            &copy; ${new Date().getFullYear()} Study Buddy Match Inc. All rights reserved.
          </div>
        </div>
      `,
    });

    return { message: 'Mã xác thực 4 số đã được gửi vào email của bạn.' };
  }

  // ==============================
  // 5. CÁC HÀM KHÁC
  // ==============================
  async resetPassword(token: string, newP: string) {
    const user = await this.usersService.findByResetToken(token);
    if (!user) throw new BadRequestException('Mã xác thực sai hoặc hết hạn');
    const newHash = await bcrypt.hash(newP, 10);
    await this.usersService.updatePassword(user.id, newHash);
    return { message: 'Đổi mật khẩu thành công.' };
  }

  async logout(userId: string) {
    return { message: 'Đăng xuất thành công.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findOne(userId);
    if (!user) throw new UnauthorizedException('User không tồn tại');
    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersService.updatePassword(userId, newHash);
    return { message: 'Đổi mật khẩu thành công!' };
  }
}