'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Upload, FileText, Download, Search, X, Trash2 } from "lucide-react";
import { getResources, deleteResource, downloadResource } from "../resource/resourceAPI";

export default function ResourcePage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Upload dialog state
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [resourceToDelete, setResourceToDelete] = useState<{ id: string; title: string } | null>(null);

  // Current user state
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    fetchResources();

    // Get current user ID from token
    const token = Cookies.get('accessToken');
    if (token) {
      try {
        // Decode JWT token (payload is between first and second dot)
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.userId || payload.sub);
      } catch (e) {
        console.error('Failed to decode token:', e);
      }
    }
  }, []);

  const fetchResources = () => {
    setLoading(true);
    getResources()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size cannot exceed 10MB');
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !title.trim()) {
      alert('Please select a file and enter a title');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title);
      if (description) formData.append('description', description);
      if (subject) formData.append('subject', subject);

      const token = Cookies.get('accessToken');
      const res = await fetch('/api/resource', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Upload failed');
      }

      // Reset form and close dialog
      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setSubject('');
      setUploadDialogOpen(false);
      fetchResources();
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleDelete = (id: string, title: string) => {
    setResourceToDelete({ id, title });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!resourceToDelete) return;

    try {
      setLoading(true);
      await deleteResource(resourceToDelete.id);
      setDeleteDialogOpen(false);
      setResourceToDelete(null);
      setError(null); // Clear any previous errors
      fetchResources(); // Refresh list after delete
    } catch (e: any) {
      setDeleteDialogOpen(false);
      setResourceToDelete(null);

      // Parse error message
      let errorMessage = 'Failed to delete resource';
      if (e?.message?.includes('403')) {
        errorMessage = 'You do not have permission to delete this resource. Only the owner can delete it.';
      } else if (e?.message?.includes('404')) {
        errorMessage = 'Resource not found. It may have been already deleted.';
      } else if (e?.message) {
        errorMessage = e.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id: string) => {
    try {
      await downloadResource(id);
    } catch (e: any) {
      alert(e?.message || 'Failed to download resource');
    }
  };


  const filtered = items?.filter((it) =>
    !query ||
    it.title?.toLowerCase().includes(query.toLowerCase()) ||
    it.subject?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Tab Navigation */}
        <div className="flex gap-6 border-b border-gray-300 dark:border-gray-700 mb-6">
          <Link
            href="/community"
            className="pb-3 px-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
          >
            Post
          </Link>
          <Link
            href="/resource"
            className="pb-3 px-2 font-semibold text-blue-600 border-b-2 border-blue-600"
          >
            Upload Document
          </Link>
        </div>

        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-bold text-foreground">Resource Library</h1>
            <p className="text-muted-foreground">Access and share study materials with your study group</p>
          </div>
          <Button
            onClick={() => setUploadDialogOpen(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Document
          </Button>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search documents..."
              className="border-border bg-input pl-10 text-foreground placeholder:text-muted-foreground"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading && <div>Loading...</div>}
        {error && <div className="text-red-500 mb-4">{error}</div>}

        {/* Documents Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(filtered ?? []).map((doc: any, index: number) => (
            <Card key={doc.id ?? index} className="border-border bg-card">
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-card-foreground">{doc.title}</CardTitle>
                <CardDescription className="text-muted-foreground">
                  {doc.subject} • {doc.fileSize ? formatFileSize(parseInt(doc.fileSize)) : 'N/A'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  size="sm"
                  className={`${doc.userId === currentUserId ? 'flex-1' : 'w-full'} bg-primary text-primary-foreground hover:bg-primary/90`}
                  onClick={() => handleDownload(doc.id)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                {doc.userId === currentUserId && (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleDelete(doc.id, doc.title)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Upload Dialog */}
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold">Upload Document</h2>

              <Input
                placeholder="Document Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <Input
                placeholder="Subject (e.g., Mathematics, Science)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />

              <Textarea
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />

              {/* File Input */}
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
              />

              <Button
                variant="outline"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {selectedFile ? selectedFile.name : 'Select File'}
              </Button>

              {selectedFile && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded flex justify-between items-center">
                  <div>
                    <p className="text-sm font-semibold">{selectedFile.name}</p>
                    <p className="text-xs text-gray-600">{formatFileSize(selectedFile.size)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setUploadDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleUpload}
                  disabled={!selectedFile || !title.trim() || loading}
                >
                  {loading ? 'Uploading...' : 'Upload'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                  <Trash2 className="h-6 w-6 text-red-600 dark:text-red-500" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Delete Resource</h2>
                  <p className="text-sm text-muted-foreground">This action cannot be undone</p>
                </div>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-sm text-muted-foreground mb-1">You are about to delete:</p>
                <p className="font-semibold text-foreground">{resourceToDelete?.title}</p>
              </div>

              <p className="text-sm text-muted-foreground">
                Are you sure you want to delete this resource? This will permanently remove the file and all associated data.
              </p>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setDeleteDialogOpen(false);
                    setResourceToDelete(null);
                  }}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={confirmDelete}
                  disabled={loading}
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
