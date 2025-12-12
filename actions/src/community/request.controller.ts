import { Controller, Post, Param, Patch, Body, ParseIntPipe, Get } from '@nestjs/common';
import { RequestService } from './request.service';
import { CreateConnectionRequestDto } from './dto/create-connection-request.dto';

@Controller('community/request')
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @Post()
  async sendRequest(@Body() createRequestDto: CreateConnectionRequestDto) {
    return this.requestService.sendConnectionRequest(
      createRequestDto.senderId,
      createRequestDto.receiverId,
    );
  }

  @Patch(':id/accept')
  async acceptRequest(@Param('id', ParseIntPipe) requestId: number) {
    return this.requestService.handleConnectionRequest(requestId, 'ACCEPTED');
  }

  @Patch(':id/reject')
  async rejectRequest(@Param('id', ParseIntPipe) requestId: number) {
    return this.requestService.handleConnectionRequest(requestId, 'REJECTED');
  }

  @Get()
  async findAll() {
    return this.requestService.findAllRequests();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.requestService.findRequestById(id);
  }
}