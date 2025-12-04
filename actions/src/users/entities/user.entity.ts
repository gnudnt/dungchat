import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ nullable: true })
  fullName: string;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ nullable: true })
  verificationToken: string;

  @Column({ nullable: true })
  resetPasswordToken: string;

  @Column({ nullable: true, type: 'timestamp' })
  resetPasswordExpires: Date;

  // --- THÊM 2 CỘT NÀY CHO TÍNH NĂNG CHỐNG BRUTE FORCE ---
  @Column({ default: 0 })
  failedLoginAttempts: number; // Số lần đăng nhập sai

  @Column({ nullable: true, type: 'timestamp' })
  lockUntil: Date; // Thời gian bị khóa đến khi nào
  // -----------------------------------------------------

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}