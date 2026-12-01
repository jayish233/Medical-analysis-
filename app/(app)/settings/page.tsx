import { Suspense } from "react";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { getContacts, listProfiles } from "@/lib/data";
import { RAJESH_PROFILE_ID } from "@/lib/fixtures/rajesh";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-ink-muted">Loading settings…</p>}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const [profiles, contacts] = await Promise.all([listProfiles(), getContacts(RAJESH_PROFILE_ID)]);
  return <SettingsScreen profiles={profiles} contacts={contacts} />;
}
