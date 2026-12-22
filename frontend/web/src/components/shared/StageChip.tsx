import type { Stage } from "@/config/site";

export function StageChip({ stage, label }: { stage: Stage; label: string }) {
  return (
    <span className="chip" data-stage={stage}>
      {label}
    </span>
  );
}
