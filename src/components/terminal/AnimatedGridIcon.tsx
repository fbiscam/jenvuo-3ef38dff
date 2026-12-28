import { cn } from "@/lib/utils";

export function AnimatedGridIcon({ visible, className }: { visible: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("transition-transform duration-200 ease-out motion-reduce:transition-none", visible ? "scale-100" : "scale-95", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
      <path
        d="M9 7v10M15 7v10M7 9h10M7 15h10"
        className={cn(
          "origin-center transition-all duration-200 ease-out motion-reduce:transition-none",
          visible ? "scale-100 opacity-100" : "scale-50 opacity-0",
        )}
      />
      <line
        x1="8"
        y1="16"
        x2="16"
        y2="8"
        strokeDasharray="24"
        strokeDashoffset={visible ? 24 : 0}
        className={cn(
          "transition-[stroke-dashoffset,opacity] duration-200 ease-out motion-reduce:transition-none",
          visible ? "opacity-0" : "opacity-100",
        )}
      />
    </svg>
  );
}

