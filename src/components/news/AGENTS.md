- EconomicCalendar owns the existing weekly query and filters inside the News page; the former Calendar route redirects there so navigation has one calendar destination.
- Calendar pair filters and event badges reuse AssetLogo from terminal-assets with accessible pair names and title hints; shared logos keep News and Terminal consistent.
- News uses the original standalone next-release console and separate beat/miss outlook panels; NewsSection wraps the calendar heading and surface. Keep upcoming-event filtering in isUpcomingHighImpact so the calendar and countdown share the same release boundary, while stored history remains available for outlook calculations.

- Keep Calendar typography scoped to NewsSection/EconomicCalendar, not global dashboard styles, so readability changes leave other News panels untouched.
