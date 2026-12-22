# Current work — image default
- [x] Set Gemini 3.1 Flash Lite Image as the displayed and requested image default, without removing billing safeguards.
- [x] Verify image request default (4 tests passed) and code check. Browser presentation check blocked by the sandbox's missing Chromium executable; live generation remains disabled pending actual-usage billing.

# Previous work — right-edge strip
- [x] Remove reserved document scrollbar space without disabling scrolling.
- [x] Check dashboard/public pages, both themes, phone and popup alignment.
- [x] Confirm code check and save changes.

Verified: nine dashboard pages at desktop/phone widths in light/dark themes reach the viewport right edge; Search popup preserves page width in both themes. Homepage scrolling works without a reserved gutter. Latest code check passed. Further public-page checks did not finish and are not claimed.
