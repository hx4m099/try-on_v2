import type React from "react"
import type { Metadata } from "next"
import { SiteMotion } from "@/components/storefront/site-motion"
import { Toaster } from "@/components/ui/toaster"
import { Navbar } from "@/components/navbar"
import "./globals.css"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "TRYON WEB",
  description: "Catálogo de moda y probador virtual con la cámara de tu dispositivo.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
}

import { ThemeProvider } from "@/components/theme-provider"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <SiteMotion><Suspense>
            <Navbar />
          </Suspense>
          {children}
          <Toaster /></SiteMotion>
        </ThemeProvider>
      </body>
    </html>
  )
}
