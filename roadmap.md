# Current work — Dec 22
- [x] Regular sidebar labels/icons; remove settings upgrade option and fix switch alignment.
- [x] Mobile Terminal hides navigation until the three-dot button opens its drawer.
- [x] Manage subscription shows plan status and end date/time.
- [x] Expired purchased/Founding plans lock product use including Chat/API; settings/payment remain open, with server checks.
- [x] Run expiry regression tests and desktop/phone checks; verify reported utils error.

Checks: temporary test account on desktop/phone; switches checked/unchecked, Terminal drawer, expired product pages, settings/payment access, live API 403 and active renewal display verified. 46 regression tests passed; current utils code and its numeric-input test are clean. Live candles and an actual payment approval were not exercised.
