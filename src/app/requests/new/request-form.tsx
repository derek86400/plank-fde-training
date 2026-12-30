"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { PRIORITIES, TEAMS } from "@/lib/request-model";

import { submitRequest, type RequestFormState } from "./actions";

const initialState: RequestFormState = {
  errors: {},
  values: {
    title: "",
    details: "",
    team: "operations",
    priority: "normal",
  },
  revision: 0,
};

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  const message = messages?.[0];
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-destructive text-sm">
      {message}
    </p>
  );
}

export function RequestForm() {
  const [state, formAction, pending] = useActionState(
    submitRequest,
    initialState,
  );

  return (
    <form
      key={state.revision}
      action={formAction}
      className="flex max-w-xl flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <Input
          id="title"
          name="title"
          defaultValue={state.values.title}
          aria-invalid={Boolean(state.errors.title)}
          aria-describedby={state.errors.title ? "title-error" : undefined}
          className="h-10"
        />
        <FieldError id="title-error" messages={state.errors.title} />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="details" className="text-sm font-medium">
          Details
        </label>
        <Textarea
          id="details"
          name="details"
          defaultValue={state.values.details}
          aria-invalid={Boolean(state.errors.details)}
          aria-describedby={state.errors.details ? "details-error" : undefined}
          className="min-h-24"
        />
        <FieldError id="details-error" messages={state.errors.details} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="team" className="text-sm font-medium">
            Team
          </label>
          <NativeSelect
            id="team"
            name="team"
            defaultValue={state.values.team}
            aria-invalid={Boolean(state.errors.team)}
            aria-describedby={state.errors.team ? "team-error" : undefined}
            className="w-full"
          >
            {TEAMS.map((team) => (
              <NativeSelectOption key={team} value={team}>
                {team}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError id="team-error" messages={state.errors.team} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="priority" className="text-sm font-medium">
            Priority
          </label>
          <NativeSelect
            id="priority"
            name="priority"
            defaultValue={state.values.priority}
            aria-invalid={Boolean(state.errors.priority)}
            aria-describedby={
              state.errors.priority ? "priority-error" : undefined
            }
            className="w-full"
          >
            {PRIORITIES.map((priority) => (
              <NativeSelectOption key={priority} value={priority}>
                {priority}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError id="priority-error" messages={state.errors.priority} />
        </div>
      </div>

      <div>
        <Button type="submit" disabled={pending} className="h-10 px-4">
          {pending ? "Submitting…" : "Submit request"}
        </Button>
      </div>
    </form>
  );
}
