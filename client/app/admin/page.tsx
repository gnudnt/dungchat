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
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Activity,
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
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { mockTimeSeriesData, mockReportTypeData, type TrendStats } from "@/lib/mock-admin-data"

interface TrendItem {
  name: string
  count: number
  percentage: number
}

interface AdminStats {
  pendingReports: number
  resolvedReports: number
  violationsToday: number
  activeUsers: number
  reportsByType: Record<string, number>
  reportsByStatus: Record<string, number>
  popularSubjects: TrendItem[]
  popularLevels: TrendItem[]
  popularLearningGoals: TrendItem[]
  popularStudyStyles: TrendItem[]
  trends?: {
    pendingReports: TrendStats
    resolvedReports: TrendStats
    violationsToday: TrendStats
    activeUsers: TrendStats
  }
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
    popularSubjects: [],
    popularLevels: [],
    popularLearningGoals: [],
    popularStudyStyles: [],
  })
  const [reports, setReports] = useState<ModerationReport[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [filterType, setFilterType] = useState<string>("all")
  const [selectedReport, setSelectedReport] = useState<ModerationReport | null>(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [timePeriod, setTimePeriod] = useState<string>("30d")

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
      OTHER: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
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

  // Prepare chart data
  const userGrowthData = mockTimeSeriesData.slice(-30)

  const reportStatusData = [
    { name: 'Chờ xử lý', value: stats.reportsByStatus.PENDING || 0, color: '#eab308' },
    { name: 'Đã giải quyết', value: stats.reportsByStatus.RESOLVED || 0, color: '#22c55e' },
    { name: 'Từ chối', value: stats.reportsByStatus.REJECTED || 0, color: '#ef4444' },
  ]

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg shadow-lg p-3">
          <p className="font-medium text-sm mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  // Stat card component with trends
  const StatCard = ({
    title,
    value,
    icon: Icon,
    trend,
    iconBgColor,
    iconColor
  }: {
    title: string
    value: number
    icon: any
    trend?: TrendStats
    iconBgColor: string
    iconColor: string
  }) => (
    <Card className="border-border bg-card hover:shadow-lg transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <p className="text-3xl font-bold text-card-foreground mb-2">{value}</p>
            {trend && (
              <div className="flex items-center gap-1">
                {trend.isPositive ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span className={`text-xs font-medium ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                  {trend.changePercentage > 0 ? '+' : ''}{trend.changePercentage}%
                </span>
                <span className="text-xs text-muted-foreground">vs trước đó</span>
              </div>
            )}
          </div>
          <div className={`h-14 w-14 rounded-full ${iconBgColor} flex items-center justify-center`}>
            <Icon className={`h-7 w-7 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-card-foreground">Admin Dashboard</h1>
                <p className="text-muted-foreground">Quản lý moderation và phân tích dữ liệu</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select value={timePeriod} onValueChange={setTimePeriod}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">7 ngày</SelectItem>
                  <SelectItem value="30d">30 ngày</SelectItem>
                  <SelectItem value="90d">90 ngày</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Chờ xử lý"
            value={stats.pendingReports}
            icon={Clock}
            trend={stats.trends?.pendingReports}
            iconBgColor="bg-yellow-500/10"
            iconColor="text-yellow-600"
          />
          <StatCard
            title="Đã giải quyết"
            value={stats.resolvedReports}
            icon={CheckCircle}
            trend={stats.trends?.resolvedReports}
            iconBgColor="bg-green-500/10"
            iconColor="text-green-600"
          />
          <StatCard
            title="Vi phạm hôm nay"
            value={stats.violationsToday}
            icon={AlertTriangle}
            trend={stats.trends?.violationsToday}
            iconBgColor="bg-red-500/10"
            iconColor="text-red-600"
          />
          <StatCard
            title="Người dùng hoạt động"
            value={stats.activeUsers}
            icon={Users}
            trend={stats.trends?.activeUsers}
            iconBgColor="bg-blue-500/10"
            iconColor="text-blue-600"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* User Growth Chart */}
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    Tăng trưởng người dùng
                  </CardTitle>
                  <CardDescription>Số lượng người dùng hoạt động theo thời gian</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={userGrowthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => new Date(value).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="activeUsers"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Người dùng hoạt động"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="newUsers"
                    stroke="#22c55e"
                    strokeWidth={2}
                    name="Người dùng mới"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Report Types Bar Chart */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Báo cáo theo loại vi phạm
              </CardTitle>
              <CardDescription>Phân bố các loại vi phạm được báo cáo</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={mockReportTypeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="type"
                    tick={{ fontSize: 11 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Số lượng" radius={[8, 8, 0, 0]}>
                    {mockReportTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Report Status Pie Chart */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5 text-primary" />
                Trạng thái báo cáo
              </CardTitle>
              <CardDescription>Phân bố trạng thái xử lý báo cáo</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={reportStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {reportStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Subject Trends Area Chart */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📚 Xu hướng môn học
              </CardTitle>
              <CardDescription>Top 5 môn học phổ biến nhất</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={stats.popularSubjects.slice(0, 5)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#8b5cf6"
                    fill="#8b5cf6"
                    fillOpacity={0.6}
                    name="Số người dùng"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Section - Horizontal Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          {/* Popular Levels */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">🎓 Cấp độ học phổ biến</CardTitle>
              <CardDescription>Phân bố theo cấp độ học</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.popularLevels && stats.popularLevels.length > 0 ? (
                <div className="space-y-3">
                  {stats.popularLevels.map((item, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-muted-foreground">{item.count} users ({item.percentage}%)</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Chưa có dữ liệu</p>
              )}
            </CardContent>
          </Card>

          {/* Popular Learning Goals */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">🎯 Mục tiêu học tập</CardTitle>
              <CardDescription>Mục tiêu được chọn nhiều nhất</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.popularLearningGoals && stats.popularLearningGoals.length > 0 ? (
                <div className="space-y-3">
                  {stats.popularLearningGoals.map((item, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-muted-foreground">{item.count} users ({item.percentage}%)</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Chưa có dữ liệu</p>
              )}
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
                        <SelectItem value="SCAM">Lừa đảo</SelectItem>
                        <SelectItem value="FAKE_INFORMATION">Thông tin giả mạo</SelectItem>
                        <SelectItem value="OTHER">Khác</SelectItem>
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
