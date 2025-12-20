"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck, User, FileText } from "lucide-react"
import { authService } from "@/lib/auth"
import { useRouter } from "next/navigation"

export default function SettingsPage() {
  const router = useRouter()

  const [currentPass, setCurrentPass] = useState("")
  const [newPass, setNewPass] = useState("")
  const [confirmPass, setConfirmPass] = useState("")

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  // 1. [MỚI] Thêm state để điều khiển việc hiện pass xác nhận
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    if (newPass !== confirmPass) {
      setError("Mật khẩu xác nhận không khớp.")
      setLoading(false)
      return
    }

    try {
      await authService.changePassword(currentPass, newPass)
      setSuccess("Đổi mật khẩu thành công!")
      setCurrentPass("")
      setNewPass("")
      setConfirmPass("")
    } catch (err: any) {
      const msg = err.response?.data?.message
      setError(Array.isArray(msg) ? msg[0] : msg || "Đổi mật khẩu thất bại.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-10 px-4 min-h-screen bg-gray-50/50">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900">Settings</h1>

        <div className="grid gap-8 md:grid-cols-[250px_1fr]">
          <nav className="flex flex-col space-y-2">
            <Button
              variant="ghost"
              className="justify-start font-medium text-muted-foreground hover:bg-gray-100"
              onClick={() => router.push('/profile-setup')}
            >
              <User className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
            <Button
              variant="secondary"
              className="justify-start font-semibold bg-white border shadow-sm"
            >
              <LockKeyhole className="mr-2 h-4 w-4 text-primary" />
              Security
            </Button>
            <Button
              variant="ghost"
              className="justify-start font-medium text-muted-foreground hover:bg-gray-100"
              onClick={() => router.push('/my-reports')}
            >
              <FileText className="mr-2 h-4 w-4" />
              View my reports
            </Button>
          </nav>

          <div className="space-y-6">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Ensure your account is secure by using a strong password.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200 animate-in fade-in">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm rounded-md border border-green-200 flex items-center gap-2 animate-in fade-in">
                    <ShieldCheck className="h-4 w-4" />
                    {success}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                  {/* Current Password */}
                  <div className="space-y-2">
                    <Label>Current Password</Label>
                    <div className="relative">
                      <Input
                        type={showCurrent ? "text" : "password"}
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        required
                        className="bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrent(!showCurrent)}
                        className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                      >
                        {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-2">
                    <Label>New Password</Label>
                    <div className="relative">
                      <Input
                        type={showNew ? "text" : "password"}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="Min 8 chars, uppercase & special char"
                        required
                        className="bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew(!showNew)}
                        className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                      >
                        {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm New Password - [MỚI] Đã thêm nút hiện mật khẩu */}
                  <div className="space-y-2">
                    <Label>Confirm New Password</Label>
                    <div className="relative">
                      <Input
                        type={showConfirm ? "text" : "password"} // Đổi type dựa trên state
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        required
                        className="bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)} // Toggle state
                        className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button type="submit" disabled={loading} className="w-full md:w-auto">
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        "Update Password"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}