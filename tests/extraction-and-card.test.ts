import { describe, expect, it } from "vitest";
import { cleanExtractedFacts, isoDateOrNull } from "@/lib/ai/schemas";
import { errorLabel } from "@/lib/log";
import { buildSnapshot } from "@/lib/snapshot";
import { sniffFile } from "@/lib/storage";
import { looksLikeShareToken, newShareToken, uaFamily } from "@/lib/tokens";

const validFact = {
  category: "allergy",
  value: "Sulfa drugs",
  normalized: { substance: "sulfonamide", generic: null },
  sourceQuote: "Allergic to sulfa",
  bbox: { page: 1, ymin: 10, xmin: 10, ymax: 50, xmax: 500 },
  confidence: 0.92,
};

describe("cleanExtractedFacts", () => {
  it("drops facts without a sourceQuote and strips null normalised fields", () => {
    const cleaned = cleanExtractedFacts([validFact, { ...validFact, sourceQuote: "   " }, { nonsense: true }], false);
    expect(cleaned).toHaveLength(1);
    expect(cleaned[0].normalized).toEqual({ substance: "sulfonamide" });
    expect(cleaned[0].source).toBe("document");
  });

  it("caps voice confidence at 0.6 and drops boxes", () => {
    const [voice] = cleanExtractedFacts([validFact], true);
    expect(voice).toMatchObject({ confidence: 0.6, bbox: null, source: "voice" });
  });

  it("keeps the fact but drops a malformed box", () => {
    const [fact] = cleanExtractedFacts([{ ...validFact, bbox: { page: 0, ymin: 5000 } }], false);
    expect(fact.bbox).toBeNull();
  });
});

describe("isoDateOrNull", () => {
  it("accepts real dates only", () => {
    expect(isoDateOrNull("2025-03-12")).toBe("2025-03-12");
    expect(isoDateOrNull("2025-02-30")).toBeNull();
    expect(isoDateOrNull("12/03/2025")).toBeNull();
    expect(isoDateOrNull(null)).toBeNull();
  });
});

describe("sniffFile", () => {
  const bytes = (...values: (number | string)[]) =>
    new Uint8Array(values.flatMap((value) => (typeof value === "string" ? [...value].map((char) => char.charCodeAt(0)) : [value])));

  it("detects accepted types from magic bytes", () => {
    expect(sniffFile(bytes("%PDF-1.7"))?.kind).toBe("pdf");
    expect(sniffFile(bytes(0xff, 0xd8, 0xff, 0xe0))?.mimeType).toBe("image/jpeg");
    expect(sniffFile(bytes(0x89, "PNG"))?.mimeType).toBe("image/png");
    expect(sniffFile(bytes(0, 0, 0, 0x18, "ftypheic"))?.mimeType).toBe("image/heic");
    expect(sniffFile(bytes(0x1a, 0x45, 0xdf, 0xa3))?.kind).toBe("voice");
  });

  it("rejects HTML and SVG pretending to be images", () => {
    expect(sniffFile(bytes("<html>"))).toBeNull();
    expect(sniffFile(bytes("<svg xmlns"))).toBeNull();
  });
});

describe("errorLabel", () => {
  it("never leaks query params from database errors", () => {
    const dbError = new Error("Failed query: insert into facts values ($1)\nparams: Allergic to sulfa", { cause: { code: "23505" } });
    expect(errorLabel(dbError)).toBe("Error: query failed (pg 23505)");
    expect(errorLabel(new Error("GEMINI_API_KEY is not set"))).toContain("GEMINI_API_KEY");
  });
});

describe("tokens", () => {
  it("creates 32-char URL-safe tokens", () => {
    const token = newShareToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(looksLikeShareToken(token)).toBe(true);
    expect(looksLikeShareToken("../etc")).toBe(false);
  });

  it("coarsens user agents", () => {
    expect(uaFamily("Mozilla/5.0 (iPhone) AppleWebKit Version/17 Mobile Safari/604.1")).toBe("Mobile · Safari");
    expect(uaFamily("Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36 Edg/130")).toBe("Desktop · Edge");
    expect(uaFamily(null)).toBe("Desktop · Other");
  });
});

describe("buildSnapshot", () => {
  it("includes only reviewed facts and never the date of birth", () => {
    const snapshot = buildSnapshot({
      profile: { fullName: "Rajesh Kumar", dob: "1964-04-12", sex: "male" },
      facts: [
        { category: "allergy", value: "Sulfa drugs", normalized: null, reviewState: "confirmed" },
        { category: "blood_group", value: "B+", normalized: null, reviewState: "confirmed" },
        {
          category: "medication",
          value: "Clopidogrel 75 mg OD",
          normalized: { generic: "clopidogrel", brand: "Clopilet", strength: "75 mg", frequency: "OD", criticalClass: "antiplatelet" },
          reviewState: "confirmed",
        },
        { category: "procedure", value: "Angioplasty", normalized: null, reviewState: "needs_review" },
        { category: "condition", value: "Rejected thing", normalized: null, reviewState: "rejected" },
        { category: "condition", value: "Type 2 diabetes", normalized: null, reviewState: "auto_ok" },
      ],
      labDates: new Map(),
      contacts: [{ name: "Ananya", relation: "Daughter", phone: "+91 98470 11223" }],
      now: new Date("2026-12-01T00:00:00Z"),
    });

    expect(snapshot).toMatchObject({ name: "Rajesh Kumar", age: 62, sex: "Male", bloodGroup: "B+", allergies: ["Sulfa drugs"], conditions: ["Type 2 diabetes"] });
    expect(snapshot.criticalMeds).toEqual([
      { generic: "Clopidogrel", brand: "Clopilet", dose: "75 mg", frequency: "once daily", criticalLabel: "Blood thinner" },
    ]);
    expect(JSON.stringify(snapshot)).not.toContain("1964");
    expect(JSON.stringify(snapshot)).not.toContain("Angioplasty");
  });
});
