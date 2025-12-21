'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Upload, Download, Trash2, Send, Paperclip, X, Edit } from 'lucide-react';
import Link from 'next/link';
import Cookies from 'js-cookie';

interface Post {
    id: string;
    content: string;
    createdAt: string;
    author: {
        id: string;
        email: string;
        profile?: {
            bio?: string;
        };
    };
    postAttachments: Array<{
        id: string;
        fileName: string;
        fileUrl: string;
        fileType: string;
        fileSize: string;
    }>;
    comments: Comment[];
}

interface Comment {
    id: string;
    content: string;
    createdAt: string;
    fileName?: string;
    fileUrl?: string;
    user: {
        id: string;
        email: string;
    };
}

export default function CommunityPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Create post dialog state
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [postContent, setPostContent] = useState('');
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Edit post dialog state
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<Post | null>(null);
    const [editContent, setEditContent] = useState('');

    // Fetch posts on mount
    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/community');
            if (!res.ok) throw new Error('Failed to fetch posts');
            const data = await res.json();
            setPosts(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const totalSize = files.reduce((sum, f) => sum + f.size, 0);

        if (totalSize > 10 * 1024 * 1024) {
            alert('Total file size cannot exceed 10MB');
            return;
        }

        setSelectedFiles(files);
    };

    const handleCreatePost = async () => {
        if (!postContent.trim()) {
            alert('Please enter post content');
            return;
        }

        try {
            setLoading(true);
            const formData = new FormData();
            formData.append('content', postContent);

            selectedFiles.forEach(file => {
                formData.append('files', file);
            });

            const token = Cookies.get('accessToken');
            const res = await fetch('/api/community', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) throw new Error('Failed to create post');

            // Reset and refresh
            setPostContent('');
            setSelectedFiles([]);
            setCreateDialogOpen(false);
            fetchPosts();
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddComment = async (postId: string, content: string, file?: File) => {
        if (!content.trim()) return;

        try {
            const formData = new FormData();
            formData.append('content', content);
            if (file) {
                formData.append('file', file);
            }

            const token = Cookies.get('accessToken');
            const res = await fetch(`/api/community/${postId}/comment`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) throw new Error('Failed to add comment');

            fetchPosts();
        } catch (e: any) {
            setError(e.message);
        }
    };

    const handleEditPost = async (post: Post) => {
        setEditingPost(post);
        setEditContent(post.content);
        setEditDialogOpen(true);
    };

    const handleSaveEdit = async () => {
        if (!editingPost || !editContent.trim()) return;

        try {
            setLoading(true);
            const token = Cookies.get('accessToken');
            const res = await fetch(`/api/community/${editingPost.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ content: editContent }),
            });

            if (!res.ok) throw new Error('Failed to update post');

            setEditDialogOpen(false);
            setEditingPost(null);
            setEditContent('');
            fetchPosts();
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePost = async (postId: string) => {
        if (!confirm('Delete this post?')) return;

        try {
            const token = Cookies.get('accessToken');
            const res = await fetch(`/api/community/${postId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!res.ok) throw new Error('Failed to delete post');

            fetchPosts();
        } catch (e: any) {
            setError(e.message);
        }
    };

    const formatFileSize = (bytes: string) => {
        const size = parseInt(bytes);
        if (size < 1024) return size + ' B';
        if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
        return (size / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="max-w-6xl mx-auto p-6">
                {/* Tab Navigation */}
                <div className="flex gap-6 border-b border-gray-300 dark:border-gray-700 mb-6">
                    <Link
                        href="/community"
                        className="pb-3 px-2 font-semibold text-blue-600 border-b-2 border-blue-600"
                    >
                        Post
                    </Link>
                    <Link
                        href="/resource"
                        className="pb-3 px-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                    >
                        Upload Document
                    </Link>
                </div>

                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Community
                    </h1>
                    <Button onClick={() => setCreateDialogOpen(true)}>
                        Create Post
                    </Button>
                </div>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {error}
                    </div>
                )}

                {/* Posts Feed */}
                <div className="space-y-4">
                    {loading && posts.length === 0 && (
                        <div className="text-center py-12 text-gray-500">Loading...</div>
                    )}

                    {posts.map(post => (
                        <PostCard
                            key={post.id}
                            post={post}
                            onAddComment={handleAddComment}
                            onEdit={handleEditPost}
                            onDelete={handleDeletePost}
                            formatDate={formatDate}
                            formatFileSize={formatFileSize}
                        />
                    ))}
                </div>

                {/* Create Post Dialog */}
                <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                    <DialogContent className="sm:max-w-[600px]">
                        <div className="space-y-4">
                            <h2 className="text-2xl font-bold">Create Post</h2>

                            <Textarea
                                placeholder="What's on your mind?"
                                value={postContent}
                                onChange={(e) => setPostContent(e.target.value)}
                                rows={5}
                                className="w-full"
                            />

                            {/* File Selection */}
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                onChange={handleFileSelect}
                                className="hidden"
                            />

                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload className="w-4 h-4 mr-2" />
                                Add Files ({selectedFiles.length} selected)
                            </Button>

                            {/* Selected Files List */}
                            {selectedFiles.length > 0 && (
                                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                    <p className="text-sm font-semibold mb-2">
                                        Selected Files ({selectedFiles.length}):
                                    </p>
                                    <ul className="text-sm space-y-1">
                                        {selectedFiles.map((f, i) => (
                                            <li key={i} className="flex justify-between items-center gap-2">
                                                <span className="truncate flex-1">{f.name}</span>
                                                <span className="text-gray-600">
                                                    {formatFileSize(f.size.toString())}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-6 w-6 p-0"
                                                    onClick={() => {
                                                        setSelectedFiles(prev => prev.filter((_, idx) => idx !== i));
                                                    }}
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                    <p className="text-xs text-gray-600 mt-2">
                                        Total: {formatFileSize(
                                            selectedFiles.reduce((s, f) => s + f.size, 0).toString()
                                        )}
                                    </p>
                                </div>
                            )}

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => setCreateDialogOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    className="flex-1"
                                    onClick={handleCreatePost}
                                    disabled={!postContent.trim() || loading}
                                >
                                    {loading ? 'Posting...' : 'Post'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Edit Post Dialog */}
                <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                    <DialogContent className="sm:max-w-[600px]">
                        <div className="space-y-4">
                            <h2 className="text-2xl font-bold">Edit Post</h2>

                            <Textarea
                                placeholder="What's on your mind?"
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                rows={5}
                                className="w-full"
                            />

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => setEditDialogOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    className="flex-1"
                                    onClick={handleSaveEdit}
                                    disabled={!editContent.trim() || loading}
                                >
                                    {loading ? 'Saving...' : 'Save'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}

// Post Card Component
function PostCard({
    post,
    onAddComment,
    onEdit,
    onDelete,
    formatDate,
    formatFileSize,
}: {
    post: Post;
    onAddComment: (postId: string, content: string, file?: File) => Promise<void>;
    onEdit: (post: Post) => void;
    onDelete: (postId: string) => Promise<void>;
    formatDate: (date: string) => string;
    formatFileSize: (bytes: string) => string;
}) {
    const [commentText, setCommentText] = useState('');
    const [commentFile, setCommentFile] = useState<File | null>(null);
    const commentFileRef = useRef<HTMLInputElement>(null);

    // Get current user from token
    const getCurrentUserId = () => {
        const token = Cookies.get('accessToken');
        if (!token) return null;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.userId || payload.sub;
        } catch {
            return null;
        }
    };

    const currentUserId = getCurrentUserId();
    const isAuthor = currentUserId === post.author.id;

    const handleSubmitComment = async () => {
        await onAddComment(post.id, commentText, commentFile || undefined);
        setCommentText('');
        setCommentFile(null);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {post.author.email[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="font-semibold">{post.author.email}</p>
                            <p className="text-sm text-gray-600">{formatDate(post.createdAt)}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        {isAuthor && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onEdit(post)}
                            >
                                <Edit className="w-4 h-4" />
                            </Button>
                        )}
                        {isAuthor && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onDelete(post.id)}
                            >
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Post Content */}
                <p className="whitespace-pre-wrap">{post.content}</p>

                {/* Attachments */}
                {post.postAttachments?.length > 0 && (
                    <div className="space-y-2">
                        {post.postAttachments.map(att => (
                            <div
                                key={att.id}
                                className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded"
                            >
                                <Paperclip className="w-4 h-4" />
                                <span className="flex-1 truncate text-sm">{att.fileName}</span>
                                <span className="text-xs text-gray-600">
                                    {formatFileSize(att.fileSize)}
                                </span>
                                <a
                                    href={`http://localhost:8888${att.fileUrl}`}
                                    download={att.fileName}
                                    className="text-blue-600 hover:underline"
                                >
                                    <Download className="w-4 h-4" />
                                </a>
                            </div>
                        ))}
                    </div>
                )}

                {/* Comments */}
                <div className="border-t pt-4">
                    <div className="space-y-3">
                        {post.comments?.map(comment => (
                            <div key={comment.id} className="flex gap-2">
                                <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                                    {comment.user.email[0].toUpperCase()}
                                </div>
                                <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-3">
                                    <p className="font-semibold text-sm">{comment.user.email}</p>
                                    <p className="text-sm">{comment.content}</p>
                                    {comment.fileUrl && (
                                        <a
                                            href={`http://localhost:8888${comment.fileUrl}`}
                                            download={comment.fileName}
                                            className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"
                                        >
                                            <Paperclip className="w-3 h-3" />
                                            {comment.fileName}
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Add Comment */}
                    <div className="mt-4 flex gap-2">
                        <input
                            type="file"
                            ref={commentFileRef}
                            onChange={(e) => setCommentFile(e.target.files?.[0] || null)}
                            className="hidden"
                        />
                        <Input
                            placeholder="Write a comment..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSubmitComment()}
                            className="flex-1"
                        />
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => commentFileRef.current?.click()}
                        >
                            <Paperclip className="w-4 h-4" />
                        </Button>
                        <Button size="sm" onClick={handleSubmitComment} disabled={!commentText.trim()}>
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                    {commentFile && (
                        <div className="text-xs text-gray-600 mt-1 flex items-center gap-2">
                            <span>Attached: {commentFile.name}</span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-4 w-4 p-0"
                                onClick={() => setCommentFile(null)}
                            >
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}