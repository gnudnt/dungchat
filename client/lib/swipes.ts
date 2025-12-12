const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8888"

export type SwipeTarget = {
  usersId: string
  email?: string
  profile?: any
}

export async function getSwipeTargets(swiperId: string, limit = 10): Promise<SwipeTarget[]> {
  const url = `${BASE_URL}/swipes/targets?swiperId=${encodeURIComponent(swiperId)}&limit=${limit}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    throw new Error(`Failed to fetch targets: ${res.status}`)
  }
  return res.json()
}

export async function createSwipe(swiperId: string, targetId: string, like: boolean) {
  const url = `${BASE_URL}/swipes?swiperId=${encodeURIComponent(swiperId)}`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetId, like }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Swipe failed: ${res.status}`)
  }

  return res.json()
}

