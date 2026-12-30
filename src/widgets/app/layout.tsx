'use client';
import { usePathname } from 'next/navigation';
import { WidgetLayout } from '@nitrostack/widgets';
import 'mapbox-gl/dist/mapbox-gl.css';
import './style.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
    const path = usePathname();
    return (
        <html lang="en">
            <body>{path === '/' ? children : <WidgetLayout>{children}</WidgetLayout>}</body>
        </html>
    );
}
