"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { GraduationCap, Eye, EyeOff, Info, CheckCircle2, Mail, AlertCircle, Loader2 } from "lucide-react"
import { authService } from "@/lib/auth" // <--- Import AuthService để gọi API

export default function SignupPage() {
  const router = useRouter()
  
  // State quản lý hiển thị
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showVerification, setShowVerification] = useState(false) // Hiển thị màn hình check mail
  
  // State quản lý dữ liệu và lỗi
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([]) // Lưu danh sách lỗi (VD: pass yếu, email trùng)
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })

  // Hàm điền nhanh 
  const fillDemoData = () => {
    setFormData({
      name: "Nguyễn Văn Test",
      email: `test${Math.floor(Math.random() * 1000)}@gmail.com`, // Random để tránh trùng khi test
      password: "Admin@123", // Pass mạnh chuẩn
      confirmPassword: "Admin@123",
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors([]) 
    setLoading(true)

    // 1. Validate Client: Check mật khẩu trùng khớp
    if (formData.password !== formData.confirmPassword) {
      setErrors(["Mật khẩu xác nhận không khớp!"])
      setLoading(false)
      return
    }

    try {
      // 2. GỌI API ĐĂNG KÝ THẬT
      await authService.register({
        email: formData.email,
        password: formData.password,
        fullName: formData.name
      })

      // 3. Nếu thành công -> Chuyển sang màn hình thông báo check mail
      setShowVerification(true)

    } catch (err: any) {
      // 4. XỬ LÝ LỖI TỪ BACKEND HIỆN RA UI
      const message = err.response?.data?.message || "Đăng ký thất bại."
      
      // Backend NestJS (class-validator) thường trả về mảng các lỗi (VD: password too weak...)
      if (Array.isArray(message)) {
        setErrors(message)
      } else {
        setErrors([message])
      }
    } finally {
      setLoading(false)
    }
  }

  // --- MÀN HÌNH 2: THÔNG BÁO CHECK MAIL (Sau khi đăng ký thành công) ---
  if (showVerification) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-yellow-50 via-white to-orange-50 px-4 py-8">
        <Card className="w-full max-w-md border-border bg-card shadow-xl animate-in fade-in zoom-in duration-300">
          <CardHeader className="text-center space-y-2">
            <div className="flex justify-center mb-2">
              <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
                <Mail className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-card-foreground">Verify Your Email</CardTitle>
            <CardDescription className="text-muted-foreground">
              We've sent a verification link to your email
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-center text-blue-900 font-medium mb-2">{formData.email}</p>
              <p className="text-xs text-center text-blue-700">
                Please check your inbox and click the verification link to activate your account.
              </p>
            </div>

            <div className="space-y-3 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Check your inbox (and spam folder)</span>
              </p>
              <p className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Click the verification link in the email</span>
              </p>
              <p className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Come back here and Log In</span>
              </p>
            </div>

            <div className="pt-4 border-t border-border">
              <Button
                onClick={() => router.push("/login")}
                className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Go to Login Page
              </Button>
            </div>

            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-2">Didn't receive the email?</p>
              {/* Nút Resend này sau này có thể làm chức năng gửi lại mail */}
              <Button variant="link" size="sm" className="text-primary h-auto p-0" onClick={() => alert("Please check Spam folder or wait a few minutes.")}>
                Resend verification email
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // --- MÀN HÌNH 1: FORM ĐĂNG KÝ ---
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-yellow-50 via-white to-orange-50 px-4 py-8">
      <Card className="w-full max-w-md border-border bg-card shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-card-foreground">Create Account</CardTitle>
          <CardDescription className="text-muted-foreground">
            Join Study Buddy Match and find your perfect study partner
          </CardDescription>
        </CardHeader>
        <CardContent>
          
          {/* --- KHU VỰC HIỂN THỊ LỖI --- */}
          {errors.length > 0 && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg animate-in fade-in slide-in-from-top-2">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-red-800 mb-1">Đăng ký thất bại</h4>
                  <ul className="list-disc list-inside text-sm text-red-600 space-y-1">
                    {errors.map((err, index) => (
                      <li key={index}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
          {/* --------------------------- */}

          <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="flex-1 text-sm">
                <p className="font-semibold text-card-foreground mb-1">Quick Test Signup</p>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={fillDemoData}
                  className="h-auto p-0 text-primary font-medium"
                >
                  Click to auto-fill demo data
                </Button>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-card-foreground">
                Full Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Nguyễn Văn A"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-background border-border text-foreground"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-card-foreground">
                Email
              </Label>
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
              <Label htmlFor="password" className="text-card-foreground">
                Password
              </Label>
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
              <p className="text-[11px] text-muted-foreground">
                Must be at least 8 characters, include uppercase, number, and special character.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-card-foreground">
                Confirm Password
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="bg-background border-border text-foreground pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              By signing up, you agree to our{" "}
              <Link href="/terms" className="text-primary hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-primary hover:underline">
                Privacy Policy
              </Link>
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Already have an account? </span>
            <Link href="/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </div>
          
          {/* Social Login giữ nguyên */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or sign up with</span>
              </div>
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