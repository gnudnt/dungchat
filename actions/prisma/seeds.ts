import { PrismaClient, RoleName, Gender } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Helper function to generate random date between two dates
function randomDate(start: Date, end: Date): Date {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime()),
  );
}

// Helper function to hash password using bcrypt (matching auth service)
async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

// Helper function to generate random item from array
function randomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

// Helper function to generate random items from array (multiple)
function randomItems<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

async function clearData() {
  // const tablenames = await prisma.$queryRaw<
  //   Array<{ tablename: string }>
  // >`SELECT tablename FROM pg_tables WHERE schemaname='public'`;

  // Tạo Role USER
  // await prisma.role.upsert({
  //   where: { name: "USER" },
  //   update: {},
  //   create: { name: "USER" },
  // });

  // try {
  //   await prisma.$executeRawUnsafe(
  //     `TRUNCATE TABLE ${tables.map(t => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE;`
  //   );
  //   console.log('✅ Đã xóa hết dữ liệu ở tất cả các bảng!');
  // } catch (error) {
  //   console.error('❌ Có lỗi xảy ra khi xóa dữ liệu:', error);
  // }
}

async function seedTags() {
  console.log('🌱 Đang seed các tag tables...');

  // Seed Roles

  const userRole = await prisma.role.create({
    data: {
      name: 'USER',
    },
  });

  const adminRole = await prisma.role.create({
    data: {
      name: "ADMIN",
    },
  });

  // Seed Tag Subjects
  const subjects = [
    { code: 'math', name: 'Toán học' },
    { code: 'physics', name: 'Vật lý' },
    { code: 'chemistry', name: 'Hóa học' },
    { code: 'biology', name: 'Sinh học' },
    { code: 'english', name: 'Tiếng Anh' },
    { code: 'literature', name: 'Ngữ văn' },
    { code: 'history', name: 'Lịch sử' },
    { code: 'geography', name: 'Địa lý' },
    { code: 'computer', name: 'Tin học' },
    { code: 'art', name: 'Mỹ thuật' },
  ];

  // const dataToCreate = subjects.map(tag => {
  //   return {
  //     code: tag.code,
  //     name: tag.name
  //   }
  // })
  // const tagSubjects = await prisma.tagSubject.createMany({
  //   data: dataToCreate
  // })

  // console.log("tagSubjects",tagSubjects)

  const tagSubjects = await Promise.all(
    subjects.map((subject) =>
      prisma.tagSubject.create({
        data: subject,
      }),
    ),
  );

  // Seed Tag Levels
  const levels = [
    { code: 'elementary', name: 'Tiểu học' },
    { code: 'middle', name: 'THCS' },
    { code: 'high', name: 'THPT' },
    { code: 'university', name: 'Đại học' },
    { code: 'graduate', name: 'Sau đại học' },
  ];

  const tagLevels = await Promise.all(
    levels.map((level) =>
      prisma.tagLevel.create({
        data: level,
      }),
    ),
  );

  // Seed Tag Genders
  const genders = [
    { code: 'male', name: 'Nam' },
    { code: 'female', name: 'Nữ' },
    { code: 'other', name: 'Khác' },
  ];

  const tagGenders = await Promise.all(
    genders.map((gender) =>
      prisma.tagGender.create({
        data: gender,
      }),
    ),
  );

  // Seed Tag Study Styles
  const studyStyles = [
    { code: 'visual', name: 'Học bằng hình ảnh' },
    { code: 'auditory', name: 'Học bằng âm thanh' },
    { code: 'kinesthetic', name: 'Học bằng thực hành' },
    { code: 'reading', name: 'Học bằng đọc' },
    { code: 'group', name: 'Học nhóm' },
    { code: 'individual', name: 'Học cá nhân' },
  ];

  const tagStudyStyles = await Promise.all(
    studyStyles.map((style) =>
      prisma.tagStudyStyle.create({
        data: style,
      }),
    ),
  );

  // Seed Tag Learning Goals
  const learningGoals = [
    { code: 'exam', name: 'Thi cử' },
    { code: 'improve', name: 'Cải thiện điểm số' },
    { code: 'understand', name: 'Hiểu sâu kiến thức' },
    { code: 'practice', name: 'Luyện tập' },
    { code: 'review', name: 'Ôn tập' },
    { code: 'homework', name: 'Làm bài tập' },
  ];

  const tagLearningGoals = await Promise.all(
    learningGoals.map((goal) =>
      prisma.tagLearningGoal.create({
        data: goal,
      }),
    ),
  );

  // Seed Tag Study Days
  const studyDays = [
    { code: 'monday', name: 'Thứ 2' },
    { code: 'tuesday', name: 'Thứ 3' },
    { code: 'wednesday', name: 'Thứ 4' },
    { code: 'thursday', name: 'Thứ 5' },
    { code: 'friday', name: 'Thứ 6' },
    { code: 'saturday', name: 'Thứ 7' },
    { code: 'sunday', name: 'Chủ nhật' },
  ];

  const tagStudyDays = await Promise.all(
    studyDays.map((day) =>
      prisma.tagStudyDay.create({
        data: day,
      }),
    ),
  );

  // Seed Tag Study Times
  const studyTimes = [
    { code: 'morning', name: 'Sáng (6h-12h)' },
    { code: 'afternoon', name: 'Chiều (12h-18h)' },
    { code: 'evening', name: 'Tối (18h-22h)' },
    { code: 'night', name: 'Đêm (22h-6h)' },
  ];

  const tagStudyTimes = await Promise.all(
    studyTimes.map((time) =>
      prisma.tagStudyTime.create({
        data: time,
      }),
    ),
  );

  console.log('✅ Đã seed xong các tag tables!');

  return {
    userRole,
    adminRole,
    tagSubjects,
    tagLevels,
    tagGenders,
    tagStudyStyles,
    tagLearningGoals,
    tagStudyDays,
    tagStudyTimes,
  };
}

