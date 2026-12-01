import { redirect } from "next/navigation";
import { PROFILE_IDS } from "@/lib/fixtures/rajesh";

export function generateStaticParams() {
  return PROFILE_IDS.map((profileId) => ({ profileId }));
}

export default function ProfileSettingsPage() {
  redirect("/settings");
}
