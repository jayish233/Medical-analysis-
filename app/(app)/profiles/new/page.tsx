import Link from "next/link";
import { NewProfileForm } from "@/components/profiles/new-profile-form";

export const metadata = { title: "Add person" };

export default function NewProfilePage() {
  return (
    <main className="mx-auto max-w-[1080px] px-4 py-10 md:px-6">
      <Link href="/dashboard" className="text-sm text-ink-muted">
        ← Your people
      </Link>
      <h1 className="mt-3 font-display text-[44px] leading-none font-normal">Add a person</h1>
      <p className="mt-2 mb-8 text-ink-muted">A card can be for you or for someone you look after.</p>
      <NewProfileForm />
    </main>
  );
}
