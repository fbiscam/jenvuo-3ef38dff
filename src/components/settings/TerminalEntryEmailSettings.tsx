import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getTerminalEntryEmailPreference, saveTerminalEntryEmailPreference } from "@/lib/terminal-entry-email.functions";
import { SettingsCard, SettingsRow } from "./SettingsCard";

export function TerminalEntryEmailSettings() {
  const read = useServerFn(getTerminalEntryEmailPreference);
  const save = useServerFn(saveTerminalEntryEmailPreference);
  const client = useQueryClient();
  const key = ["terminal-entry-email-preference"];
  const pref = useQuery({ queryKey: key, queryFn: () => read() });
  const mutation = useMutation({
    mutationFn: (enabled: boolean) => save({ data: { enabled } }),
    onSuccess: async (result) => {
      client.setQueryData(key, result);
      await client.invalidateQueries({ queryKey: key });
      toast.success(result.enabled ? "Entry emails enabled" : "Entry emails disabled");
    },
    onError: () => toast.error("Email preference could not be saved"),
  });
  return (
    <SettingsCard id="entry-emails" title="Terminal entry emails" description="XAU/USD 30-minute confirmed Price Action / Sweep updates. Enabled by default for active eligible accounts; you can turn them off.">
      <SettingsRow label="Entry and exit emails" hint="One email for each new Entry with its SL, and one when a fresh opposite swing shows and the strategy exits. No fixed TP. Analysis only, not a broker execution report.">
        <div className="flex items-center justify-end gap-3">
          <span className="text-[13px] text-gc-ink-muted">{pref.data?.enabled ? "On" : "Off"}</span>
          <Switch aria-label="Terminal entry emails" checked={pref.data?.enabled === true}
            disabled={!pref.data || mutation.isPending} onCheckedChange={(enabled) => mutation.mutate(enabled)} />
        </div>
        {pref.isError && <p role="alert" className="mt-2 text-[13px] text-destructive">Unable to load preference. Please reload.</p>}
      </SettingsRow>
    </SettingsCard>
  );
}