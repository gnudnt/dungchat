import { Controller, Get, Post, Body, Param, Delete, ParseUUIDPipe } from '@nestjs/common';
import { ResourceService } from './resource.service';
import { CreateResourceDto } from './dto/create-resource.dto';

@Controller('resource')
export class ResourceController {
    constructor(private readonly resourceService: ResourceService) { }

    @Post()
    async create(@Body() createResourceDto: CreateResourceDto) {
        // TODO: Get userId from JWT auth token
        // For now, using the first user in database as demo
        const userId = await this.resourceService.getDemoUserId();
        return this.resourceService.create(userId, createResourceDto);
    }



    @Get()
    findAll() {
        return this.resourceService.findAll();
    }

    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.resourceService.findOne(id);
    }

    @Delete(':id')
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.resourceService.remove(id);
    }
}