type TagsData = {
  userRole: { id: string };
  adminRole: { id: string };
  tagSubjects: Array<{ id: string; code: string; name: string }>;
  tagLevels: Array<{ id: string; code: string; name: string }>;
  tagGenders: Array<{ id: string; code: string; name: string }>;
  tagStudyStyles: Array<{ id: string; code: string; name: string }>;
  tagLearningGoals: Array<{ id: string; code: string; name: string }>;
  tagStudyDays: Array<{ id: string; code: string; name: string }>;
  tagStudyTimes: Array<{ id: string; code: string; name: string }>;
};

async function seedUsers(tags: TagsData, count: number = 150) {
  console.log(`👥 Đang seed ${count} users...`);

  const firstNames = [
    'An', 'Bình', 'Cường', 'Dũng', 'Em', 'Giang', 'Hạnh', 'Hùng', 'Khang', 'Lan',
    'Linh', 'Mai', 'Nam', 'Nga', 'Phong', 'Quang', 'Sơn', 'Thảo', 'Tuấn', 'Uyên',
    'Vân', 'Vy', 'Xuân', 'Yến', 'Anh', 'Bảo', 'Chi', 'Đức', 'Hoa', 'Kiên',
  ];

  const lastNames = [
    'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng',
    'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Đào', 'Tô', 'Lương',
  ];

  const schools = [
    'THPT Nguyễn Gia Thiều', 'THPT Chu Văn An', 'THPT Phan Đình Phùng',
    'THPT Lê Quý Đôn', 'THPT Trần Phú', 'THPT Kim Liên',
    'THPT Amsterdam', 'THPT Nhân Chính', 'THPT Chuyên KHTN',
    'THPT Nguyễn Du', 'THPT Lê Hồng Phong', 'THPT Trần Đại Nghĩa',
  ];

  const bios = [
    'Mình thích học nhóm và chia sẻ kiến thức!',
    'Tìm bạn học cùng để cùng tiến bộ 💪',
    'Yêu thích toán học và muốn tìm bạn học chung',
    'Học để hiểu, không chỉ để thi!',
    'Tìm study buddy để cùng nhau phát triển',
    'Thích học qua thảo luận và trao đổi',
    'Muốn tìm bạn cùng mục tiêu học tập',
    'Học tập là niềm vui khi có bạn đồng hành',
  ];

  const users = [];

  for (let i = 0; i < count; i++) {
    const firstName = randomItem(firstNames);
    const lastName = randomItem(lastNames);
    const fullName = `${lastName} ${firstName}`;
    const email = `user${i + 1}@studybuddymatch.com`;
    const usernameCode = `user${i + 1}`;
    const password = await hashPassword('password123'); // Tất cả users có cùng password: password123

    // Random birthday (18-25 years old)
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() - 18);
    const minDate = new Date();
    minDate.setFullYear(minDate.getFullYear() - 25);
    const birthday = randomDate(minDate, maxDate);

    // Random gender
    const genderText = randomItem(['Nam', 'Nữ', 'Khác']);
    const gender: Gender = genderText === 'Nam' ? Gender.MALE : genderText === 'Nữ' ? Gender.FEMALE : Gender.OTHER;
    const tagGender = tags.tagGenders.find((g) => {
      if (genderText === 'Nam') return g.code === 'male';
      if (genderText === 'Nữ') return g.code === 'female';
      return g.code === 'other';
    });

    if (!tagGender) {
      throw new Error('Tag gender not found');
    }

    // Random selections
    const tagLevel = randomItem(tags.tagLevels);
    const tagSubject = randomItem(tags.tagSubjects);
    const tagLearningGoal = randomItem(tags.tagLearningGoals);
    const tagStudyStyle = randomItem(tags.tagStudyStyles);
    const tagStudyDay = randomItem(tags.tagStudyDays);
    const tagStudyTime = randomItem(tags.tagStudyTimes);

    const user = await prisma.user.create({
      data: {
        email,
        password,
        isActive: true,
        roleId: tags.userRole.id,
        emailVerifiedAt: new Date(),
        profile: {
          create: {
            usernameCode,
            username: fullName,
            gender,
            birthday,
            bio: randomItem(bios),
            school: Math.random() > 0.3 ? randomItem(schools) : null,
            achievement: Math.random() > 0.5 ? 'Đạt giải trong các kỳ thi học sinh giỏi' : null,
            tagLevelId: tagLevel.id,
            tagSubjectId: tagSubject.id,
            tagLearningGoalId: tagLearningGoal.id,
            tagStudyStyleId: tagStudyStyle.id,
            tagStudyDayId: tagStudyDay.id,
            tagStudyTimeId: tagStudyTime.id,
            tagGenderId: tagGender.id,
          },
        },
      },
    });

    users.push(user);

    if ((i + 1) % 50 === 0) {
      console.log(`  ✅ Đã tạo ${i + 1}/${count} users...`);
    }
  }

  console.log(`✅ Đã seed xong ${count} users với profiles!`);
  return users;
}

