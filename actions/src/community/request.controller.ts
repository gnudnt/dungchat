import {
    Controller,
    Post,
    Param,
    Patch,
    Body,
    ParseIntPipe,
  } from '@nestjs/common';
  import { CommunityService } from './community.service';
  import { CreateConnectionRequestDto } from './dto/create-connection-request.dto';
  
  @Controller('community/request')
  export class RequestController {
    constructor(private readonly communityService: CommunityService) {}
  
  
    @Post()
    async sendRequest(@Body() createRequestDto: CreateConnectionRequestDto) {
      return this.communityService.sendConnectionRequest(
        createRequestDto.senderId,
        createRequestDto.receiverId,
      );
    }
  

    @Patch(':id/accept')
    async acceptRequest(@Param('id', ParseIntPipe) requestId: number) {
      return this.communityService.handleConnectionRequest(requestId, 'ACCEPTED');
    }
  
 
    @Patch(':id/reject')
    async rejectRequest(@Param('id', ParseIntPipe) requestId: number) {
      return this.communityService.handleConnectionRequest(requestId, 'REJECTED');
    }
  }