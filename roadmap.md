# Current work — Dec 22
- [x] Display generated images inline; reserve side editor for code and preserve downloads/previews.
- [x] Fit API Keys without sideways scrolling on desktop and phone.
- [x] Automatically expand desktop sidebar when leaving Terminal; preserve phone drawer behavior.
- [x] Verify changes, check reported utils error, and save.

Verified: inline image rendering, downloads and explicit larger preview at 1280/390/320 using a stubbed image response; normal chat without a side panel and code with its original side editor using read-only chat fixtures. Real API key rows fit in both themes without horizontal overflow; desktop Terminal departure opens sidebar, phone departure keeps drawer closed, manual collapse on other pages is preserved. 62 chat/navigation tests passed. Latest code check clean; current utils.ts has no reported number/string error. Live image generation/provider billing and live Terminal candles were not exercised.
