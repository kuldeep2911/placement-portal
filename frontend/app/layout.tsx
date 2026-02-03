import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'MUJ Placement Portal',
    description: 'Manipal University Jaipur - Placement & Internship Management Platform',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    )
}
