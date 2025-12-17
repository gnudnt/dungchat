import { Controller, Post, Param, Patch, Body, ParseUUIDPipe, Get } from '@nestjs/common';
import { RequestService } from './request.service';
import { CreateConnectionRequestDto } from './dto/create-connection-request.dto';

@Controller('community/request')
export class RequestController {
  constructor(private readonly requestService: RequestService) { }

  @Post()
  async sendRequest(@Body() createRequestDto: CreateConnectionRequestDto) {
    return this.requestService.sendConnectionRequest(createRequestDto);
  }

  @Patch(':id/accept')
  async acceptRequest(@Param('id', ParseUUIDPipe) requestId: string) {
    return this.requestService.handleConnectionRequest(requestId, 'ACCEPTED');
  }

  @Patch(':id/reject')
  async rejectRequest(@Param('id', ParseUUIDPipe) requestId: string) {
    return this.requestService.handleConnectionRequest(requestId, 'REJECTED');
  }

  @Get()
  async findAll() {
    return this.requestService.findAllRequests();
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) requestId: string) {
    return this.requestService.findRequestById(requestId);
  }

  @Get('user/:userId')
  async findByUserId(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.requestService.findRequestsByUserId(userId);
  }
}