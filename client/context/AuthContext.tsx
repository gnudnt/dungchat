"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { authService } from "@/lib/auth"
import { userService } from "@/lib/user"
import { useRouter } from "next/navigation"
import Cookies from "js-cookie"

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  hasProfile: boolean;
  role?: string; // 'USER' | 'ADMIN'
}

interface AuthContextType {
  user: User | null
  login: (data: any) => Promise<void>
  logout: (redirectTo?: string) => void
  loading: boolean
  isLoggingOut: boolean // Flag for logout in progress
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false) // Track logout state
  const router = useRouter()

  const loadUserFromBackend = async () => {
    try {
      if (Cookies.get("accessToken")) {
        const data = await userService.getProfile()
        const userProfile = data.profile || {}

        // 1. Cập nhật User State
        const userData = {
          id: data.id,
          email: data.email,
          name: data.fullName || (data.email ? data.email.split("@")[0] : "User"),
          avatar: userProfile.avatarUrl || "",
          hasProfile: data.hasProfile,
          role: data.role?.name || 'USER' // Lấy role từ backend
        }
        setUser(userData)

        // 2. Cập nhật LocalStorage (Quan trọng: Mapping dữ liệu từ Backend -> Frontend Form)
        if (typeof window !== "undefined") {
          localStorage.setItem("isLoggedIn", "true")

          if (userData.hasProfile) {
            // Backend trả về mảng (ví dụ: ["Toán"]), ta lưu thẳng vào localStorage
            const profileDataToSave = {
              name: data.fullName,
              school: userProfile.school,
              grade: userProfile.gradeLevel,
              age: userProfile.age,
              birthday: userProfile.birthday,
              gender: userProfile.gender,

              // Backend trả về mảng sẵn, không cần check string hay split nữa
              subjects: userProfile.subjects || [],

              // Lịch học
              studyDays: userProfile.studySchedule?.days || [],
              studyBlocks: (userProfile.studySchedule?.time && typeof userProfile.studySchedule.time === 'string')
                ? userProfile.studySchedule.time.split(", ") // Riêng cái này backend trả string nối dấu phẩy
                : [],

              // Mapping tên trường: Backend trả 'studyStyles' (số nhiều), Frontend dùng 'studyStyle'
              studyStyle: userProfile.studyStyles || [],

              learningGoal: userProfile.learningGoals || [],

              achievement: userProfile.recentAchievement,
              bio: userProfile.bio,
              avatar: userProfile.avatarUrl
            }
            localStorage.setItem("profileData", JSON.stringify(profileDataToSave))
          } else {
            localStorage.removeItem("profileData")
          }
        }
      }
    } catch (error) {
      console.error("Failed to load user profile:", error)
      if ((error as any)?.response?.status === 401) {
        logout()
      }
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      await loadUserFromBackend()
      setLoading(false)
    }
    initAuth()
  }, [])

  const login = async (data: any) => {
    await authService.login(data)
    await loadUserFromBackend()
    router.push("/home")
  }

  const logout = (redirectTo: string = "/login") => {
    setIsLoggingOut(true) // Set flag to prevent RoleGuard interference
    authService.logout()
    setUser(null)
    if (typeof window !== "undefined") {
      localStorage.removeItem("profileData")
      localStorage.removeItem("isLoggedIn")
      Cookies.remove("accessToken")
      Cookies.remove("user")
    }
    // Use replace for immediate redirect without history entry
    router.replace(redirectTo)
    // Reset flag after a short delay
    setTimeout(() => setIsLoggingOut(false), 500)
  }

  const refreshUser = async () => {
    await loadUserFromBackend()
  }

  return <AuthContext.Provider value={{ user, login, logout, loading, isLoggingOut, refreshUser }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}