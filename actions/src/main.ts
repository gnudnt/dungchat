import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Kích hoạt Validation toàn cục (cho DTO)
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // Tự động loại bỏ các field thừa không có trong DTO
  }));
  
  // Bật CORS (để Frontend gọi được API)
  app.enableCors();

  // Lấy PORT từ config
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3000;

  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();