import { IsString, IsOptional, IsNumber, IsArray, IsObject } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  school?: string;

  @IsOptional()
  @IsNumber()
  age?: number;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  gradeLevel?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsArray()
  subjects?: string[];

  @IsOptional()
  @IsObject()
  studySchedule?: any;

  @IsOptional()
  @IsString()
  studyStyle?: string;

  @IsOptional()
  @IsArray()
  learningGoals?: string[];

  @IsOptional()
  @IsString()
  recentAchievement?: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}