'use client'

import { useEffect } from "react"
import type { WidgetLabels } from "@/komekdesk/config/labels"
import KomekdeskWidget from "@/komekdesk/web/widget/KomekdeskWidget"
import { openKomekdeskWidget } from "@/komekdesk/web/widget/open"

export default function EmbedWidget({labels}: { labels: WidgetLabels}) {
    useEffect(() => {
        function onMessage( event: MessageEvent ) {
            if (event.source !== window.parent) return;
            const data = event.data as { source?: unknown; action?: unknown } | null;
            if (data?.source === 'komekdesk-host' && data.action === 'open') openKomekdeskWidget();
        }
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);
    return (
        <KomekdeskWidget
            labels={labels}
            embedded
            onOpenChange={(open) => window.parent.postMessage({ source: 'komekdesk', open }, '*')}
            />
    )
}