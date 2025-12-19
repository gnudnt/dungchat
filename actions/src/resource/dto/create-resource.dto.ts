import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateResourceDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    subject?: string;

    @IsString()
    @IsOptional()
    fileName?: string;

    @IsString()
    @IsOptional()
    fileUrl?: string;

    @IsString()
    @IsOptional()
    fileType?: string;

    @IsString()
    @IsOptional()
    fileSize?: string;
}
