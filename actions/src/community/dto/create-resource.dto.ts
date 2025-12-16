import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateResourceDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsString()
    @IsOptional()
    subject?: string;

    @IsString()
    @IsOptional()
    size?: string;

    @IsString()
    @IsOptional()
    type?: string;

    @IsString()
    @IsNotEmpty()
    url: string;
}
