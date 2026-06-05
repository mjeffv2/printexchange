"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  EXCHANGE_SCOPES,
  SCOPE_LABELS,
  SCOPE_DESCRIPTIONS,
  type ExchangeScopeValue,
} from "@/lib/validation";
import { updateProfileAction, type ProfileState } from "./actions";

type ProfileFormProps = {
  initial: {
    name: string;
    bio: string;
    city: string;
    country: string;
    region: string;
    preferences: ExchangeScopeValue[];
  };
};

const initialState: ProfileState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Saving…" : "Save profile"}
    </button>
  );
}

export function ProfileForm({ initial }: ProfileFormProps) {
  const [state, formAction] = useActionState(
    updateProfileAction,
    initialState,
  );

  return (
    <form action={formAction} className="stack">
      {state.error && <p className="alert alert-error">{state.error}</p>}
      {state.success && (
        <p className="alert alert-success">Profile saved.</p>
      )}

      <div className="field">
        <label htmlFor="name">Display name</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={80}
          defaultValue={initial.name}
        />
      </div>

      <div className="field">
        <label htmlFor="bio">Bio</label>
        <textarea
          id="bio"
          name="bio"
          maxLength={500}
          placeholder="What kind of photography do you make?"
          defaultValue={initial.bio}
        />
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor="city">City</label>
          <input
            id="city"
            name="city"
            type="text"
            maxLength={80}
            defaultValue={initial.city}
          />
        </div>
        <div className="field">
          <label htmlFor="country">Country</label>
          <input
            id="country"
            name="country"
            type="text"
            maxLength={80}
            defaultValue={initial.country}
          />
        </div>
      </div>

      <fieldset
        className="field"
        style={{ border: "none", padding: 0, margin: 0 }}
      >
        <label style={{ marginBottom: "0.25rem" }}>
          How far will you exchange?
        </label>
        <div className="options">
          {EXCHANGE_SCOPES.map((scope) => (
            <label key={scope} className="option">
              <input
                type="checkbox"
                name="preferences"
                value={scope}
                defaultChecked={initial.preferences.includes(scope)}
              />
              <span>
                <span className="option-title">{SCOPE_LABELS[scope]}</span>
                <br />
                <span className="option-desc">
                  {SCOPE_DESCRIPTIONS[scope]}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="region">Region label (optional)</label>
        <input
          id="region"
          name="region"
          type="text"
          maxLength={80}
          placeholder="e.g. EU, North America, Southeast Asia"
          defaultValue={initial.region}
        />
        <span className="muted" style={{ fontSize: "0.8rem" }}>
          Used when you select “Regional”.
        </span>
      </div>

      <SubmitButton />
    </form>
  );
}
