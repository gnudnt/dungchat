import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { json, urlencoded } from 'express';

// Import các bộ lọc lỗi (Exception Filters) từ bản V1
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. [V2] Tăng giới hạn payload để upload ảnh Base64 (50MB)
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  // 2. [V1+V2] Cấu hình CORS
  app.enableCors();

  // 3. [V1+V2] Validation Pipe (Kiểm tra dữ liệu đầu vào)
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true, // Tự động chuyển đổi kiểu dữ liệu (V1 có, V2 thiếu -> Nên thêm)
  }));

  // 4. [V1] Global Exception Filters (Xử lý lỗi tập trung)
  // Nếu bạn chưa có các file filter này thì hãy comment tạm lại để tránh lỗi run
///  app.useGlobalFilters(
///    new PrismaExceptionFilter(), // Ưu tiên 1: Lỗi Database
///    new HttpExceptionFilter(),   // Ưu tiên 2: Lỗi HTTP
///    new AllExceptionsFilter(),   // Ưu tiên 3: Lỗi còn lại
///  );

  // 5. [V1] Cấu hình Swagger chi tiết
  const config = new DocumentBuilder()
    .setTitle('Study Buddy Match API')
    .setDescription(
      `
      API Documentation for Study Buddy Match application.
      - Authentication: Bearer token (JWT)
      - Image Upload: Base64 string (Max 50MB)
      `,
    )
    .setVersion('1.0')
    .addBearerAuth({
      name: 'authorization',
      in: 'header',
      description: 'JWT Token (Bearer ...)',
      type: 'apiKey',
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document); // Đường dẫn docs: /docs

  // 6. [V2] Cấu hình Port
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3000; // Ưu tiên lấy từ .env

  await app.listen(port);
  
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger Docs is available at: http://localhost:${port}/docs`);
}
bootstrap();