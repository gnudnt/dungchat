import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      // Quan trọng: Dòng này bảo Server tìm Token ở Header "Authorization: Bearer ..."
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'secretKeyCuaBan', // Fallback nếu .env lỗi
    });
  }

  async validate(payload: any) {
    // Payload là thông tin đã giải mã từ Token
    return { userId: payload.sub, email: payload.email };
  }
}