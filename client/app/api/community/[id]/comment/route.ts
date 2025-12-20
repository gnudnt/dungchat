import { NextResponse } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8888';

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const authHeader = req.headers.get('authorization');
        const formData = await req.formData();
        const { id: postId } = await params;

        const resp = await fetch(`${API_BASE}/community/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Authorization': authHeader || '',
            },
            body: formData,
        });

        if (!resp.ok) {
            const errorData = await resp.json().catch(() => ({}));
            return NextResponse.json(
                { error: errorData.message || 'Failed to add comment' },
                { status: resp.status }
            );
        }

        const data = await resp.json();
        return NextResponse.json(data, { status: resp.status });
    } catch (err: any) {
        console.error('Comment API error:', err);
        return NextResponse.json(
            { error: err?.message || 'Internal server error' },
            { status: 500 }
        );
    }
}
