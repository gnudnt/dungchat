const LOCAL_API = '/api/resources';

export async function getResources() {
  const res = await fetch(LOCAL_API);
  if (!res.ok) throw new Error(`Fetch resources failed (${res.status})`);
  return res.json();
}

export async function createResource(payload: { title: string; subject?: string; size?: string; type?: string; url?: string }) {
  const res = await fetch(LOCAL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Create resource failed (${res.status})`);
  return res.json();
}