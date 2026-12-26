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
import "./studio.css"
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
    <html lang="es" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Decide before first paint. Without JS the store is visible immediately. */}
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            if (location.pathname === "/" && !location.hash &&
              (new URLSearchParams(location.search).get("intro") === "1" ||
               !sessionStorage.getItem("tryon.studio.entry"))) {
              document.documentElement.dataset.entry = String(performance.now())
              setTimeout(() => delete document.documentElement.dataset.entry, 2500)
            }
          } catch {}
        ` }} />
      </head>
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
