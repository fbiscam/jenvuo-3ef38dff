# Service Status

- The public overview uses fixed read-only probes and genuine hourly database observations; missing dates and unverifiable checks stay unknown, and public output never includes provider diagnostics or account data.
- Products canonical navigation uses /products; /ai-engine is permanent compatibility, and Status uses the shared canonical rewrite map for status.jenvu.com.
- Status renders the shared SiteHeader without separate navigation or theme controls so public menus remain consistent.
- Status scans use a cache shorter than the one-minute browser poll and a bounded manual-refresh bypass; never cache the RPC response, so refreshing cannot repeatedly reuse an old scan.