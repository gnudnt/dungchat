import { IsUUID, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateConnectionRequestDto {
  @IsUUID()
  @IsNotEmpty()
  postId: string;

  @IsUUID()
  @IsNotEmpty()
  fromUserId: string;

  @IsUUID()
  @IsNotEmpty()
  toUserId: string;

  @IsString()
  @IsOptional()
  message?: string;
}