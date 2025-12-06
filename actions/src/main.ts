import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express'; // <--- Import thêm cái này

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // --- [FIX LỖI UPLOAD ẢNH] ---
  // Tăng giới hạn payload lên 50MB để nhận được chuỗi ảnh Base64
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));
  // -----------------------------

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
  }));
  
  app.enableCors();

  const configService = app.get(ConfigService);
  // Đảm bảo PORT là 3000 (hoặc port bạn đang dùng)
  const port = configService.get<number>('PORT') || 3000;

  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();