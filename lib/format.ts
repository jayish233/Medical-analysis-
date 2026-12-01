import type { Relation, Sex } from "@/lib/contracts/domain";

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ageFromDob(dob: string | null, now = new Date("2026-12-01")): number | null {
  if (!dob) return null;
  const born = new Date(dob);
  if (Number.isNaN(born.getTime())) return null;
  let age = now.getFullYear() - born.getFullYear();
  const month = now.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < born.getDate())) age -= 1;
  return age;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

const relationLabels: Record<Relation, string> = {
  self: "Me",
  father: "Father",
  mother: "Mother",
  spouse: "Spouse",
  child: "Child",
  other: "Other",
};

export function relationLabel(relation: Relation): string {
  return relationLabels[relation];
}

const sexLabels: Record<Sex, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
};

export function sexLabel(sex: Sex | null): string | null {
  if (!sex) return null;
  return sexLabels[sex];
}

export function appOrigin(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