async function seedAdminUser(tags: TagsData) {
  console.log('👑 Đang tạo tài khoản admin...');

  const adminEmail = 'admin@studybuddy.com';
  const adminPassword = await hashPassword('Admin@123');

  // Kiểm tra xem admin đã tồn tại chưa
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log('⚠️  Tài khoản admin đã tồn tại, bỏ qua...');
    return existingAdmin;
  }

  // Tạo admin user
  const adminUser = await prisma.user.create({
    data: {
      email: adminEmail,
      password: adminPassword,
      isActive: true,
      roleId: tags.adminRole.id, // Lấy từ tags đã seed
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          usernameCode: 'admin',
          username: 'Administrator',
          gender: Gender.OTHER,
          birthday: new Date('1990-01-01'),
          bio: 'System Administrator',
          school: null,
          achievement: null,
          tagLevelId: tags.tagLevels[0].id,
          tagSubjectId: tags.tagSubjects[0].id,
          tagLearningGoalId: tags.tagLearningGoals[0].id,
          tagStudyStyleId: tags.tagStudyStyles[0].id,
          tagStudyDayId: tags.tagStudyDays[0].id,
          tagStudyTimeId: tags.tagStudyTimes[0].id,
          tagGenderId: tags.tagGenders[2].id, // 'other'
        },
      },
    },
  });

  console.log('✅ Đã tạo tài khoản admin!');
  console.log(`   📧 Email: ${adminEmail}`);
  console.log(`   🔑 Password: Admin@123`);

  return adminUser;
}

async function seedSwipes(users: Array<{ id: string }>) {
  console.log('💫 Đang seed swipe data để test matching...');

  const swipeCount = Math.min(500, users.length * 3); // Tối đa 500 swipes
  let created = 0;

  for (let i = 0; i < swipeCount; i++) {
    const swiper = randomItem(users);
    let target = randomItem(users);

    // Đảm bảo swiper và target khác nhau
    while (target.id === swiper.id) {
      target = randomItem(users);
    }

    // Random like (70% chance to like)
    const isLike = Math.random() > 0.3;

    try {
      await prisma.swipe.create({
        data: {
          swiperId: swiper.id,
          targetId: target.id,
          isLike,
        },
      });
      created++;
    } catch (error) {
      // Ignore duplicate swipes
    }
  }

  console.log(`✅ Đã seed ${created} swipes!`);
}

async function initSeeds() {
  console.log('🚀 Bắt đầu seed database...\n');

  // Option: Comment dòng này nếu không muốn xóa dữ liệu cũ
  await clearData();

  // Seed tags trước
  const tags = await seedTags();

  // Seed admin user
  await seedAdminUser(tags);

  // Seed users (150 users mặc định, có thể thay đổi)
  const users = await seedUsers(tags, 150);

  // Seed một số swipes để test matching
  await seedSwipes(users);

  console.log('\n🎉 Hoàn thành seed database!');
  console.log(`📊 Tổng kết:`);
  console.log(`   - Admin: 1 (admin@studybuddy.com / Admin@123)`);
  console.log(`   - Users: ${users.length}`);
  console.log(`   - Tất cả users có password: password123`);
  console.log(`   - Email format: user1@studybuddymatch.com, user2@studybuddymatch.com, ...`);
}

initSeeds()
  .catch((e) => {
    console.error('❌ Lỗi khi seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });