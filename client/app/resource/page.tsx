'use client';
import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Upload, FileText, Download, Eye, Search } from "lucide-react";
import { getResources, createResource } from "../resource/resourceAPI"; 

export default function ResourcePage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getResources()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const handleUploadDemo = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        title: 'Demo Document ' + new Date().toLocaleTimeString(),
        subject: 'Demo',
        size: '123 KB',
        type: 'PDF',
        url: '/files/demo.pdf',
      };
      const created = await createResource(payload);
      setItems((prev) => (prev ? [created, ...prev] : [created]));
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-bold text-foreground">Resource Library</h1>
            <p className="text-muted-foreground">Access and share study materials with your study group</p>
          </div>
          <Button onClick={handleUploadDemo} className="bg-primary text-primary-foreground hover:bg-primary/90" disabled={loading}>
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
                  {doc.subject} • {doc.size}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-border bg-secondary text-foreground hover:bg-secondary/80"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Button>
                <Button size="sm" className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}