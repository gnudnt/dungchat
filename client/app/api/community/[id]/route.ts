import { NextResponse } from 'next/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8888';

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const resp = await fetch(`${API_BASE}/community/${id}`);
        const data = await resp.json();
        return NextResponse.json(data, { status: resp.status });
    } catch (err: any) {
        return NextResponse.json(
            { error: err?.message || String(err) },
            { status: 500 }
        );
    }
}

// Add comment to post
export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authHeader = req.headers.get('authorization');
        const formData = await req.formData();

        const resp = await fetch(`${API_BASE}/community/${id}/comment`, {
            method: 'POST',
            headers: {
                'Authorization': authHeader || '',
            },
            body: formData,
        });

        const data = await resp.json();
        return NextResponse.json(data, { status: resp.status });
    } catch (err: any) {
        return NextResponse.json(
            { error: err?.message || String(err) },
            { status: 500 }
        );
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authHeader = req.headers.get('authorization');
        const body = await req.json();

        const resp = await fetch(`${API_BASE}/community/${id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': authHeader || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });

        if (!resp.ok) {
            const errorData = await resp.json().catch(() => ({}));
            return NextResponse.json(
                { error: errorData.message || 'Failed to update post' },
                { status: resp.status }
            );
        }

        const data = await resp.json();
        return NextResponse.json(data, { status: resp.status });
    } catch (err: any) {
        return NextResponse.json(
            { error: err?.message || String(err) },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authHeader = req.headers.get('authorization');

        const resp = await fetch(`${API_BASE}/community/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': authHeader || '',
            },
        });

        const data = await resp.json();
        return NextResponse.json(data, { status: resp.status });
    } catch (err: any) {
        return NextResponse.json(
            { error: err?.message || String(err) },
            { status: 500 }
        );
    }
}
