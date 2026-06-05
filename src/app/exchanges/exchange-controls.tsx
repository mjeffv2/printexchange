"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  joinExchangeAction,
  leaveExchangeAction,
  runMatchingAction,
  closeExchangeAction,
  type ActionState,
} from "./actions";

type ServerAction = (
  prev: ActionState,
  formData: FormData,
) => Promise<ActionState>;

function SubmitButton({
  label,
  pendingLabel,
  className = "btn",
  confirm,
}: {
  label: string;
  pendingLabel: string;
  className?: string;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function ExchangeButton({
  action,
  exchangeId,
  label,
  pendingLabel,
  className,
  confirm,
}: {
  action: ServerAction;
  exchangeId: string;
  label: string;
  pendingLabel: string;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="exchangeId" value={exchangeId} />
      <SubmitButton
        label={label}
        pendingLabel={pendingLabel}
        className={className}
        confirm={confirm}
      />
      {state.error && (
        <p className="alert alert-error" style={{ marginTop: "0.5rem" }}>
          {state.error}
        </p>
      )}
    </form>
  );
}

export function JoinButton({ exchangeId }: { exchangeId: string }) {
  return (
    <ExchangeButton
      action={joinExchangeAction}
      exchangeId={exchangeId}
      label="Join this exchange"
      pendingLabel="Joining…"
    />
  );
}

export function LeaveButton({ exchangeId }: { exchangeId: string }) {
  return (
    <ExchangeButton
      action={leaveExchangeAction}
      exchangeId={exchangeId}
      label="Leave exchange"
      pendingLabel="Leaving…"
      className="btn btn-ghost"
    />
  );
}

export function RunMatchingButton({ exchangeId }: { exchangeId: string }) {
  return (
    <ExchangeButton
      action={runMatchingAction}
      exchangeId={exchangeId}
      label="Match participants"
      pendingLabel="Matching…"
      confirm="Pair everyone up now? Sign-ups will close and this can't be undone."
    />
  );
}

export function CloseButton({ exchangeId }: { exchangeId: string }) {
  return (
    <ExchangeButton
      action={closeExchangeAction}
      exchangeId={exchangeId}
      label="Close exchange"
      pendingLabel="Closing…"
      className="btn btn-ghost"
      confirm="Mark this exchange as finished?"
    />
  );
}
