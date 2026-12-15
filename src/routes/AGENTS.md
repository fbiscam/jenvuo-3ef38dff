- `__root.tsx` injects analytics/ads only after window `load` and loads no unused icon webfont: they delayed the dashboard's first paint on slow phones.
- Auth uses `authDestination` for safe default Overview routing and the managed OAuth helper for Google/Lovable; both new and returning accounts share the existing MFA/session handoff so provider sign-ups cannot force an API-page redirect.
- JX Bot, Why Jenvu and Support render FAQs through PublicFaqs so dimensions, single-line labels and disclosure styling remain consistent; Support retains its expand-all control.

- Privacy and Terms use PageShell plain mode, preserving policy navigation/footer while omitting promotional controls and decorative imagery.
- Killzones uses the display-only catalog in lib/killzones.ts and a URL market selector, leaving Terminal session rules unchanged; index hours use venue clocks while existing FX/Gold windows stay UTC.
- Scam Check and Scam Tool share ScamInvestigation so consent, reports and evidence presentation cannot diverge.
- Market/tool search changes preserve scroll in both Killzones selectors and the shared investigation desk; disable browser anchoring in changing content, and label session graphs as illustrative. Why: router resets and layout anchoring must not jump the page or invent growth.
