"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  EXCHANGE_SCOPES,
  SCOPE_LABELS,
  SCOPE_DESCRIPTIONS,
} from "@/lib/validation";
import { createExchangeAction, type ActionState } from "../actions";

const initialState: ActionState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Creating…" : "Create exchange"}
    </button>
  );
}

export function NewExchangeForm() {
  const [state, formAction] = useActionState(
    createExchangeAction,
    initialState,
  );
  const [scope, setScope] = useState<(typeof EXCHANGE_SCOPES)[number]>(
    "INTERNATIONAL",
  );

  return (
    <form action={formAction} className="stack">
      {state.error && <p className="alert alert-error">{state.error}</p>}

      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={120}
          placeholder="e.g. Summer 2026 Print Swap"
        />
      </div>

      <div className="field">
        <label htmlFor="description">Description (optional)</label>
        <textarea
          id="description"
          name="description"
          maxLength={2000}
          placeholder="Theme, print size, number of prints, posting expectations…"
        />
      </div>

      <div className="field">
        <label htmlFor="scope">Scope</label>
        <div className="options">
          {EXCHANGE_SCOPES.map((s) => (
            <label key={s} className="option">
              <input
                type="radio"
                name="scope"
                value={s}
                checked={scope === s}
                onChange={() => setScope(s)}
              />
              <span>
                <span className="option-title">{SCOPE_LABELS[s]}</span>
                <br />
                <span className="option-desc">{SCOPE_DESCRIPTIONS[s]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {scope === "REGIONAL" && (
        <div className="field">
          <label htmlFor="region">Region label</label>
          <input
            id="region"
            name="region"
            type="text"
            maxLength={80}
            placeholder="e.g. EU, North America"
          />
        </div>
      )}

      <div className="field">
        <label htmlFor="signupDeadline">Sign-up deadline (optional)</label>
        <input id="signupDeadline" name="signupDeadline" type="date" />
      </div>

      <SubmitButton />
    </form>
  );
}
