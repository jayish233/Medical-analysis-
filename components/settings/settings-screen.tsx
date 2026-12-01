"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Disclaimer } from "@/components/chrome/disclaimer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EmergencyContact, ProfileSummary } from "@/lib/contracts/domain";
import { deleteProfile, updateContacts } from "@/lib/data/actions";
import { RAJESH_PROFILE_ID } from "@/lib/fixtures/rajesh";

export function SettingsScreen({
  profiles,
  contacts,
}: {
  profiles: ProfileSummary[];
  contacts: EmergencyContact[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(contacts.map((contact) => ({ ...contact })));
  const [saved, setSaved] = useState(false);
  const [target, setTarget] = useState<ProfileSummary | null>(null);

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-10 md:px-6">
      <h1 className="font-display text-[44px] leading-none font-normal">Settings</h1>
      <p className="mt-2 mb-8 text-ink-muted">Contacts on the card, and removing a profile from this preview.</p>
      <Tabs defaultValue="contacts">
        <TabsList>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="delete">Delete</TabsTrigger>
        </TabsList>
        <TabsContent value="contacts">
          <form
            className="flex max-w-xl flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void updateContacts({
                profileId: RAJESH_PROFILE_ID,
                contacts: rows.map((row) => ({ name: row.name, relation: row.relation, phone: row.phone })),
              }).then(() => setSaved(true));
            }}
          >
            {rows.map((row, index) => (
              <div key={row.id} className="grid gap-2 sm:grid-cols-3">
                <Input
                  aria-label="Contact name"
                  value={row.name}
                  onChange={(event) => updateRow(index, "name", event.target.value)}
                />
                <Input
                  aria-label="Relation"
                  value={row.relation}
                  onChange={(event) => updateRow(index, "relation", event.target.value)}
                />
                <Input
                  aria-label="Phone"
                  value={row.phone}
                  onChange={(event) => updateRow(index, "phone", event.target.value)}
                />
              </div>
            ))}
            <Button type="submit">Save contacts</Button>
            {saved ? <p className="text-sm text-verified">Saved for this preview.</p> : null}
          </form>
        </TabsContent>
        <TabsContent value="delete">
          <ul className="flex max-w-xl flex-col gap-3">
            {profiles.map((profile) => (
              <li key={profile.id} className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3">
                <span className="font-medium">{profile.fullName}</span>
                <Button variant="secondary" onClick={() => setTarget(profile)}>
                  Delete profile
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-xl text-sm text-ink-muted">
            Deleting a profile removes it from this preview. Connected accounts will also delete stored files.
          </p>
        </TabsContent>
      </Tabs>
      <div className="mt-10">
        <Disclaimer />
      </div>
      <Dialog open={Boolean(target)} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent>
          <DialogTitle>Delete {target?.fullName}?</DialogTitle>
          <DialogDescription>
            This removes the profile, documents and emergency card from the preview. The action cannot be undone from the card link.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Keep profile
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (!target) return;
                void deleteProfile({ profileId: target.id }).then(() => {
                  setTarget(null);
                  router.refresh();
                });
              }}
            >
              Delete {target?.fullName}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );

  function updateRow(index: number, key: "name" | "relation" | "phone", value: string) {
    setSaved(false);
    setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)));
  }
}
