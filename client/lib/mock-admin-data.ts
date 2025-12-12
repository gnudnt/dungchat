// Mock data for admin dashboard when database is not available

export interface MockModerationReport {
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

export const mockAdminStats = {
  pendingReports: 15,
  resolvedReports: 142,
  violationsToday: 8,
  activeUsers: 1247,
  reportsByType: {
    SPAM: 45,
    HATE_SPEECH: 12,
    HARASSMENT: 8,
    INAPPROPRIATE_CONTENT: 23,
    SCAM: 5,
    FAKE_INFORMATION: 7,
  },
  reportsByStatus: {
    PENDING: 15,
    RESOLVED: 142,
    REJECTED: 8,
  },
}

export const mockModerationReports: MockModerationReport[] = [
  {
    id: 'mod-001-abc-def-ghi',
    type: 'SPAM',
    source: 'USER_REPORT',
    targetId: 'msg-123',
    targetType: 'MESSAGE',
    reporterId: 'user-456',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    severity: 'medium',
    violationCount: 2,
    reason: 'Tin nhắn chứa nhiều link spam và nội dung quảng cáo',
  },
  {
    id: 'mod-002-abc-def-ghi',
    type: 'HATE_SPEECH',
    source: 'SYSTEM_SCAN',
    targetId: 'post-789',
    targetType: 'POST',
    reporterId: 'system',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    severity: 'high',
    violationCount: 4,
    reason: 'Phát hiện từ ngữ kỳ thị và lời nói ghét',
  },
  {
    id: 'mod-003-abc-def-ghi',
    type: 'HARASSMENT',
    source: 'USER_REPORT',
    targetId: 'user-321',
    targetType: 'USER',
    reporterId: 'user-654',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    severity: 'critical',
    violationCount: 5,
    reason: 'Người dùng liên tục gửi tin nhắn quấy rối và đe dọa',
  },
  {
    id: 'mod-004-abc-def-ghi',
    type: 'INAPPROPRIATE_CONTENT',
    source: 'USER_REPORT',
    targetId: 'comment-555',
    targetType: 'COMMENT',
    reporterId: 'user-777',
    status: 'RESOLVED',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    severity: 'medium',
    violationCount: 1,
    reason: 'Bình luận chứa nội dung không phù hợp với cộng đồng',
  },
  {
    id: 'mod-005-abc-def-ghi',
    type: 'SCAM',
    source: 'SYSTEM_SCAN',
    targetId: 'msg-888',
    targetType: 'MESSAGE',
    reporterId: 'system',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    severity: 'high',
    violationCount: 3,
    reason: 'Phát hiện nội dung lừa đảo và phishing',
  },
  {
    id: 'mod-006-abc-def-ghi',
    type: 'FAKE_INFORMATION',
    source: 'USER_REPORT',
    targetId: 'post-999',
    targetType: 'POST',
    reporterId: 'user-111',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    severity: 'medium',
    violationCount: 2,
    reason: 'Bài viết chứa thông tin sai lệch và không chính xác',
  },
  {
    id: 'mod-007-abc-def-ghi',
    type: 'SPAM',
    source: 'USER_REPORT',
    targetId: 'msg-222',
    targetType: 'MESSAGE',
    reporterId: 'user-333',
    status: 'RESOLVED',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    severity: 'low',
    violationCount: 1,
    reason: 'Tin nhắn spam quảng cáo sản phẩm',
  },
  {
    id: 'mod-008-abc-def-ghi',
    type: 'HARASSMENT',
    source: 'USER_REPORT',
    targetId: 'comment-444',
    targetType: 'COMMENT',
    reporterId: 'user-555',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    severity: 'high',
    violationCount: 3,
    reason: 'Bình luận có tính chất quấy rối và xúc phạm',
  },
]

export function getMockReports(filters?: {
  status?: string
  type?: string
}): MockModerationReport[] {
  let filtered = [...mockModerationReports]

  if (filters?.status && filters.status !== 'all') {
    filtered = filtered.filter((r) => r.status === filters.status)
  }

  if (filters?.type && filters.type !== 'all') {
    filtered = filtered.filter((r) => r.type === filters.type)
  }

  return filtered
}
