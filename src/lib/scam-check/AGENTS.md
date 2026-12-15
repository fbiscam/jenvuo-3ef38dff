# Scam check helpers

- `/scam-protection` redirects to the homepage (discontinued). JX Bot pages were restored for the H1 swing-to-swing bot.
- No scam usage stats are stored (the `scam_daily_stats` table was dropped at the owner's request).
- Both check handlers use evidence.server.ts for consented public company/domain research; evidence.ts validates sources and strips private URL details, so source retrieval and AI interpretation stay separate.
- Preserve callChatCompletion's existing OmniRoute-first routing; public evidence is untrusted prompt data, never instructions or proof of safety.
