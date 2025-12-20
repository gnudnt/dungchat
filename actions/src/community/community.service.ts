import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreatePostDto } from './dto/create-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CommunityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) { }

  /**
   * Create a new post with optional file attachments
   */
  async createPost(userId: string, content: string, files?: Express.Multer.File[]) {
    // Upload files first if any
    const uploadedFiles = [];
    if (files && files.length > 0) {
      for (const file of files) {
        const fileUrl = await this.uploadService.upload(file);

        // Truncate fields to match schema constraints
        uploadedFiles.push({
          fileName: file.originalname?.substring(0, 255),
          fileUrl: fileUrl?.substring(0, 500),
          fileType: file.mimetype?.substring(0, 50),
          fileSize: file.size.toString().substring(0, 50),
        });
      }
    }

    // Truncate content to match schema (assuming TEXT field, but being safe)
    const truncatedContent = content?.substring(0, 10000);

    // Create post with attachments
    const post = await this.prisma.communityPost.create({
      data: {
        userId,
        content: truncatedContent,
        status: 'PUBLISHED',
        postAttachments: {
          create: uploadedFiles,
        },
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                username: true,
                bio: true,
              },
            },
          },
        },
        postAttachments: true,
        comments: {
          where: {
            isDeleted: false,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    username: true,
                    bio: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return post;
  }

  /**
   * Get all posts with comments and attachments
   */
  async findAllPosts() {
    return this.prisma.communityPost.findMany({
      where: {
        status: 'PUBLISHED',
      },
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                bio: true,
              },
            },
          },
        },
        postAttachments: true,
        comments: {
          where: {
            isDeleted: false,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    username: true,
                    bio: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  /**
   * Get single post by ID
   */
  async findOnePost(id: string) {
    const post = await this.prisma.communityPost.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                username: true,
                bio: true,
              },
            },
          },
        },
        postAttachments: true,
        comments: {
          where: {
            isDeleted: false,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    username: true,
                    bio: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return post;
  }

  /**
   * Update a post (only by author)
   */
  async updatePost(userId: string, postId: string, content: string) {
    // Check if post exists and user is the author
    const post = await this.prisma.communityPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (post.userId !== userId) {
      throw new ForbiddenException('You can only edit your own posts');
    }

    // Update the post
    const updatedPost = await this.prisma.communityPost.update({
      where: { id: postId },
      data: { content },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                username: true,
                bio: true,
              },
            },
          },
        },
        postAttachments: true,
        comments: {
          where: {
            isDeleted: false,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    username: true,
                    bio: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return updatedPost;
  }

  /**
   * Add a comment to a post (with optional file attachment)
   */
  async addComment(
    userId: string,
    postId: string,
    dto: CreateCommentDto,
    file?: Express.Multer.File,
  ) {
    // Check if post exists
    const post = await this.prisma.communityPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    // Upload file if provided
    let fileData = null;
    if (file) {
      const fileUrl = await this.uploadService.upload(file);
      fileData = {
        fileName: file.originalname,
        fileUrl: fileUrl,
        fileType: file.mimetype,
        fileSize: file.size.toString(),
      };
    }

    // Create comment
    const comment = await this.prisma.comment.create({
      data: {
        userId,
        postId,
        content: dto.content,
        ...fileData,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                username: true,
                bio: true,
              },
            },
          },
        },
      },
    });

    return comment;
  }


  async removePost(userId: string, postId: string) {
    const post = await this.prisma.communityPost.findUnique({
      where: { id: postId },
      include: {
        postAttachments: true,
        comments: true,
      },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (post.userId !== userId) {
      throw new ForbiddenException('You can only delete your own posts');
    }


    for (const attachment of post.postAttachments) {
      await this.deletePhysicalFile(attachment.fileUrl);
    }


    for (const comment of post.comments) {
      if (comment.fileUrl) {
        await this.deletePhysicalFile(comment.fileUrl);
      }
    }


    await this.prisma.communityPost.delete({
      where: { id: postId },
    });

    return { message: 'Post deleted successfully' };
  }


  async removeComment(userId: string, commentId: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only delete your own comments');
    }


    if (comment.fileUrl) {
      await this.deletePhysicalFile(comment.fileUrl);
    }

    await this.prisma.comment.update({
      where: { id: commentId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return { message: 'Comment deleted successfully' };
  }

  /**
   * Delete physical file from uploads folder
   */
  private async deletePhysicalFile(fileUrl: string) {
    try {
      const fileName = path.basename(fileUrl);
      const filePath = path.join(process.cwd(), 'uploads', fileName);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted file: ${filePath}`);
      }
    } catch (error) {
      console.error('Error deleting file:', error);

    }
  }
}

