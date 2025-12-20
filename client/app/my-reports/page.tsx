'use client'

import * as React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Loader2, Trash2, Edit, AlertCircle, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'

interface Report {
    id: string
    type: string
    targetType: string
    targetId: string
    reason?: string
    details?: string
    status: 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED'
    createdAt: string
    updatedAt: string
}

export default function MyReportsPage() {
    const [reports, setReports] = React.useState<Report[]>([])
    const [loading, setLoading] = React.useState(true)
    const [editingReport, setEditingReport] = React.useState<Report | null>(null)
    const [editReason, setEditReason] = React.useState('')
    const [editDetails, setEditDetails] = React.useState('')
    const [isUpdating, setIsUpdating] = React.useState(false)
    const [deletingId, setDeletingId] = React.useState<string | null>(null)

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8888'

    React.useEffect(() => {
        fetchReports()
    }, [])

    const fetchReports = async () => {
        setLoading(true)
        try {
            const response = await fetch(`${apiUrl}/reports/my-reports`, {
                headers: {
                    // In production, add Authorization header
                    // 'Authorization': `Bearer ${token}`,
                },
            })
            if (response.ok) {
                const data = await response.json()
                setReports(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching reports:', error)
            toast.error('Failed to load reports')
        } finally {
            setLoading(false)
        }
    }

    const handleEdit = (report: Report) => {
        setEditingReport(report)
        setEditReason(report.reason || '')
        setEditDetails(report.details || '')
    }

    const handleUpdate = async () => {
        if (!editingReport) return

        setIsUpdating(true)
        try {
            const response = await fetch(`${apiUrl}/reports/${editingReport.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    reason: editReason,
                    details: editDetails,
                }),
            })

            if (response.ok) {
                toast.success('Report updated successfully')
                setEditingReport(null)
                fetchReports()
            } else {
                const error = await response.json()
                throw new Error(error.message || 'Failed to update report')
            }
        } catch (error) {
            console.error('Error updating report:', error)
            toast.error(error instanceof Error ? error.message : 'Failed to update report')
        } finally {
            setIsUpdating(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this report?')) return

        setDeletingId(id)
        try {
            const response = await fetch(`${apiUrl}/reports/${id}`, {
                method: 'DELETE',
            })

            if (response.ok) {
                toast.success('Report deleted successfully')
                fetchReports()
            } else {
                const error = await response.json()
                throw new Error(error.message || 'Failed to delete report')
            }
        } catch (error) {
            console.error('Error deleting report:', error)
            toast.error(error instanceof Error ? error.message : 'Failed to delete report')
        } finally {
            setDeletingId(null)
        }
    }

    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
            PENDING: 'secondary',
            UNDER_REVIEW: 'default',
            RESOLVED: 'outline',
            DISMISSED: 'destructive',
        }
        return <Badge variant={variants[status] || 'default'}>{status.replace('_', ' ')}</Badge>
    }

    const canEdit = (report: Report) => {
        return report.status === 'PENDING'
    }

    return (
        <div className="container mx-auto py-8 px-4">
            <div className="mb-6">
                <h1 className="text-3xl font-bold mb-2">My Reports</h1>
                <p className="text-muted-foreground">
                    View and manage your submitted reports
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Report History</CardTitle>
                    <CardDescription>
                        {reports.length} report{reports.length !== 1 ? 's' : ''} submitted
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                            <p className="text-muted-foreground">Loading reports...</p>
                        </div>
                    ) : reports.length === 0 ? (
                        <div className="text-center py-8">
                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                            <p className="text-muted-foreground">No reports submitted yet</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Target</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Submitted</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reports.map((report) => (
                                        <TableRow key={report.id}>
                                            <TableCell>
                                                <Badge variant="outline">{report.type.replace('_', ' ')}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    <div className="font-medium">{report.targetType}</div>
                                                    <div className="text-muted-foreground text-xs truncate max-w-[200px]">
                                                        {report.targetId}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>{getStatusBadge(report.status)}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    {canEdit(report) && (
                                                        <>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleEdit(report)}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleDelete(report.id)}
                                                                disabled={deletingId === report.id}
                                                            >
                                                                {deletingId === report.id ? (
                                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Trash2 className="h-4 w-4" />
                                                                )}
                                                            </Button>
                                                        </>
                                                    )}
                                                    {!canEdit(report) && (
                                                        <span className="text-xs text-muted-foreground">
                                                            Cannot edit
                                                        </span>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Edit Dialog */}
            <Dialog open={!!editingReport} onOpenChange={(open) => !open && setEditingReport(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Report</DialogTitle>
                        <DialogDescription>
                            Update your report details. You can only edit pending reports.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-reason">Reason</Label>
                            <Textarea
                                id="edit-reason"
                                value={editReason}
                                onChange={(e) => setEditReason(e.target.value)}
                                rows={3}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-details">Additional Details</Label>
                            <Textarea
                                id="edit-details"
                                value={editDetails}
                                onChange={(e) => setEditDetails(e.target.value)}
                                rows={4}
                            />
                        </div>
                        <div className="flex items-start gap-2 rounded-md bg-yellow-50 dark:bg-yellow-950/20 p-3 text-sm">
                            <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
                            <p className="text-yellow-800 dark:text-yellow-200">
                                Once a report is under review, you cannot edit or delete it.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setEditingReport(null)}
                            disabled={isUpdating}
                        >
                            Cancel
                        </Button>
                        <Button onClick={handleUpdate} disabled={isUpdating}>
                            {isUpdating ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                'Update Report'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
