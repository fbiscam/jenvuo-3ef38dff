import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ApiKeyOptions } from "@/lib/api-key-policy";

export function CreateApiKeyDialog({ open, onOpenChange, name, onNameChange, creating, onCreate }: {
  open: boolean; onOpenChange: (open: boolean) => void; name: string;
  onNameChange: (name: string) => void; creating: boolean;
  onCreate: (options: ApiKeyOptions) => Promise<void>; planName: string; keyLimit: number;
}) {
  const [expiry, setExpiry] = useState("never");
  useEffect(() => { if (open) setExpiry("never"); }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!creating) onOpenChange(next); }}>
      <DialogContent className="api-create-dialog w-[calc(100%-32px)] max-w-[500px] gap-0 rounded-xl p-5 sm:rounded-xl" overlayClassName="api-create-overlay">
        <DialogTitle className="text-left text-base font-medium tracking-normal">Create a new key</DialogTitle>
        <DialogDescription className="sr-only">Give your key a name and choose when it expires. Your plan's access and usage limits still apply.</DialogDescription>
        <form onSubmit={(event) => {
          event.preventDefault();
          void onCreate({ allowedModels: null, expiresAt: expiry === "never" ? null : new Date(Date.now() + Number(expiry) * 86400000).toISOString(), rpmLimit: null, tokenLimit: null });
        }}>
          <label htmlFor="create-api-key-name" className="mb-2 mt-6 block text-[13px] text-foreground">Name</label>
          <input id="create-api-key-name" value={name} maxLength={60} onChange={(event) => onNameChange(event.target.value)} placeholder="Production key" className="api-create-input h-10 w-full rounded-xl border border-border bg-transparent px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground" />
          <label htmlFor="create-api-key-expiry" className="mb-2 mt-5 block text-[13px] text-foreground">Expiry</label>
          <Select value={expiry} onValueChange={setExpiry}>
            <SelectTrigger id="create-api-key-expiry" className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>{[["never", "No expiry"], ["1", "1 day"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["365", "1 year"]].map(([value, label]) => <SelectItem key={value} value={value!}>{label}</SelectItem>)}</SelectContent>
          </Select>
          <div className="mt-6 flex items-center justify-end gap-3">
            <Button type="button" variant="ghost" size="sm" className="rounded-xl font-normal" disabled={creating} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="outline" size="sm" className="rounded-xl font-normal" disabled={creating || !name.trim()}>{creating ? "Creating…" : "Create key"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
