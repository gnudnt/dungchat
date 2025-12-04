import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      // Lấy token từ Header "Authorization: Bearer <token>"
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // Nếu token hết hạn -> Tự động lỗi 401
      secretOrKey: configService.get<string>('JWT_SECRET'), // Lấy secret từ .env
    });
  }

  // Hàm này chạy sau khi token verify thành công
  async validate(payload: any) {
    // Trả về thông tin user vào biến req.user
    return { userId: payload.sub, email: payload.email };
  }
}