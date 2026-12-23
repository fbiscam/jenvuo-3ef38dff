import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getTerminalEntryEmailPreference = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("terminal_entry_email_preferences")
      .select("enabled").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Unable to load email preference");
    return { enabled: data?.enabled !== false };
  });

export const saveTerminalEntryEmailPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ enabled: z.boolean() }).parse(value))
  .handler(async ({ data, context }) => {
    const now = new Date().toISOString();
    const { error } = await context.supabase.from("terminal_entry_email_preferences").upsert({
      user_id: context.userId, enabled: data.enabled,
      enabled_at: data.enabled ? now : null, updated_at: now,
    }, { onConflict: "user_id" });
    if (error) throw new Error("Unable to save email preference");
    return { enabled: data.enabled };
  });