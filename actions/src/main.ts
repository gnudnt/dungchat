import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { json, urlencoded } from 'express';

// 👉 THÊM 2 DÒNG NÀY (Để cấu hình thư mục ảnh)
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

// Import các bộ lọc lỗi (Exception Filters) từ bản V1
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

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

  // Enable global validation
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
  //   new PrismaExceptionFilter(),
  //   new HttpExceptionFilter(),
  //   new AllExceptionsFilter(),
  // );

  // Use DocumentBuilder to create a new Swagger document configuration
  const config = new DocumentBuilder()
    .setTitle('Staff APIs')
    .setDescription(
      `
    - Authentication: Bearer token
    - Pagination: /endpoint?take=50&page=2
    - Filter: ?filters={"status":"done","from":"2024-06-09T07:04:02.381Z","to":"2024-06-10T18:33:36.760Z"}
    `,
    )
    .setVersion('0.1')
    .addBearerAuth({
      name: 'authorization',
      in: 'header',
      description: 'Authentication token',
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