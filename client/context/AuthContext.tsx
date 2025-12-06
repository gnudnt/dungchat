"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { authService } from "@/lib/auth"
import { userService } from "@/lib/user" // Import UserService
import { useRouter } from "next/navigation"
import Cookies from "js-cookie"

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string; // Thêm avatar
}

interface AuthContextType {
  user: User | null
  login: (data: any) => Promise<void>
  logout: () => void
  loading: boolean
  refreshUser: () => Promise<void> // <--- Hàm mới
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Hàm load user từ Backend (Dùng cho cả lúc mới vào web và lúc refresh)
  const loadUserFromBackend = async () => {
    try {
      // Chỉ gọi API nếu có token
      if (Cookies.get("accessToken")) {
        const profile = await userService.getProfile()
        
        // Cập nhật state user với thông tin mới nhất
        const userData = {
          id: profile.id,
          email: profile.email,
          name: profile.fullName || profile.email.split("@")[0],
          avatar: profile.avatar
        }
        setUser(userData)

        // Cập nhật luôn LocalStorage để trang Home cũ hiển thị đúng
        if (typeof window !== "undefined") {
          localStorage.setItem("isLoggedIn", "true")
          if (profile.school && profile.subjects?.length > 0) {
             const profileDataToSave = {
              name: profile.fullName,
              school: profile.school,
              grade: profile.gradeLevel,
              age: profile.age,
              gender: profile.gender,
              subjects: profile.subjects,
              studyDays: profile.studySchedule?.days || [],
              studyBlocks: profile.studySchedule?.time ? profile.studySchedule.time.split(", ") : [],
              studyStyle: profile.studyStyle ? profile.studyStyle.split(", ") : [],
              learningGoal: profile.learningGoals || [],
              achievement: profile.recentAchievement,
              bio: profile.bio,
              avatar: profile.avatar
            }
            localStorage.setItem("profileData", JSON.stringify(profileDataToSave))
          }
        }
      }
    } catch (error) {
      console.error("Failed to load user profile:", error)
    }
  }

  // Load user khi mới vào trang
  useEffect(() => {
    const initAuth = async () => {
      await loadUserFromBackend()
      setLoading(false)
    }
    initAuth()
  }, [])

  const login = async (data: any) => {
    await authService.login(data)
    await loadUserFromBackend() // Gọi hàm load user ngay sau khi login
    router.push("/home")
  }

  const logout = () => {
    authService.logout()
    setUser(null)
    if (typeof window !== "undefined") {
      localStorage.removeItem("profileData")
      localStorage.removeItem("isLoggedIn")
      Cookies.remove("accessToken")
      Cookies.remove("user")
    }
    router.push("/login")
  }

  // Hàm này để các trang con (như ProfileSetup) gọi sau khi update xong
  const refreshUser = async () => {
    await loadUserFromBackend()
  }

  return <AuthContext.Provider value={{ user, login, logout, loading, refreshUser }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}