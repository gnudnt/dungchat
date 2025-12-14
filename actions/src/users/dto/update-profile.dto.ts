import { IsString, IsOptional, IsNumber, IsArray } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdateProfileDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsString() school?: string;
  @IsOptional() @IsString() major?: string;
  @IsOptional() @IsString() bio?: string;
  @IsOptional() @IsString() gender?: string;
  @IsOptional() @IsString() gradeLevel?: string;

  // 👉 SỬA: Xóa age, thêm birthday (nhận chuỗi "YYYY-MM-DD")
  @IsOptional() 
  @IsString() 
  birthday?: string;

  // Nhận mảng môn học (Frontend gửi ["Math", "IT"])
  @IsOptional() 
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.includes(',') ? value.split(',').map(s => s.trim()) : [value];
    }
    return value;
  })
  @IsArray() 
  @IsString({ each: true }) 
  subjects?: string[];

  @IsOptional() 
  @Transform(({ value }) => typeof value === 'string' ? [value] : value)
  @IsArray() 
  @IsString({ each: true })
  studyStyle?: string[];

  @IsOptional() 
  @Transform(({ value }) => typeof value === 'string' ? [value] : value)
  @IsArray() 
  @IsString({ each: true })
  learningGoals?: string[];

  // Lịch học (JSON object { days: [], time: [] })
  @IsOptional() studySchedule?: any; 

  @IsOptional() @IsString() recentAchievement?: string;
  @IsOptional() @IsString() achievement?: string;
  @IsOptional() @IsString() avatar?: string;
  @IsOptional() @IsString() avatarUrl?: string;
}