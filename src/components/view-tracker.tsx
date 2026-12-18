"use client";

import { useEffect, Suspense } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/app/actions/analytics";

function Tracker() {
    const pathname = usePathname();

    useEffect(() => {
        if (!pathname || pathname.startsWith('/admin')) return;
        if (typeof navigator !== 'undefined' && navigator.webdriver) return;

        trackPageView().catch(console.error);
    }, [pathname]);

    return null;
}

export function ViewTracker() {
    return (
        <Suspense fallback={null}>
            <Tracker />
        </Suspense>
    );
}
