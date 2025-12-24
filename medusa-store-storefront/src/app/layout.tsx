import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import "styles/globals.css"
import { Outfit, Oswald } from "next/font/google"

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" })
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" })

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="en" data-mode="dark" className={`${outfit.variable} ${oswald.variable}`}>
      <body className="bg-black text-white font-sans antialiased selection:bg-brand-lime selection:text-black">
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
