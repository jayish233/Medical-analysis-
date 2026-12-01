"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Relation, Sex } from "@/lib/contracts/domain";
import { relations, sexes } from "@/lib/contracts/domain";
import { createProfileSchema } from "@/lib/contracts/schemas";
import { createProfile } from "@/lib/data/actions";
import { relationLabel, sexLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NewProfileForm() {
  const router = useRouter();
  const [relation, setRelation] = useState<Relation>("father");
  const [sex, setSex] = useState<Sex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setError(null);
    const parsed = createProfileSchema.safeParse({
      fullName: formData.get("fullName"),
      dob: formData.get("dob") || "",
      sex,
      relation,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setPending(true);
    try {
      const created = await createProfile({
        fullName: parsed.data.fullName,
        dob: parsed.data.dob ? parsed.data.dob : null,
        sex: parsed.data.sex,
        relation: parsed.data.relation,
      });
      router.push(`/profiles/${created.id}/upload`);
    } catch {
      setError("We couldn't save that profile in this preview.");
      setPending(false);
    }
  }

  return (
    <form action={onSubmit} className="mx-auto flex max-w-xl flex-col gap-6 rounded-lg border border-line bg-surface p-6 md:p-8">
      <div>
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" required className="mt-2" placeholder="Rajesh Kumar" />
      </div>
      <div>
        <Label htmlFor="dob">Date of birth</Label>
        <Input id="dob" name="dob" type="date" className="mt-2" />
      </div>
      <fieldset>
        <legend className="text-[13px] font-medium">Sex</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {sexes.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={sex === option}
              onClick={() => setSex(option)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-medium",
                sex === option ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface",
              )}
            >
              {sexLabel(option)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-[13px] font-medium">Relation</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {relations.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={relation === option}
              onClick={() => setRelation(option)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-medium",
                relation === option ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface",
              )}
            >
              {relationLabel(option)}
            </button>
          ))}
        </div>
      </fieldset>
      {error ? <p className="text-sm text-warning">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Continue to documents"}
      </Button>
    </form>
  );
}
