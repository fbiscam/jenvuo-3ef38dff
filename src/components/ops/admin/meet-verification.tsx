import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Video, Check } from "lucide-react";
import { toast } from "sonner";
import { listMeetVerifications, completeMeetVerification, type MeetReviewRow } from "@/lib/founding.functions";
import { OpsPage, ops } from "@/components/ops/OpsPage";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export function MeetVerificationPage() {
  const fetchList = useServerFn(listMeetVerifications);
  const complete = useServerFn(completeMeetVerification);
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<MeetReviewRow | null>(null);
  const [page, setPage] = useState(0);
  const { data, isPending, error } = useQuery({ queryKey: ["ops-meet-verifications", page], queryFn: () => fetchList({ data: { offset: page * 50 } }) });
  const rows = data?.rows ?? [];
  const mutation = useMutation({
    mutationFn: (id: string) => complete({ data: { id, call_completed: true } }),
    onSuccess: () => {
      toast.success("ID verified. The 30-day Founding plan is active.");
      setSelected(null);
      for (const key of ["ops-meet-verifications", "admin-doc-submissions", "admin-founding-applications", "my-document-status", "credit-state"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <OpsPage title="WhatsApp / Meet Verification" description="Message the member on WhatsApp with your Meet link. Complete a five-minute live ID check, then confirm here to start their 30-day Founding plan." icon={<Video />}>
      <div className="space-y-4">
        {isPending ? (
          <div className="ops-card rounded-3xl p-6 text-sm text-muted-foreground">Loading…</div>
        ) : error ? (
          <div role="alert" className="rounded-3xl border border-gc-red/30 bg-gc-red-soft p-6 text-sm text-gc-red">{error.message}</div>
        ) : rows.length === 0 ? (
          <div className="ops-card rounded-3xl p-8 text-center text-sm text-muted-foreground">No WhatsApp submissions yet.</div>
        ) : rows.map(row => (
          <section key={row.id} className="ops-card rounded-3xl p-5 sm:p-6">
            <h2 className="text-[16px] font-medium text-foreground">{row.full_name}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{row.email}</p>
            <p className="mt-3 text-sm text-foreground">WhatsApp: <span className="font-medium">{row.meet_whatsapp_number}</span></p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {row.meet_completed_at ? <p className="inline-flex items-center gap-2 text-sm text-gc-success"><Check className="h-4 w-4" /> ID Verified Done · {new Date(row.meet_completed_at).toLocaleString()}</p> : <>
                <a className={ops.btn} href={`https://wa.me/${(row.meet_whatsapp_number ?? "").replace(/\D/g, "")}?text=${encodeURIComponent("Hello, this is the Jenvu team. We would like to arrange your five-minute ID verification Meet. We will send the meeting link and confirm a suitable time here.")}`} target="_blank" rel="noreferrer">Message on WhatsApp</a>
                <button type="button" className={ops.btnPrimary} disabled={mutation.isPending || row.status !== "approved" || row.document_status !== "pending"} onClick={() => setSelected(row)}>ID Verified Done</button>
              </>}
            </div>
          </section>
        ))}
        <div className="flex items-center justify-end gap-3">
          <button type="button" className={ops.btn} disabled={page === 0 || isPending} onClick={() => setPage(value => value - 1)}>Previous</button>
          <span className="text-sm text-muted-foreground">Page {page + 1}</span>
          <button type="button" className={ops.btn} disabled={!data?.hasMore || isPending} onClick={() => setPage(value => value + 1)}>Next</button>
        </div>
      </div>
      <AlertDialog open={selected !== null} onOpenChange={open => { if (!open && !mutation.isPending) setSelected(null); }}>
        <AlertDialogContent>
          <AlertDialogTitle>Confirm completed Meet</AlertDialogTitle>
          <AlertDialogDescription>Confirm only after your team has completed the five-minute live Meet and checked this member's identity. This verifies {selected?.full_name} and activates their 30-day Founding plan and included API credit.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={mutation.isPending} onClick={event => { event.preventDefault(); if (selected) mutation.mutate(selected.id); }}>{mutation.isPending ? "Activating…" : "Meet completed — activate"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </OpsPage>
  );
}