import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { json, urlencoded } from 'express';

// 👉 THÊM 2 DÒNG NÀY (Để cấu hình thư mục ảnh)
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

// Import các bộ lọc lỗi (Exception Filters) từ bản V1
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  // 👉 SỬA DÒNG NÀY: Thêm <NestExpressApplication> để dùng được tính năng static assets
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 1. [V2] Tăng giới hạn payload để upload ảnh Base64 (50MB)
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  // 2. [V1+V2] Cấu hình CORS
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:8888'], // Thêm domain frontend cho chắc chắn
    credentials: true,
  });

  // 3. [V1+V2] Validation Pipe (Kiểm tra dữ liệu đầu vào)
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true, 
  }));

  // 👉 THÊM ĐOẠN NÀY ĐỂ PUBLIC THƯ MỤC UPLOADS
  // Giúp link http://localhost:3000/uploads/ten-anh.jpg hoạt động
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });

  // 4. [V1] Global Exception Filters
  // app.useGlobalFilters(
  //  new PrismaExceptionFilter(),
  //  new HttpExceptionFilter(),
  //  new AllExceptionsFilter(),
  // );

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
  SwaggerModule.setup('docs', app, document); 

  // 6. [V2] Cấu hình Port
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 8888; 

  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📄 Swagger Docs is available at: http://localhost:${port}/docs`);
}
bootstrap();