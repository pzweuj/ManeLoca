import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ManeLoca',
  description: 'Locate genomic coordinates within MANE Select transcripts. Supports GRCh37 and GRCh38 genome assemblies.',
  openGraph: {
    title: 'ManeLoca',
    description: 'Locate genomic coordinates within MANE Select transcripts',
    url: 'https://maneloca.biotools.space/',
    siteName: 'ManeLoca',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
