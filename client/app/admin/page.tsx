"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  Shield,
  Flag,
  Eye,
  AlertTriangle,
  MessageSquare,
  FileText,
  User,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { ModerationReviewDialog } from "../../components/moderation-review-dialog"
import { ViolationKeywordsManager } from "../../components/violation-keywords-manager"

interface AdminStats {
  pendingReports: number
  resolvedReports: number
  violationsToday: number
  activeUsers: number
  reportsByType: Record<string, number>
  reportsByStatus: Record<string, number>
}

interface ModerationReport {
  id: string
  type: string
  source: string
  targetId: string
  targetType: string
  reporterId: string
  status: string
  createdAt: string
  severity?: string
  violationCount?: number
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats>({
    pendingReports: 0,
    resolvedReports: 0,
    violationsToday: 0,
    activeUsers: 0,
    reportsByType: {},
    reportsByStatus: {},
  })
  const [reports, setReports] = useState<ModerationReport[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [filterType, setFilterType] = useState<string>("all")
  const [selectedReport, setSelectedReport] = useState<ModerationReport | null>(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8888"

  useEffect(() => {
    fetchStats()
    fetchReports()
  }, [filterStatus, filterType])

  const fetchStats = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/dashboard/stats`, {
        headers: {
          Authorization: `Bearer mock-admin-token`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(data.data)
      }
    } catch (error) {
      console.error("Error fetching stats:", error)
      // Use mock data if API fails
      const { mockAdminStats } = await import('@/lib/mock-admin-data')
      setStats(mockAdminStats)
    }
  }

  const fetchReports = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus !== "all") params.append("status", filterStatus)
      if (filterType !== "all") params.append("type", filterType)

      const response = await fetch(`${apiUrl}/admin/moderations?${params}`, {
        headers: {
          Authorization: `Bearer mock-admin-token`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setReports(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching reports:", error)
      // Use mock data if API fails
      const { getMockReports } = await import('@/lib/mock-admin-data')
      const mockReports = getMockReports({
        status: filterStatus !== 'all' ? filterStatus : undefined,
        type: filterType !== 'all' ? filterType : undefined,
      })
      setReports(mockReports)
    } finally {
      setLoading(false)
    }
  }

  const handleReviewReport = (report: ModerationReport) => {
    setSelectedReport(report)
    setReviewDialogOpen(true)
  }

  const handleReviewSubmitted = () => {
    fetchStats()
    fetchReports()
    toast.success("Đánh giá đã được gửi thành công")
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; icon: any }> = {
      PENDING: { variant: "secondary", icon: Clock },
      RESOLVED: { variant: "default", icon: CheckCircle },
      REJECTED: { variant: "destructive", icon: AlertCircle },
    }
    const config = variants[status] || variants.PENDING
    const Icon = config.icon
    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {status}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      SPAM: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
      HATE_SPEECH: "bg-red-500/10 text-red-700 dark:text-red-400",
      HARASSMENT: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
      INAPPROPRIATE_CONTENT: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
      SCAM: "bg-pink-500/10 text-pink-700 dark:text-pink-400",
      FAKE_INFORMATION: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    }
    return (
      <Badge className={colors[type] || "bg-gray-500/10 text-gray-700"}>
        {type.replace(/_/g, " ")}
      </Badge>
    )
  }

  const getTargetIcon = (targetType: string) => {
    const icons: Record<string, any> = {
      MESSAGE: MessageSquare,
      POST: FileText,
      COMMENT: MessageSquare,
      USER: User,
    }
    const Icon = icons[targetType] || AlertCircle
    return <Icon className="h-4 w-4" />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-card-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground">Quản lý moderation và báo cáo</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-border bg-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Chờ xử lý</p>
                  <p className="text-3xl font-bold text-card-foreground">{stats.pendingReports}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Đã giải quyết</p>
                  <p className="text-3xl font-bold text-card-foreground">{stats.resolvedReports}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Vi phạm hôm nay</p>
                  <p className="text-3xl font-bold text-card-foreground">{stats.violationsToday}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Người dùng hoạt động</p>
                  <p className="text-3xl font-bold text-card-foreground">{stats.activeUsers}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="reports" className="space-y-4">
          <TabsList className="bg-muted">
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <Flag className="h-4 w-4" />
              Báo cáo
            </TabsTrigger>
            <TabsTrigger value="keywords" className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Từ khóa vi phạm
            </TabsTrigger>
          </TabsList>

          <TabsContent value="reports" className="space-y-4">
            <Card className="border-border bg-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Danh sách báo cáo</CardTitle>
                    <CardDescription>Xem xét và xử lý các báo cáo vi phạm</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                        <SelectItem value="RESOLVED">Đã giải quyết</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Loại vi phạm" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value="SPAM">Spam</SelectItem>
                        <SelectItem value="HATE_SPEECH">Lời nói ghét</SelectItem>
                        <SelectItem value="HARASSMENT">Quấy rối</SelectItem>
                        <SelectItem value="INAPPROPRIATE_CONTENT">Nội dung không phù hợp</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Đang tải...</div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Không có báo cáo nào
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Đối tượng</TableHead>
                        <TableHead>Nguồn</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Ngày tạo</TableHead>
                        <TableHead className="text-right">Hành động</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((report) => (
                        <TableRow key={report.id}>
                          <TableCell className="font-mono text-xs">
                            {report.id.substring(0, 8)}...
                          </TableCell>
                          <TableCell>{getTypeBadge(report.type)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getTargetIcon(report.targetType)}
                              <span className="text-sm">{report.targetType}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{report.source}</Badge>
                          </TableCell>
                          <TableCell>{getStatusBadge(report.status)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(report.createdAt).toLocaleDateString("vi-VN")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReviewReport(report)}
                              disabled={report.status === "RESOLVED"}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Xem xét
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="keywords">
            <ViolationKeywordsManager apiUrl={apiUrl} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Review Dialog */}
      {selectedReport && (
        <ModerationReviewDialog
          open={reviewDialogOpen}
          onOpenChange={setReviewDialogOpen}
          report={selectedReport}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}
    </div>
  )
}
