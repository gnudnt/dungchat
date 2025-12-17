import { IsUUID, IsNotEmpty, IsString, IsOptional, IsEnum } from 'class-validator';

// DTO cho CommunityPost theo Prisma schema
export class CreateCommunityDto {
    @IsUUID()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    content: string;

    @IsUUID()
    @IsOptional()
    adminId?: string;

    @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
    @IsOptional()
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}
