import { Controller } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Tạm thời bỏ các hàm findAll, remove... để không bị lỗi.
  // Khi nào cần dùng chức năng quản lý user, ta sẽ mở lại sau.
}