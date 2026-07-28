import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-white/10 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-slate-200",
        className
      )}
      {...props}
    />
  );
}
