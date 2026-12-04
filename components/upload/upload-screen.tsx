"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
type LocalFile = {
  id: string;
  file: File;
  name: string;
  preview: string;
  blurry: boolean;
  size: string;
};

export function UploadScreen({ profileId, name }: { profileId: string; name: string }) {
  const router = useRouter();
  const cameraRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceNote, setVoiceNote] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<{ stop: () => void } | null>(null);

  const blurryCount = files.filter((file) => file.blurry).length;
  const summary = useMemo(() => {
    if (blurryCount === 1) return "1 needs a retake";
    if (blurryCount > 1) return `${blurryCount} need a retake`;
    return "";
  }, [blurryCount]);

  async function addFiles(list: FileList | null) {
    if (!list) return;
    const next: LocalFile[] = [];
    for (const file of Array.from(list)) {
      if (files.length + next.length >= 20) {
        setError("You can add up to 20 files in one batch.");
        break;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError(`${file.name} is over 10 MB.`);
        continue;
      }
      const blurry = await looksPoor(file);
      next.push({
        id: crypto.randomUUID(),
        file,
        name: file.name,
        preview: file.type.startsWith("image/") ? file.name : "PDF",
        blurry,
        size: formatSize(file.size),
      });
    }
    setFiles((current) => [...current, ...next]);
  }

  async function toggleVoice() {
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const type = media.mimeType || "audio/webm";
        const extension = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
        setVoiceNote(new File(chunks, `voice-note.${extension}`, { type }));
      };
      const started = Date.now();
      media.start();
      setVoiceNote(null);
      setRecording(true);
      const timer = window.setInterval(() => {
        const seconds = Math.min(120, Math.round((Date.now() - started) / 1000));
        setVoiceSeconds(seconds);
        if (seconds >= 120) recorder.current?.stop();
      }, 250);
      recorder.current = {
        stop: () => {
          window.clearInterval(timer);
          if (media.state !== "inactive") media.stop();
          setRecording(false);
        },
      };
    } catch {
      setError("We couldn't use the microphone.");
    }
  }

  /** One file per request, as the API expects; continues to processing if any upload succeeded. */
  async function submit() {
    const toSend = [...files.map((item) => item.file), ...(voiceNote ? [voiceNote] : [])];
    if (toSend.length === 0) return;
    setUploading(true);
    setError(null);
    const results = await Promise.all(
      toSend.map(async (file) => {
        const body = new FormData();
        body.set("profileId", profileId);
        body.set("file", file);
        try {
          const response = await fetch("/api/documents", { method: "POST", body });
          if (response.ok) return null;
          const data = (await response.json().catch(() => null)) as { error?: string } | null;
          return data?.error ?? `${file.name} couldn't be uploaded.`;
        } catch {
          return `${file.name} couldn't be uploaded. Check your connection.`;
        }
      }),
    );
    const failures = results.filter((result): result is string => result !== null);
    if (failures.length < toSend.length) {
      router.push(`/profiles/${profileId}/processing`);
      return;
    }
    setUploading(false);
    setError(failures.join(" "));
  }

  const first = name.split(" ")[0];

  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-10 pb-28 md:px-6">
      <a href="/dashboard" className="text-sm text-ink-muted">
        ← Your people
      </a>
      <h1 className="mt-3 font-display text-[44px] leading-none font-normal">Add {first}&rsquo;s documents</h1>
      <p className="mt-1.5 mb-7 text-ink-muted">
        Everything helps: handwritten prescriptions, lab reports, discharge summaries, scans. Any language.
      </p>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999] basis-[560px] flex-col gap-5">
          <div
            className="rounded-xl border-[1.5px] border-dashed border-line bg-surface-muted px-6 py-12 text-center"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void addFiles(event.dataTransfer.files);
            }}
          >
            <Upload aria-hidden="true" className="mx-auto size-10 text-primary" strokeWidth={1.6} />
            <div className="mt-3 text-lg font-semibold">Drop prescriptions, lab reports, discharge summaries, scans</div>
            <p className="mt-1.5 text-sm text-ink-muted">JPG, PNG, HEIC or PDF · up to 10 MB each · 20 per batch</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button onClick={() => cameraRef.current?.click()}>
                <Camera aria-hidden="true" className="size-4" />
                Take photo
              </Button>
              <Button variant="secondary" className="bg-surface" onClick={() => filesRef.current?.click()}>
                Choose files
              </Button>
            </div>
            <input
              ref={cameraRef}
              className="sr-only"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => void addFiles(event.target.files)}
            />
            <input
              ref={filesRef}
              className="sr-only"
              type="file"
              accept="image/*,application/pdf,.heic,.heif"
              multiple
              onChange={(event) => void addFiles(event.target.files)}
            />
          </div>
          {error ? <p className="text-sm text-warning">{error}</p> : null}
          {files.length > 0 ? (
            <div>
              <div className="mb-3 text-sm font-semibold">Added · {files.length} files</div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {files.map((file) => (
                  <li key={file.id} className="overflow-hidden rounded-md border border-line bg-surface">
                    <div className="h-24 overflow-hidden border-b border-surface-muted bg-surface px-2.5 py-2 font-hand text-[15px] leading-snug whitespace-pre-line text-ink">
                      {file.preview}
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="truncate text-[13px] font-medium">{file.name}</div>
                      <button
                        type="button"
                        className="mt-1 min-h-11 text-left text-xs text-ink-muted"
                        onClick={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
                      >
                        {file.blurry ? <span className="font-medium text-warning">Looks blurry. Retake?</span> : `Remove · ${file.size}`}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        <aside className="flex min-w-0 flex-1 basis-[300px] flex-col gap-4">
          <div className="rounded-lg border border-line bg-surface p-6">
            <div className="text-base font-semibold">Voice note</div>
            <p className="mt-1.5 mb-4 text-sm leading-normal text-ink-muted">
              Tell us anything the papers don&apos;t say. For example: &quot;Allergic to sulfa, had a stent in 2021.&quot;
            </p>
            <div className="flex items-center gap-3 rounded-md bg-paper p-2.5">
              <button
                type="button"
                aria-label={recording ? "Stop recording" : "Record a voice note"}
                onClick={() => void toggleVoice()}
                className="inline-flex size-11 items-center justify-center rounded-full bg-ink text-surface"
              >
                {recording ? <span className="size-3.5 rounded-sm bg-surface" /> : <span className="size-3.5 rounded-full bg-critical" />}
              </button>
              <div
                className="h-7 flex-1 rounded-sm bg-[repeating-linear-gradient(90deg,var(--color-primary)_0_3px,transparent_3px_7px)] opacity-55"
                aria-hidden="true"
              />
              <span className="font-mono text-[13px]">{formatClock(voiceSeconds)}</span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">Up to 2 minutes. Facts from voice notes always ask for your review.</p>
          </div>
          <div className="rounded-lg bg-primary-soft p-5 text-sm leading-normal">
            <b>Tips for better reads</b>
            <br />
            Lay papers flat in good light. One page per photo. Include old papers too, since dates help us find what&apos;s current.
          </div>
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center gap-3 px-4 py-3.5 md:px-6">
          <p className="flex-1 text-sm text-ink-muted">
            <b className="text-ink">{files.length} files</b>
            {" · "}
            {recording ? "recording voice note…" : voiceNote ? "1 voice note" : "no voice note"}
            {summary ? ` · ${summary}` : ""}
          </p>
          <Button disabled={uploading || recording || (files.length === 0 && !voiceNote)} onClick={() => void submit()}>
            {uploading ? "Uploading…" : "Read my documents →"}
          </Button>
        </div>
      </div>
    </main>
  );
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatClock(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

async function looksPoor(file: File) {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return false;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext("2d");
    if (!context) return false;
    context.drawImage(bitmap, 0, 0, 32, 32);
    const data = context.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    const samples: number[] = [];
    for (let index = 0; index < data.length; index += 4) {
      const luminance = 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
      samples.push(luminance);
      sum += luminance;
    }
    const mean = sum / samples.length;
    const variance = samples.reduce((total, value) => total + (value - mean) ** 2, 0) / samples.length;
    bitmap.close();
    return mean < 50 || variance < 120;
  } catch {
    return false;
  }
}
