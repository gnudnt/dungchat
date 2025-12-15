import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateConnectionRequestDto } from './dto/create-connection-request.dto';

@Injectable()
export class RequestService {
  constructor(private readonly prisma: PrismaService) {}

  async sendConnectionRequest(senderId: number, receiverId: number) {
    // const existingRequest = await this.prisma.connectionRequest.findFirst({
    //   where: {
    //     OR: [
    //       { senderId, receiverId },
    //       { senderId: receiverId, receiverId: senderId }
    //     ],
    //     status: 'PENDING'
    //   }
    // });

    // if (existingRequest) {
    //   throw new BadRequestException('Connection request already exists');
    // }


    // return this.prisma.connectionRequest.create({
    //   data: {
    //     senderId,
    //     receiverId,
    //     status: 'PENDING'
    //   },
    //   include: {
    //     from: true,
    //     to: true
    //   }
    // });
  }

  async handleConnectionRequest(requestId: number, status: 'ACCEPTED' | 'REJECTED') {
    // const request = await this.prisma.connectionRequest.findUnique({
    //   where: { id: requestId }
    // });

    // if (!request) {
    //   throw new NotFoundException(`Connection request #${requestId} not found`);
    // }

    // if (request.status !== 'PENDING') {
    //   throw new BadRequestException('Request has already been processed');
    // }

   
    // return this.prisma.connectionRequest.update({
    //   where: { id: requestId },
    //   data: { status },
    //   include: {
    //     sender: true,
    //     receiver: true
    //   }
    // });
  }

  async findAllRequests() {
    // return this.prisma.connectionRequest.findMany({
    //   include: {
    //     sender: true,
    //     receiver: true
    //   }
    // });
  }

  async findRequestById(id: number) {
    // const request = await this.prisma.connectionRequest.findUnique({
    //   where: { id },
    //   include: {
    //     sender: true,
    //     receiver: true
    //   }
    // });

    // if (!request) {
    //   throw new NotFoundException(`Connection request #${id} not found`);
    // }

    // return request;
  }

  async findRequestsByUserId(userId: number) {
    // return this.prisma.connectionRequest.findMany({
    //   where: {
    //     OR: [
    //       { senderId: userId },
    //       { receiverId: userId }
    //     ]
    //   },
    //   include: {
    //     sender: true,
    //     receiver: true
    //   }
    // });
  }
}