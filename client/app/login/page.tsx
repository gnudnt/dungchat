"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { GraduationCap, Eye, EyeOff, Info, AlertCircle } from "lucide-react"
import { useAuth } from "@/context/AuthContext"

export default function LoginPage() {
  const { login } = useAuth()
  
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("") 
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })

  // Điền nhanh thông tin test
  const fillDemoCredentials = () => {
    setFormData({
      email: "demo@gmail.com", 
      password: "Admin@123",  
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("") 
    setLoading(true)

    try {
      await login({
        email: formData.email,
        password: formData.password,
      })
      // Thành công -> AuthContext tự redirect
    } catch (err: any) {
      console.log("Lỗi đăng nhập:", err.response) // [Debug] Xem lỗi trong Console F12

      // Lấy thông báo lỗi từ Backend
      const serverMsg = err.response?.data?.message
      const serverError = err.response?.data?.error

      // Ưu tiên hiển thị message cụ thể
      if (serverMsg) {
        if (Array.isArray(serverMsg)) {
           setError(serverMsg[0]) // Lỗi validate thường là mảng
        } else {
           setError(serverMsg) // Lỗi string bình thường
        }
      } else if (serverError) {
        setError(serverError) // Fallback sang lỗi chung
      } else {
        setError("Không thể kết nối đến server. Vui lòng thử lại.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-yellow-50 via-white to-orange-50 px-4 py-8">
      <Card className="w-full max-w-md border-border bg-card shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-card-foreground">Welcome Back</CardTitle>
          <CardDescription className="text-muted-foreground">Sign in to continue your learning journey</CardDescription>
        </CardHeader>
        <CardContent>
          
          {/* --- KHU VỰC HIỂN THỊ LỖI (MÀU ĐỎ) --- */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-red-800">Đăng nhập thất bại</h4>
                <p className="text-sm text-red-600 mt-1">{error}</p>
              </div>
            </div>
          )}
          {/* ------------------------------------- */}

          <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="flex-1 text-sm">
                <p className="font-semibold text-card-foreground mb-1">Demo Test Account</p>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p><span className="font-medium">Email:</span> demo@gmail.com</p>
                  <p><span className="font-medium">Password:</span> Admin@123</p>
                </div>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={fillDemoCredentials}
                  className="h-auto p-0 mt-1 text-primary font-medium"
                >
                  Click to auto-fill
                </Button>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-card-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="student@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="bg-background border-border text-foreground"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-card-foreground">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="bg-background border-border text-foreground pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
                <input type="checkbox" className="rounded border-border" />
                Remember me
              </label>
              <Link href="/forgot-password" className="text-primary hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? "Checking..." : "Sign In"}
            </Button>
          </form>

          {/* Footer & Social */}
          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Don't have an account? </span>
            <Link href="/signup" className="text-primary font-semibold hover:underline">Sign up</Link>
          </div>
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">Or continue with</span></div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button variant="outline" className="border-border bg-background hover:bg-secondary">Google</Button>
              <Button variant="outline" className="border-border bg-background hover:bg-secondary">GitHub</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}