"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { voteAction } from "@/lib/actions/answers";
import { cn } from "@/lib/utils";

type VoteWidgetProps = {
  targetType: "question" | "answer";
  targetId: string;
  upCount: number;
  downCount: number;
  currentVote: number; // 1, -1, or 0
  canVote: boolean;
  testIdPrefix: string;
};

function VoteSubmitButton({
  value,
  active,
  testId,
  children,
  label,
}: {
  value: string;
  active: boolean;
  testId: string;
  children: ReactNode;
  label: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={value}
      aria-label={label}
      aria-pressed={active}
      data-testid={testId}
      disabled={pending}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:opacity-50",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

export function VoteWidget({
  targetType,
  targetId,
  upCount,
  downCount,
  currentVote,
  canVote,
  testIdPrefix,
}: VoteWidgetProps) {
  if (!canVote) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid={`${testIdPrefix}-readonly`}>
        <span className="flex items-center gap-1">
          <ChevronUp className="h-4 w-4" /> {upCount}
        </span>
        <span className="flex items-center gap-1">
          <ChevronDown className="h-4 w-4" /> {downCount}
        </span>
      </div>
    );
  }

  return (
    <form action={voteAction} className="flex items-center gap-1.5" data-testid={`${testIdPrefix}-form`}>
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <VoteSubmitButton value="up" active={currentVote > 0} testId={`${testIdPrefix}-up`} label="Upvote">
        <ChevronUp className="h-4 w-4" />
      </VoteSubmitButton>
      <span className="min-w-7 text-center font-display text-base font-bold tabular-nums" data-testid={`${testIdPrefix}-score`}>
        {upCount - downCount}
      </span>
      <VoteSubmitButton value="down" active={currentVote < 0} testId={`${testIdPrefix}-down`} label="Downvote">
        <ChevronDown className="h-4 w-4" />
      </VoteSubmitButton>
      <span className="hidden text-xs text-muted-foreground sm:inline" data-testid={`${testIdPrefix}-counts`}>
        {upCount} up · {downCount} down
      </span>
    </form>
  );
}
