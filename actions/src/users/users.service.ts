import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { User, Prisma, RoleName, Gender } from '@prisma/client';
import { UpdateProfileDto } from './dto/update-profile.dto';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // =========================================================
  // 0. HÀM HỖ TRỢ: LƯU ẢNH (Upload to Disk)
  // =========================================================
  private saveAvatarToFile(base64String: string): string {
    try {
      const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) return base64String;

      const uploadDir = path.join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      const extension = matches[1].split('/')[1];
      const fileName = `${uuidv4()}.${extension}`;
      const filePath = path.join(uploadDir, fileName);

      fs.writeFileSync(filePath, Buffer.from(matches[2], 'base64'));
      return `/uploads/${fileName}`;
    } catch (error) {
      console.error("Lỗi lưu ảnh:", error);
      return "";
    }
  }

  // =========================================================
  // 1. TÌM KIẾM (READ)
  // =========================================================
  async findOne(id: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { 
        role: true,
        profile: {
          include: { 
            tagSubject: true, 
            tagLevel: true, 
            tagGender: true, 
            tagStudyStyle: true, 
            tagLearningGoal: true 
          }
        },
        studySlots: { include: { tagStudyDay: true, tagStudyTime: true } }
      }, 
    });

    if (!user) return null;

    const profile: any = user.profile || {};
    
    if (user.profile) {
      user['fullName'] = user.profile.username || user.email.split('@')[0];

      if (profile.avatarUrl && profile.avatarUrl.startsWith('/uploads')) {
         profile.avatarUrl = `http://localhost:8888${profile.avatarUrl}`;
      }
      
      profile.birthday = user.profile.birthday ? user.profile.birthday.toISOString().split('T')[0] : "";
      
      if (user.profile.birthday) {
        const birthYear = new Date(user.profile.birthday).getFullYear();
        profile.age = new Date().getFullYear() - birthYear;
      } else {
        profile.age = 18;
      }

      // Trả về mảng subject
      profile.subjects = user.profile.tagSubject ? [user.profile.tagSubject.name] : [];
      profile.gradeLevel = user.profile.tagLevel ? user.profile.tagLevel.name : "";
      profile.gender = user.profile.gender || "PREFER_NOT_TO_SAY";
      profile.studyStyles = user.profile.tagStudyStyle ? [user.profile.tagStudyStyle.name] : [];
      profile.learningGoals = user.profile.tagLearningGoal ? [user.profile.tagLearningGoal.name] : [];
      
      const days = new Set<string>();
      const times = new Set<string>();
      user.studySlots.forEach(slot => {
        if (slot.tagStudyDay) days.add(slot.tagStudyDay.name);
        if (slot.tagStudyTime) times.add(slot.tagStudyTime.name);
      });
      profile.studySchedule = { days: Array.from(days), time: Array.from(times).join(", ") };
    }

    return { ...user, profile, hasProfile: !!(user.profile && user.profile.school) };
  }

  async findByEmail(email: string): Promise<User | null> { return this.prisma.user.findUnique({ where: { email }, include: { role: true, profile: true } }); }
  async findRoleByName(name: RoleName) { return this.prisma.role.findUnique({ where: { name } }); }

  // =========================================================
  // 2. UPDATE PROFILE (WRITE) - ĐÃ FIX LOGIC CHỌN MÔN
  // =========================================================
  async update(id: string, updateProfileDto: UpdateProfileDto) {
    const { fullName, ...rawData } = updateProfileDto as any;

    // 🔥 LOG DATA: Để debug nếu cần
    console.log("🔥 [DEBUG] Update Data:", JSON.stringify(rawData, null, 2));

    // 1. Xử lý Ảnh
    let finalAvatarUrl = rawData.avatarUrl || rawData.avatar;
    if (finalAvatarUrl && finalAvatarUrl.includes('base64')) {
        finalAvatarUrl = this.saveAvatarToFile(finalAvatarUrl);
    }

    // 2. Chuẩn bị dữ liệu cơ bản
    const profileUpdateData: any = {
      bio: rawData.bio,
      school: rawData.school,
      achievement: rawData.achievement || rawData.recentAchievement,
      avatarUrl: finalAvatarUrl,
      username: fullName, 
      birthday: rawData.birthday ? new Date(rawData.birthday) : undefined,
    };

    // --- BẮT ĐẦU MAP CÁC TAG ---

    // ✅ MAP GRADE LEVEL
    if (rawData.gradeLevel) {
       const code = rawData.gradeLevel; 
       profileUpdateData.tagLevel = { 
          connectOrCreate: { where: { code }, create: { code, name: code } } 
       };
    }

    // ✅ FIX QUAN TRỌNG: MAP SUBJECT THÔNG MINH
    if (rawData.subjects && rawData.subjects.length > 0) {
      // Tìm môn nào KHÁC 'General'. Nếu không có thì mới lấy môn đầu tiên.
      // Ví dụ: ["General", "Mathematics"] -> Lấy "Mathematics"
      const realSubject = rawData.subjects.find((s: string) => s !== 'General');
      const code = realSubject || rawData.subjects[0];
      
      profileUpdateData.tagSubject = { 
        connectOrCreate: { where: { code }, create: { code, name: code } } 
      };
    }

    // MAP GENDER
    if (rawData.gender) {
      const genderMap: Record<string, Gender> = { 
        'Male': Gender.MALE, 
        'Female': Gender.FEMALE, 
        'Non-binary': Gender.OTHER 
      };
      profileUpdateData.gender = genderMap[rawData.gender] || rawData.gender;
      profileUpdateData.tagGender = { connectOrCreate: { where: { code: rawData.gender }, create: { code: rawData.gender, name: rawData.gender } } };
    }

    // MAP STUDY STYLE
    if (rawData.studyStyle?.length) {
       const styleInput = Array.isArray(rawData.studyStyle) ? rawData.studyStyle[0] : rawData.studyStyle;
       const code = styleInput.split(',')[0].trim();
       profileUpdateData.tagStudyStyle = { connectOrCreate: { where: { code }, create: { code, name: code } } };
    }

    // MAP LEARNING GOAL
    if (rawData.learningGoals?.length) {
       const code = rawData.learningGoals[0];
       profileUpdateData.tagLearningGoal = { connectOrCreate: { where: { code }, create: { code, name: code } } };
    }

    // 4. TRANSACTION
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
            // Không gửi fullName vào User để tránh crash
            profile: {
                upsert: {
                    create: {
                        ...profileUpdateData,
                        username: fullName || "user",
                        usernameCode: `u${Date.now()}`,
                        
                        // Fallback an toàn
                        tagSubject: profileUpdateData.tagSubject || { connectOrCreate: { where: { code: 'General' }, create: { code: 'General', name: 'General' } } },
                        tagLevel: profileUpdateData.tagLevel || { connectOrCreate: { where: { code: 'Unknown' }, create: { code: 'Unknown', name: 'Unknown' } } },
                    },
                    update: profileUpdateData
                }
            }
        }
      });

      // Update Schedule
      if (rawData.studySchedule) {
        const { days, time } = rawData.studySchedule;
        await tx.userStudySlot.deleteMany({ where: { userId: id } });
        
        const daysArr = Array.isArray(days) ? days : [];
        const timeArr = typeof time === 'string' ? time.split(',').map(t => t.trim()) : (Array.isArray(time) ? time : []);

        for (const d of daysArr) {
          for (const t of timeArr) {
            const tagDay = await tx.tagStudyDay.upsert({ where: { code: d }, create: { code: d, name: d }, update: {} });
            const tagTime = await tx.tagStudyTime.upsert({ where: { code: t }, create: { code: t, name: t }, update: {} });
            await tx.userStudySlot.create({ data: { userId: id, tagStudyDayId: tagDay.id, tagStudyTimeId: tagTime.id } }).catch(() => {});
          }
        }
      }
    });

    return this.findOne(id);
  }

  // =========================================================
  // 3. CÁC HÀM KHÁC (AUTH & VERIFY)
  // =========================================================

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  async createVerifyCode(userId: string, code: string, type: string) {
    await this.prisma.verifyCode.deleteMany({ where: { userId, type } });
    return this.prisma.verifyCode.create({
      data: {
        userId,
        code,
        type,
        expiredAt: new Date(Date.now() + 15 * 60000),
      },
    });
  }

  async findValidVerifyCode(code: string, type: string) {
    return this.prisma.verifyCode.findFirst({
      where: {
        code,
        type,
        usedAt: null,
        expiredAt: { gt: new Date() },
      },
      include: { user: true },
    });
  }

  async markEmailAsVerified(userId: string, codeId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    });
    await this.prisma.verifyCode.update({
      where: { id: codeId },
      data: { usedAt: new Date() },
    });
  }

  async updateResetToken(email: string, token: string, expiry: Date) {
    const user = await this.findByEmail(email);
    if (!user) return null;
    await this.prisma.verifyCode.deleteMany({
      where: { userId: user.id, type: 'RESET_PASSWORD' },
    });
    return this.prisma.verifyCode.create({
      data: {
        userId: user.id,
        code: token,
        type: 'RESET_PASSWORD',
        expiredAt: expiry,
      },
    });
  }

  async findByResetToken(token: string): Promise<User | null> {
    const codeRecord = await this.prisma.verifyCode.findFirst({
      where: {
        code: token,
        type: 'RESET_PASSWORD',
        usedAt: null,
        expiredAt: { gt: new Date() },
      },
      include: { user: true },
    });
    return codeRecord ? codeRecord.user : null;
  }

  async updatePassword(userId: string, newHash: string) {
    await this.prisma.verifyCode.updateMany({
      where: { userId, type: 'RESET_PASSWORD', usedAt: null },
      data: { usedAt: new Date() },
    });
    return this.prisma.user.update({
      where: { id: userId },
      data: { password: newHash },
    });
  }

  async updateFailedLogin(userId: string, attempts: number, lockUntil: Date | null) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: attempts,
        lockUntil: lockUntil,
      },
    });
  }

  async resetLoginAttempts(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        lockUntil: null,
      },
    });
  }
}