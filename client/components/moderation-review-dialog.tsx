'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  AlertCircle,
  Loader2,
  Ban,
  AlertTriangle,
  Volume2,
  Trash2,
  CheckCircle,
  MessageSquare,
  FileText,
  User,
} from 'lucide-react'
import { toast } from 'sonner'

export enum ModerationAction {
  WARN = 'WARN',
  BAN = 'BAN',
  MUTE = 'MUTE',
  DELETE_CONTENT = 'DELETE_CONTENT',
  NONE = 'NONE',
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
  reason?: string
}

interface ModerationReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  report: ModerationReport
  onReviewSubmitted?: () => void
}

export function ModerationReviewDialog({
  open,
  onOpenChange,
  report,
  onReviewSubmitted,
}: ModerationReviewDialogProps) {
  const [action, setAction] = React.useState<ModerationAction | ''>('')
  const [note, setNote] = React.useState('')
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!action) {
      toast.error('Vui lòng chọn hành động')
      return
    }

    setIsSubmitting(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8888'

      const response = await fetch(`${apiUrl}/admin/moderations/${report.id}/review`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-admin-token',
        },
        body: JSON.stringify({
          action,
          note: note || undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Không thể gửi đánh giá')
      }

      toast.success('Đánh giá đã được gửi thành công')

      setAction('')
      setNote('')
      onOpenChange(false)

      if (onReviewSubmitted) {
        onReviewSubmitted()
      }
    } catch (error) {
      console.error('Lỗi gửi đánh giá:', error)
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể gửi đánh giá. Vui lòng thử lại.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const actionLabels: Record<ModerationAction, { label: string; icon: any; color: string }> = {
    [ModerationAction.WARN]: {
      label: 'Cảnh báo người dùng',
      icon: AlertTriangle,
      color: 'text-yellow-600'
    },
    [ModerationAction.BAN]: {
      label: 'Cấm tài khoản',
      icon: Ban,
      color: 'text-red-600'
    },
    [ModerationAction.MUTE]: {
      label: 'Tắt tiếng người dùng',
      icon: Volume2,
      color: 'text-orange-600'
    },
    [ModerationAction.DELETE_CONTENT]: {
      label: 'Xóa nội dung',
      icon: Trash2,
      color: 'text-purple-600'
    },
    [ModerationAction.NONE]: {
      label: 'Không hành động (Từ chối báo cáo)',
      icon: CheckCircle,
      color: 'text-green-600'
    },
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      SPAM: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
      HATE_SPEECH: 'bg-red-500/10 text-red-700 dark:text-red-400',
      HARASSMENT: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
      INAPPROPRIATE_CONTENT: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
      SCAM: 'bg-pink-500/10 text-pink-700 dark:text-pink-400',
      FAKE_INFORMATION: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
      OTHER: 'bg-gray-500/10 text-gray-700 dark:text-gray-400',
    }
    return (
      <Badge className={colors[type] || 'bg-gray-500/10 text-gray-700'}>
        {type.replace(/_/g, ' ')}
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Xem xét báo cáo vi phạm</DialogTitle>
          <DialogDescription>
            Đánh giá báo cáo và quyết định hành động phù hợp
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Report Details */}
          <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">ID báo cáo:</span>
              <span className="text-sm font-mono">{report.id.substring(0, 16)}...</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Loại vi phạm:</span>
              {getTypeBadge(report.type)}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Đối tượng:</span>
              <div className="flex items-center gap-2">
                {getTargetIcon(report.targetType)}
                <span className="text-sm">{report.targetType}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Nguồn:</span>
              <Badge variant="outline">{report.source}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Ngày tạo:</span>
              <span className="text-sm">
                {new Date(report.createdAt).toLocaleString('vi-VN')}
              </span>
            </div>
            {report.severity && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Mức độ:</span>
                <Badge
                  variant={
                    report.severity === 'critical' ? 'destructive' :
                      report.severity === 'high' ? 'destructive' :
                        report.severity === 'medium' ? 'secondary' : 'outline'
                  }
                >
                  {report.severity.toUpperCase()}
                </Badge>
              </div>
            )}
            {report.reason && (
              <div className="pt-2 border-t border-border">
                <span className="text-sm font-medium text-muted-foreground block mb-1">
                  Lý do báo cáo:
                </span>
                <p className="text-sm text-foreground">{report.reason}</p>
              </div>
            )}
          </div>

          {/* Action Selection */}
          <div className="space-y-2">
            <Label htmlFor="action">Hành động *</Label>
            <Select
              value={action}
              onValueChange={(value) => setAction(value as ModerationAction)}
              required
            >
              <SelectTrigger id="action">
                <SelectValue placeholder="Chọn hành động" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(actionLabels).map(([value, config]) => {
                  const Icon = config.icon
                  return (
                    <SelectItem key={value} value={value}>
                      <div className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 ${config.color}`} />
                        <span>{config.label}</span>
                      </div>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note">Ghi chú (Tùy chọn)</Label>
            <Textarea
              id="note"
              placeholder="Thêm ghi chú về quyết định của bạn..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
            />
          </div>

          {/* Warning */}
          <div className="flex items-start gap-2 rounded-md bg-yellow-50 dark:bg-yellow-950/20 p-3 text-sm">
            <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
            <p className="text-yellow-800 dark:text-yellow-200">
              Hành động này sẽ ảnh hưởng đến người dùng. Vui lòng xem xét cẩn thận trước khi quyết định.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || !action}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                'Xác nhận'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
