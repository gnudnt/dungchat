import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSwipeDto } from './dto/create-swipe.dto';
import { MatchesService } from '../matches/matches.service';

@Injectable()
export class SwipesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => MatchesService))
    private readonly matchesService: MatchesService,
  ) { }

  /**
   * Tạo một swipe mới
   * @param swiperId - ID của user đang swipe
   * @param createSwipeDto - DTO chứa targetId và like
   * @returns Swipe đã tạo
   */
  async create(swiperId: string, createSwipeDto: CreateSwipeDto) {
    const { targetId, like } = createSwipeDto;

    // Không cho phép swipe chính mình
    if (swiperId === targetId) {
      throw new BadRequestException('Không thể swipe chính mình');
    }

    // Kiểm tra target user có tồn tại không
    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetId },
    });

    if (!targetUser) {
      throw new NotFoundException('User không tồn tại');
    }

    // Kiểm tra đã swipe user này chưa
    const existingSwipe = await this.prisma.swipe.findUnique({
      where: {
        swiperId_targetId: {
          swiperId,
          targetId,
        },
      },
    });

    if (existingSwipe) {
      throw new ConflictException('Đã swipe user này rồi');
    }

    // Tạo swipe mới
    const swipe = await this.prisma.swipe.create({
      data: {
        swiperId,
        targetId,
        isLike: like
        // like,
      },
      include: {
        target: {
          include: {
            profile: true,
          },
        },
      },
    });

    // Kiểm tra mutual match (nếu like = true)
    if (like) {
      const mutualSwipe = await this.prisma.swipe.findUnique({
        where: {
          swiperId_targetId: {
            swiperId: targetId,
            targetId: swiperId,
          },
        },
      });

      // Nếu cả 2 đều like nhau -> có match
      if (mutualSwipe?.isLike) {
        // Tạo match record
        try {
          const match = await this.matchesService.createMatch(
            swiperId,
            targetId,
            swipe.swiperId,
            mutualSwipe.swiperId,
          );

          return {
            ...swipe,
            isMatch: true,
            message: 'Bạn đã match với user này!',
            match: match,
          };
        } catch (error) {
          // Nếu match đã tồn tại, vẫn return isMatch: true
          if (error instanceof ConflictException) {
            const existingMatch = await this.matchesService.findByUsers(
              swiperId,
              targetId,
            );
            return {
              ...swipe,
              isMatch: true,
              message: 'Bạn đã match với user này!',
              match: existingMatch,
            };
          }
          throw error;
        }
      }
    }

    return {
      ...swipe,
      isMatch: false,
    };
  }

  /**
   * Lấy tất cả swipes của một user
   * @param swiperId - ID của user
   * @returns Danh sách swipes
   */
  async findAll(swiperId: string) {
    return this.prisma.swipe.findMany({
      where: {
        swiperId,
      },
      include: {
        target: {
          include: {
            profile: {
              include: {
                tagLevel: true,
                tagSubject: true,
                tagGender: true,
                tagStudyStyle: true,
                tagLearningGoal: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Lấy danh sách users chưa được swipe để hiển thị
   * @param swiperId - ID của user hiện tại
   * @param limit - Số lượng users muốn lấy (mặc định 10)
   * @returns Danh sách users chưa swipe
   */
  async findTargets(swiperId: string, limit: number = 10) {
    // Lấy danh sách IDs đã swipe
    const swipedUsers = await this.prisma.swipe.findMany({
      where: {
        swiperId,
      },
      select: {
        targetId: true,
      },
    });

    const swipedUserIds = swipedUsers.map((s) => s.targetId);

    // Lấy users chưa swipe (không bao gồm chính mình và đã swipe)
    const excludeIds = [swiperId, ...swipedUserIds];

    // Debug: Log số lượng users đã swipe
    console.log(`[DEBUG] Swiper ID: ${swiperId}`);
    console.log(`[DEBUG] Đã swipe ${swipedUserIds.length} users`);
    console.log(`[DEBUG] Exclude IDs: ${excludeIds.length} users`);

    // Lấy users chưa swipe
    const targets = await this.prisma.user.findMany({
      where: {
        AND: [
          {
            id: {
              notIn: excludeIds,
            },
          },
          {
            isActive: true,
          },
          {
            profile: {
              isNot: null,
            },
          },
        ],
      },
      include: {
        profile: {
          include: {
            tagLevel: true,
            tagSubject: true,
            tagGender: true,
            tagStudyStyle: true,
            tagLearningGoal: true,
          },
        },
      },
      take: limit, // Chỉ lấy số lượng theo limit
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`[DEBUG] Trả về ${targets.length} targets`);

    return targets;
  }

  /**
   * Lấy chi tiết một swipe
   * @param swipeId - ID của swipe
   * @returns Chi tiết swipe
   */
  async findOne(swipeId: string) {
    const swipe = await this.prisma.swipe.findUnique({
      where: {
        id: swipeId,
      },
      include: {
        swiper: {
          include: {
            profile: {
              include: {
                tagLevel: true,
                tagSubject: true,
                tagGender: true,
                tagStudyStyle: true,
                tagLearningGoal: true,
              },
            },
          },
        },
        target: {
          include: {
            profile: {
              include: {
                tagLevel: true,
                tagSubject: true,
                tagGender: true,
                tagStudyStyle: true,
                tagLearningGoal: true,
              },
            },
          },
        },
      },
    });

    if (!swipe) {
      throw new NotFoundException('Swipe không tồn tại');
    }

    return swipe;
  }

  /**
   * Xóa một swipe (undo swipe)
   * @param swipeId - ID của swipe
   * @param swiperId - ID của user (để verify quyền)
   * @returns Swipe đã xóa
   */
  async remove(swipeId: string, swiperId: string) {
    const swipe = await this.prisma.swipe.findUnique({
      where: {
        id: swipeId,
      },
    });

    if (!swipe) {
      throw new NotFoundException('Swipe không tồn tại');
    }

    if (swipe.swiperId !== swiperId) {
      throw new BadRequestException('Không có quyền xóa swipe này');
    }

    return this.prisma.swipe.delete({
      where: {
        id: swipeId,
      },
    });
  }
}

