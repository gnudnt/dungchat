import { Injectable } from '@nestjs/common';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class CommunityService {

  constructor(private readonly prisma: PrismaService) { }


  create(createCommunityDto: CreateCommunityDto) {
    return 'This action adds a new community';
  }

  findAll() {
    return this.prisma.communityPost.findMany({});
  }

  findOne(id: string) {
    return `This action returns a #${id} community`;
  }

  update(id: string, updateCommunityDto: UpdateCommunityDto) {
    return `This action updates a #${id} community`;
  }

  remove(id: string) {
    return `This action removes a #${id} community`;
  }
}
