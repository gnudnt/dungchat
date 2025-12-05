"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { authService } from "@/lib/auth"
import { useRouter } from "next/navigation"

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null
  login: (data: any) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const storedUser = authService.getCurrentUser()
    if (storedUser) {
      setUser(storedUser)
    }
    setLoading(false)
  }, [])

  const login = async (data: any) => {
    // 1. Gọi API đăng nhập thật từ Backend
    const res = await authService.login(data)
    setUser(res.user)

    // 2. [SỬA ĐỔI QUAN TRỌNG] 
    // Chỉ đánh dấu là đã Login, KHÔNG TẠO DỮ LIỆU PROFILE GIẢ NỮA.
    // Để khi vào trang Home, nó tự phát hiện thiếu Profile và hiện bảng Create Profile.
    if (typeof window !== "undefined") {
      localStorage.setItem("isLoggedIn", "true") // Đánh dấu đã đăng nhập
    }

    // 3. Chuyển hướng vào Home
    router.push("/home")
  }

  const logout = () => {
    authService.logout()
    setUser(null)
    
    // Xóa sạch mọi thứ khi logout
    if (typeof window !== "undefined") {
      localStorage.removeItem("profileData")
      localStorage.removeItem("isLoggedIn")
    }
    
    router.push("/login")
  }

  return <AuthContext.Provider value={{ user, login, logout, loading }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}