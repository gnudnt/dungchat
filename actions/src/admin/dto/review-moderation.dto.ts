import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNotEmpty } from 'class-validator';

export enum ModerationAction {
  WARN = 'WARN',
  BAN = 'BAN',
  MUTE = 'MUTE',
  DELETE_CONTENT = 'DELETE_CONTENT',
  NONE = 'NONE',
}

export class ReviewModerationDto {
  @ApiProperty({
    description: 'Action to take on the moderation',
    enum: ModerationAction,
    example: ModerationAction.WARN,
  })
  @IsEnum(ModerationAction)
  @IsNotEmpty()
  action: ModerationAction;

  @ApiProperty({
    description: 'Optional note for the review',
    example: 'Content violates community guidelines',
    required: false,
  })
  @IsString()
  @IsOptional()
  note?: string;
}

