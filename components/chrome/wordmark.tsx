import Link from "next/link";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="font-display text-2xl text-ink">
      MediBridge
    </Link>
  );
}
