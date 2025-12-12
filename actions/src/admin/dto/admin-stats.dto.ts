import { ApiProperty } from '@nestjs/swagger';

export class AdminStatsDto {
  @ApiProperty({ description: 'Total pending reports' })
  pendingReports: number;

  @ApiProperty({ description: 'Total resolved reports' })
  resolvedReports: number;

  @ApiProperty({ description: 'Total violations detected today' })
  violationsToday: number;

  @ApiProperty({ description: 'Total active users' })
  activeUsers: number;

  @ApiProperty({ description: 'Reports by type' })
  reportsByType: Record<string, number>;

  @ApiProperty({ description: 'Reports by status' })
  reportsByStatus: Record<string, number>;
}

