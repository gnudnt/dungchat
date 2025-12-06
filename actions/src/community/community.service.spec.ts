// src/community/community.service.spec.ts

import { Test, TestingModule } from '@nestjs/testing';
import { CommunityService } from './community.service';
import { PrismaService } from '../prisma/prisma.service'; // Import service cần mock

// Tạo một mock (giả lập) cho PrismaService
const mockPrismaService = {
  // Bạn có thể thêm các phương thức Prisma mà service của bạn gọi (ví dụ: .findUnique, .create) vào đây
  connectionRequest: {
    create: jest.fn(),
    update: jest.fn(),
  },
  friendship: {
    createMany: jest.fn(),
  },
  // ... các model khác
};

describe('CommunityService', () => {
  let service: CommunityService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunityService,
        // Cung cấp MockPrismaService thay vì PrismaService thực tế
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CommunityService>(CommunityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // TODO: Thêm các test case cụ thể cho sendConnectionRequest và handleConnectionRequest
});