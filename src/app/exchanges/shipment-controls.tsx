"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  markShippedAction,
  markReceivedAction,
  type ActionState,
} from "./actions";

type ShipmentStatus = "PENDING" | "SHIPPED" | "RECEIVED";

function SubmitButton({
  label,
  pendingLabel,
  className = "btn",
}: {
  label: string;
  pendingLabel: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

/** Controls shown to the SENDER of an assignment (their outgoing print). */
export function SenderControls({
  assignmentId,
  status,
  trackingNote,
}: {
  assignmentId: string;
  status: ShipmentStatus;
  trackingNote: string | null;
}) {
  const [state, formAction] = useActionState(markShippedAction, {});

  if (status === "RECEIVED") {
    return (
      <p className="alert alert-success" style={{ marginTop: "0.75rem" }}>
        Delivered — your recipient confirmed they received it. 🎉
      </p>
    );
  }

  return (
    <form action={formAction} className="stack" style={{ marginTop: "0.75rem" }}>
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <div className="field">
        <label htmlFor={`note-${assignmentId}`}>
          Tracking / note (optional)
        </label>
        <input
          id={`note-${assignmentId}`}
          name="trackingNote"
          type="text"
          maxLength={200}
          defaultValue={trackingNote ?? ""}
          placeholder="e.g. Royal Mail RM123456789GB"
        />
      </div>
      <SubmitButton
        label={status === "SHIPPED" ? "Update shipment" : "Mark as shipped"}
        pendingLabel="Saving…"
        className={status === "SHIPPED" ? "btn btn-ghost" : "btn"}
      />
      {status === "SHIPPED" && (
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          Marked as shipped — waiting for your recipient to confirm delivery.
        </p>
      )}
      {state.error && <p className="alert alert-error">{state.error}</p>}
    </form>
  );
}

/** Control shown to the RECIPIENT of an assignment (their incoming print). */
export function RecipientControls({
  assignmentId,
  status,
}: {
  assignmentId: string;
  status: ShipmentStatus;
}) {
  const [state, formAction] = useActionState(markReceivedAction, {});

  if (status === "RECEIVED") {
    return (
      <p className="alert alert-success" style={{ marginTop: "0.75rem" }}>
        You confirmed this print arrived. 🎉
      </p>
    );
  }

  return (
    <form action={formAction} style={{ marginTop: "0.75rem" }}>
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <SubmitButton label="Confirm received" pendingLabel="Saving…" />
      {status === "PENDING" && (
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
          Your sender hasn&apos;t marked this shipped yet — confirm once it
          arrives.
        </p>
      )}
      {state.error && (
        <p className="alert alert-error" style={{ marginTop: "0.5rem" }}>
          {state.error}
        </p>
      )}
    </form>
  );
}
