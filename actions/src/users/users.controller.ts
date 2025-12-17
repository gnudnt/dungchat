import { Controller, Get, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '@nestjs/passport'; 
import { UpdateProfileDto } from './dto/update-profile.dto'; // Đảm bảo import đúng DTO mới

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // API lấy thông tin profile hiện tại (GET /users/profile)
  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  async getProfile(@Request() req) {
    // req.user.userId (hoặc req.user.id) được tạo ra từ JwtStrategy
    // Hàm findOne bên service đã bao gồm logic map dữ liệu Tag -> Mảng cho frontend
    const userId = req.user.userId || req.user.id; 
    return await this.usersService.findOne(userId);
  }

  // API Cập nhật Profile (PATCH /users/profile)
  // Step 1-6 ở Frontend sẽ gọi vào đây
  @UseGuards(AuthGuard('jwt'))
  @Patch('profile')
  async updateProfile(@Request() req, @Body() updateProfileDto: UpdateProfileDto) {
    const userId = req.user.userId || req.user.id;
    // Gọi hàm update (Adapter) bên service để xử lý lưu vào các bảng Tag/UserStudySlot
    return await this.usersService.update(userId, updateProfileDto);
  }
}