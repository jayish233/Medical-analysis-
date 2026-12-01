import { describe, expect, it } from "vitest";
import { canonicalBloodGroup, carryOverReview, duplicateAlerts, type MergeInput, mergeFacts } from "@/lib/ai/merge";
import { rajeshDocuments, rajeshFacts } from "@/lib/fixtures/rajesh";

let counter = 0;
const ids = () => `pf-${++counter}`;

const fact = (overrides: Partial<MergeInput> & Pick<MergeInput, "id" | "category" | "value">): MergeInput => ({
  normalized: null,
  confidence: 0.9,
  source: "document",
  docDate: "2025-01-01",
  ...overrides,
});

function rajeshInput(): MergeInput[] {
  const docs = new Map(rajeshDocuments().map((doc) => [doc.id, doc]));
  return rajeshFacts().map((item) => ({ ...item, docDate: docs.get(item.documentId)?.docDate ?? null }));
}

describe("mergeFacts", () => {
  it("flags the demo blood-group conflict and picks the newest report", () => {
    const merged = mergeFacts(rajeshInput(), ids);
    const blood = merged.find((item) => item.category === "blood_group");
    expect(blood).toMatchObject({ value: "B+", reviewReason: "conflict", reviewState: "needs_review", isCritical: true });
    expect(blood?.sourceFactIds).toEqual(["fact-bg-b", "fact-bg-o"]);
  });

  it("marks clopidogrel critical (antiplatelet) and omeprazole auto-ok", () => {
    const merged = mergeFacts(rajeshInput(), ids);
    const clopi = merged.find((item) => item.normalized.generic === "clopidogrel");
    const omep = merged.find((item) => item.normalized.generic === "omeprazole");
    expect(clopi).toMatchObject({ isCritical: true, reviewReason: "critical" });
    expect(omep).toMatchObject({ isCritical: false, reviewState: "auto_ok" });
  });

  it("sends voice-only facts and low-confidence facts to review", () => {
    const merged = mergeFacts(rajeshInput(), ids);
    expect(merged.find((item) => item.category === "procedure")?.reviewReason).toBe("voice_source");
    expect(merged.find((item) => item.category === "vital")?.reviewReason).toBe("low_confidence");
  });

  it("derives a critical class even when the model missed it", () => {
    const [merged] = mergeFacts([fact({ id: "w", category: "medication", value: "Warfarin 5 mg", normalized: { generic: "warfarin" } })], ids);
    expect(merged).toMatchObject({ isCritical: true, normalized: { criticalClass: "anticoagulant" } });
  });

  it("merges the same generic across documents, newest first, and flags a dose change", () => {
    const merged = mergeFacts(
      [
        fact({ id: "old", category: "medication", value: "Metformin 500 mg", normalized: { generic: "metformin", strength: "500 mg" }, docDate: "2023-01-01" }),
        fact({ id: "new", category: "medication", value: "Metformin 1000 mg", normalized: { generic: "metformin", strength: "1000 mg" }, docDate: "2025-01-01" }),
      ],
      ids,
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ value: "Metformin 1000 mg", reviewReason: "conflict", sourceFactIds: ["new", "old"] });
  });

  it("prefers documents over a newer voice note", () => {
    const merged = mergeFacts(
      [
        fact({ id: "v", category: "allergy", value: "Penicillin (voice)", normalized: { substance: "penicillin" }, source: "voice", docDate: null, confidence: 0.6 }),
        fact({ id: "d", category: "allergy", value: "Penicillin", normalized: { substance: "penicillin" } }),
      ],
      ids,
    );
    expect(merged[0]).toMatchObject({ value: "Penicillin", reviewReason: "critical", sourceFactIds: ["d", "v"] });
  });
});

describe("canonicalBloodGroup", () => {
  it.each([
    [{ value: "B positive", normalized: null }, "B+"],
    [{ value: "o +ve", normalized: null }, "O+"],
    [{ value: "AB NEG", normalized: null }, "AB-"],
    [{ value: "whatever", normalized: { abo: "A", rh: "negative" } }, "A-"],
  ])("%j → %s", (input, expected) => {
    expect(canonicalBloodGroup(input)).toBe(expected);
  });
});

describe("carryOverReview", () => {
  const [base] = mergeFacts([fact({ id: "s1", category: "allergy", value: "Sulfa", normalized: { substance: "sulfa" } })], ids);

  it("keeps an earlier confirmation when no new evidence arrived", () => {
    const [kept] = carryOverReview([base], [{ ...base, value: "Sulfa drugs", reviewState: "edited", confirmedAt: new Date(0) }]);
    expect(kept).toMatchObject({ value: "Sulfa drugs", reviewState: "edited" });
  });

  it("asks again when a new source appears", () => {
    const withNew = { ...base, sourceFactIds: ["s1", "s2"] };
    const [again] = carryOverReview([withNew], [{ ...base, reviewState: "confirmed", confirmedAt: new Date(0) }]);
    expect(again.reviewState).toBe("needs_review");
  });
});

describe("duplicateAlerts", () => {
  it("flags the same generic under two brands", () => {
    const input = [
      fact({ id: "a", category: "medication", value: "Ecosprin 75", normalized: { generic: "aspirin", brand: "Ecosprin" } }),
      fact({ id: "b", category: "medication", value: "Disprin 75", normalized: { generic: "aspirin", brand: "Disprin" } }),
    ];
    const merged = mergeFacts(input, ids);
    expect(duplicateAlerts(merged, input)).toEqual([expect.objectContaining({ type: "duplicate", origin: "rule", factIds: [merged[0].id] })]);
  });
});
