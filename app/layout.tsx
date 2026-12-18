import {CartProvider} from "@/components/shop/cart"
import type React from "react"
import type { Metadata } from "next"
import { SiteMotion } from "@/components/storefront/site-motion"
import { Toaster } from "@/components/ui/toaster"
import { Navbar } from "@/components/navbar"
import "./globals.css"
import "./season.css"
import "./shop.css"
import "./edition.css"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "TryOn",
  description: "Catálogo de moda y probador virtual con la cámara de tu dispositivo.",
  metadataBase: new URL("https://try-on-v2.vercel.app"),
  openGraph: { title: "TryOn", siteName: "TryOn", description: "Moda y probador virtual con cámara.", images: ["/editorial/blazer/compact/00.webp"], type: "website" },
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
          <CartProvider><SiteMotion><Suspense>
            <Navbar />
          </Suspense>
          {children}
          <Toaster /></SiteMotion></CartProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
