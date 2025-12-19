import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateResourceDto } from './dto/create-resource.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ResourceService {
    constructor(private readonly prisma: PrismaService) { }

    async create(userId: string, createResourceDto: CreateResourceDto) {
        return this.prisma.resource.create({
            data: {
                userId,
                title: createResourceDto.title,
                description: createResourceDto.description,
                subject: createResourceDto.subject,
                fileName: createResourceDto.fileName,
                fileUrl: createResourceDto.fileUrl,
                fileType: createResourceDto.fileType,
                fileSize: createResourceDto.fileSize,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        email: true,
                        profile: {
                            select: {
                                username: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async findAll() {
        return this.prisma.resource.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                author: {
                    select: {
                        id: true,
                        email: true,
                        profile: {
                            select: {
                                username: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async findOne(id: string) {
        return this.prisma.resource.findUnique({
            where: { id },
            include: {
                author: {
                    select: {
                        id: true,
                        email: true,
                        profile: {
                            select: {
                                username: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async remove(id: string) {
        // 1. Get resource to find the file path
        const resource = await this.prisma.resource.findUnique({
            where: { id },
            select: { fileUrl: true },
        });

        if (!resource) {
            throw new Error('Resource not found');
        }

        // 2. Delete physical file if exists
        if (resource.fileUrl) {
            try {
                // fileUrl is like "/uploads/filename.pdf"
                const fileName = path.basename(resource.fileUrl);
                const filePath = path.join(process.cwd(), 'uploads', fileName);

                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`Deleted file: ${filePath}`);
                }
            } catch (error) {
                console.error('Error deleting file:', error);
                // Continue with database deletion even if file deletion fails
            }
        }

        // 3. Delete database record
        return this.prisma.resource.delete({
            where: { id },
        });
    }

    async getDemoUserId(): Promise<string> {

        const user = await this.prisma.user.findFirst({
            select: { id: true },
        });

        if (!user) {
            throw new Error('No users found in database. Please create a user first.');
        }

        return user.id;
    }
}
