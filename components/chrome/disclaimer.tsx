export function Disclaimer({
  context = "clinical",
}: {
  context?: "clinical" | "marketing";
}) {
  if (context === "marketing") {
    return (
      <p className="text-sm text-ink-muted">
        MediBridge organises information. It does not give medical advice.
      </p>
    );
  }

  return (
    <p className="text-sm text-ink-muted">
      Information is provided by the patient/family and AI-extracted; verify clinically.
      MediBridge organises information. It does not give medical advice.
    </p>
  );
}
