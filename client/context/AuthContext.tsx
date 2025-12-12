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
}

interface AuthContextType {
  user: User | null
  login: (data: any) => Promise<void>
  logout: () => void
  loading: boolean
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const loadUserFromBackend = async () => {
    try {
      if (Cookies.get("accessToken")) {
        const profile = await userService.getProfile()
        
        // Cập nhật User State
        const userData = {
          id: profile.id,
          email: profile.email,
          name: profile.fullName || (profile.email ? profile.email.split("@")[0] : "User"),
          avatar: profile.avatar
        }
        setUser(userData)

        // Cập nhật LocalStorage (Bridge) với kiểm tra an toàn
        if (typeof window !== "undefined") {
          localStorage.setItem("isLoggedIn", "true")
          
          // Chỉ lưu profileData nếu đã có trường 'school' (tức là đã setup profile)
          if (profile.school && profile.school.trim() !== "") {
             const profileDataToSave = {
              name: profile.fullName,
              school: profile.school,
              grade: profile.gradeLevel,
              age: profile.age,
              gender: profile.gender,
              subjects: profile.subjects || [],
              studyDays: profile.studySchedule?.days || [],
              
              // [FIX LỖI SPLIT Ở ĐÂY] Kiểm tra kỹ có string không mới split
              studyBlocks: (profile.studySchedule?.time && typeof profile.studySchedule.time === 'string') 
                ? profile.studySchedule.time.split(", ") 
                : [],
              
              studyStyle: (profile.studyStyle && typeof profile.studyStyle === 'string') 
                ? profile.studyStyle.split(", ") 
                : [],
              
              learningGoal: profile.learningGoals || [],
              achievement: profile.recentAchievement,
              bio: profile.bio,
              avatar: profile.avatar
            }
            localStorage.setItem("profileData", JSON.stringify(profileDataToSave))
          } else {
            // Nếu là user mới chưa có school -> Xóa đi để hiện bảng Setup
            localStorage.removeItem("profileData")
          }
        }
      }
    } catch (error) {
      console.error("Failed to load user profile:", error)
      // Nếu lỗi token hết hạn -> tự động logout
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