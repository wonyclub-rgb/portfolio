import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  "상승": "bg-green-100 text-green-700 hover:bg-green-100",
  "하락": "bg-red-100 text-red-700 hover:bg-red-100",
  "유지": "bg-slate-100 text-slate-600 hover:bg-slate-100",
  "목표달성": "bg-blue-100 text-blue-700 hover:bg-blue-100",
  "신규진입": "bg-indigo-100 text-indigo-700 hover:bg-indigo-100",
  "순위권외": "bg-amber-100 text-amber-700 hover:bg-amber-100",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "font-medium border-0",
        STATUS_STYLES[status] ?? "bg-slate-100 text-slate-600 hover:bg-slate-100",
      )}
    >
      {status}
    </Badge>
  );
}
