"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

function CloseOnActionDone({
  detailsRef,
}: {
  detailsRef: React.RefObject<HTMLDetailsElement | null>;
}) {
  const { pending } = useFormStatus();
  const wasPending = useRef(false);

  useEffect(() => {
    if (pending) {
      wasPending.current = true;
    } else if (wasPending.current) {
      wasPending.current = false;
      if (detailsRef.current) detailsRef.current.open = false;
    }
  }, [pending, detailsRef]);

  return null;
}

/**
 * Collapsible action (<details>) whose inner server-action <form> automatically
 * closes the disclosure once the action + refresh finishes.
 */
export function CommentDetails({
  summary,
  summaryTestId,
  action,
  children,
}: {
  summary: string;
  summaryTestId: string;
  action: (formData: FormData) => Promise<void>;
  children: ReactNode;
}) {
  const detailsRef = useRef<HTMLDetailsElement | null>(null);

  return (
    <details ref={detailsRef} className="open:basis-full">
      <summary
        className="cursor-pointer text-xs font-medium text-primary hover:underline"
        data-testid={summaryTestId}
      >
        {summary}
      </summary>
      <form action={action} className="mt-2 flex flex-col gap-2">
        <CloseOnActionDone detailsRef={detailsRef} />
        {children}
      </form>
    </details>
  );
}
