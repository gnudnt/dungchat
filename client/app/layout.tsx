import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import NavBar from "@/components/nav-bar"
import { AuthProvider } from "@/context/AuthContext" 
import RoleGuard from "@/components/RoleGuard" 
import { Toaster } from "sonner"
import { PresenceProvider } from "@/context/PresenceContext";


const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Study Buddy Match - Find Your Perfect Study Partner",
  description:
    "Connect with students who share your subjects, schedule, and learning goals. Study smarter together with real-time chat, video calls, and AI-powered quizzes.",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        {/* Bọc AuthProvider ở đây để toàn bộ app dùng được context */}
        <AuthProvider>
          <PresenceProvider> 
          <RoleGuard>
            <NavBar />
            <main className="container mx-auto px-4 py-8">{children}</main>
            <Toaster />
            <Analytics />
          </RoleGuard>
          </PresenceProvider>
        </AuthProvider>
      </body>
    </html>
  )
}