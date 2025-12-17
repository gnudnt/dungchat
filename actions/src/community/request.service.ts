import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateConnectionRequestDto } from './dto/create-connection-request.dto';

@Injectable()
export class RequestService {
  constructor(private readonly prisma: PrismaService) { }

  async sendConnectionRequest(createRequestDto: CreateConnectionRequestDto) {
    // Validate postId exists
    const post = await this.prisma.communityPost.findUnique({
      where: { id: createRequestDto.postId },
    });

    if (!post) {
      throw new BadRequestException('Post not found');
    }

    const existingRequest = await this.prisma.connectionRequest.findFirst({
      where: {
        OR: [
          { fromUserId: createRequestDto.fromUserId, toUserId: createRequestDto.toUserId },
          { fromUserId: createRequestDto.toUserId, toUserId: createRequestDto.fromUserId }
        ],
        status: 'PENDING'
      }
    });

    if (existingRequest) {
      throw new BadRequestException('Connection request already exists');
    }

    return this.prisma.connectionRequest.create({
      data: {
        postId: createRequestDto.postId,
        fromUserId: createRequestDto.fromUserId,
        toUserId: createRequestDto.toUserId,
        message: createRequestDto.message,
        status: 'PENDING'
      },
      include: {
        fromUser: true,
        toUser: true,
        post: true
      }
    });
  }

  async handleConnectionRequest(requestId: string, status: 'ACCEPTED' | 'REJECTED') {
    const request = await this.prisma.connectionRequest.findUnique({
      where: { requestId: requestId }
    });

    if (!request) {
      throw new NotFoundException(`Connection request #${requestId} not found`);
    }

    if (request.status !== 'PENDING') {
      throw new BadRequestException('Request has already been processed');
    }

    return this.prisma.connectionRequest.update({
      where: { requestId: requestId },
      data: {
        status,
        acceptedAt: status === 'ACCEPTED' ? new Date() : null
      },
      include: {
        fromUser: true,
        toUser: true,
        post: true
      }
    });
  }

  async findAllRequests() {
    return this.prisma.connectionRequest.findMany({
      include: {
        fromUser: true,
        toUser: true,
        post: true
      }
    });
  }

  async findRequestById(requestId: string) {
    const request = await this.prisma.connectionRequest.findUnique({
      where: { requestId: requestId },
      include: {
        fromUser: true,
        toUser: true,
        post: true
      }
    });

    if (!request) {
      throw new NotFoundException(`Connection request #${requestId} not found`);
    }

    // return request;
  }

  async findRequestsByUserId(userId: string) {
    return this.prisma.connectionRequest.findMany({
      where: {
        OR: [
          { fromUserId: userId },
          { toUserId: userId }
        ]
      },
      include: {
        fromUser: true,
        toUser: true,
        post: true
      }
    });
  }
}