import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  // Enable global validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Global exception filters
  app.useGlobalFilters(
    new PrismaExceptionFilter(), // 1. Bắt lỗi Prisma (Database) trước tiên
    new HttpExceptionFilter(),   // 2. Bắt lỗi HTTP (400, 401, 403...)
    new AllExceptionsFilter(),   // 3. Bắt tất cả lỗi còn lại (Lỗi hệ thống/Code crash)
  );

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
  await app.listen(8888);
}
bootstrap();