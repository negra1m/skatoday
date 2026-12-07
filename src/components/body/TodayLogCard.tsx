"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export type BodyValues = {
  weightKg?: number | null;
  waistCm?: number | null;
  bodyFatPct?: number | null;
  visceralFat?: number | null;
  muscleMassKg?: number | null;
  waterPct?: number | null;
  sleepHours?: number | null;
  energy?: number | null;
  mood?: number | null;
  notes?: string | null;
};

type FieldKey = Exclude<keyof BodyValues, "notes">;

export type TodayLogField = { key: FieldKey; label: string; step: string };

/**
 * Corpo > "Log de hoje".
 * - sem log de hoje: formulario aberto
 * - com log de hoje: resumo em chips + botao Editar (expande o form no mesmo lugar)
 */
export function TodayLogCard({
  action,
  fields,
  today,
  defaults,
  labels,
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: TodayLogField[];
  today: BodyValues | null;
  defaults: BodyValues | null;
  labels: { notes: string; save: string; cancel: string; edit: string };
}) {
  const [editing, setEditing] = useState(false);
  const showForm = !today || editing;
  const source = today ?? defaults;

  if (!showForm && today) {
    const filled = fields.filter((f) => today[f.key] != null);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {filled.map((f) => (
            <span
              key={f.key}
              className="inline-flex items-baseline gap-1 rounded-full bg-muted/50 px-2.5 py-1 text-xs"
            >
              <span className="text-[10px] text-muted-foreground">{f.label}</span>
              <span className="font-medium tabular-nums">{today[f.key]}</span>
            </span>
          ))}
        </div>
        {today.notes && <p className="truncate text-xs text-muted-foreground">{today.notes}</p>}
        <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => setEditing(true)}>
          {labels.edit}
        </Button>
      </div>
    );
  }

  return (
    <form
      action={async (fd) => {
        try {
          await action(fd);
        } finally {
          setEditing(false);
        }
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        {fields.map((f) => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={f.key}>{f.label}</Label>
            <Input id={f.key} name={f.key} type="number" step={f.step} defaultValue={source?.[f.key] ?? ""} />
          </div>
        ))}
      </div>
      <div className="space-y-1">
        <Label htmlFor="notes">{labels.notes}</Label>
        <Textarea id="notes" name="notes" rows={2} defaultValue={today?.notes ?? ""} />
      </div>
      <div className={today ? "grid grid-cols-2 gap-2" : ""}>
        {today && (
          <Button type="button" variant="outline" onClick={() => setEditing(false)}>
            {labels.cancel}
          </Button>
        )}
        <Button type="submit" className="w-full">
          {labels.save}
        </Button>
      </div>
    </form>
  );
}
