import {
  Controller, Get, Post, Delete, Patch, Body, Param, Request,
  UseGuards, UseInterceptors, UploadedFiles, BadRequestException
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CommunityService } from './community.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';

@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) { }

  // Create post with multiple files
  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FilesInterceptor('files', 10)) // Max 10 files
  async createPost(
    @Request() req,
    @Body() dto: CreatePostDto,
    @UploadedFiles() files?: Express.Multer.File[]
  ) {
    const userId = req.user.userId; // From JWT

    // Validate total file size <= 10MB
    if (files && files.length > 0) {
      const totalSize = files.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > 10 * 1024 * 1024) {
        throw new BadRequestException('Total file size exceeds 10MB');
      }
    }

    return this.communityService.createPost(userId, dto.content, files);
  }

  // Get all posts with comments
  @Get()
  findAll() {
    return this.communityService.findAllPosts();
  }

  // Get single post
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.communityService.findOnePost(id);
  }

  // Update post (author only)
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  updatePost(
    @Request() req,
    @Param('id') postId: string,
    @Body() dto: UpdatePostDto
  ) {
    const userId = req.user.userId;
    return this.communityService.updatePost(userId, postId, dto.content);
  }

  // Add comment (with optional file)
  @Post(':id/comment')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FilesInterceptor('file', 1))
  async addComment(
    @Request() req,
    @Param('id') postId: string,
    @Body() dto: CreateCommentDto,
    @UploadedFiles() files?: Express.Multer.File[]
  ) {
    const userId = req.user.userId;
    const file = files?.[0];
    return this.communityService.addComment(userId, postId, dto, file);
  }

  // Delete post
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  removePost(@Request() req, @Param('id') postId: string) {
    const userId = req.user.userId;
    return this.communityService.removePost(userId, postId);
  }

  // Delete comment
  @Delete('comment/:id')
  @UseGuards(JwtAuthGuard)
  removeComment(@Request() req, @Param('id') commentId: string) {
    const userId = req.user.userId;
    return this.communityService.removeComment(userId, commentId);
  }
}
