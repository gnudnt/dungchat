import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) { }

  create(createUserDto: CreateUserDto) {
    const data: Prisma.UserUncheckedCreateInput = {
      email: createUserDto.email,
      password: createUserDto.password,
      rolesId: createUserDto.roleId,
      active: true,
    };

    return this.prisma.user.create({ data });
  }

  findAll() {
    return this.prisma.user.findMany({
      include: {
        profile: {
          include: {
            tagLevel: true,
            tagSubject: true,
          },
        },
      },
      take: 100, // Limit để không quá nhiều
    });
  }

  findOne(id: string) {
    return this.prisma.user.findUnique({ where: { usersId: id } });
  }

  update(id: string, updateUserDto: UpdateUserDto) {
    const data: Prisma.UserUncheckedUpdateInput = {};

    if (updateUserDto.email !== undefined) data.email = updateUserDto.email;
    if (updateUserDto.password !== undefined) data.password = updateUserDto.password;
    if (updateUserDto.roleId !== undefined) data.rolesId = updateUserDto.roleId;

    return this.prisma.user.update({ data, where: { usersId: id } });
  }

  remove(id: string) {
    return this.prisma.user.delete({ where: { usersId: id } });
  }
}
