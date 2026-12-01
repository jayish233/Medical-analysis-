import { describe, expect, it } from "vitest";
import { checkAllergyConflicts, checkInteractions, criticalClassOf, type SafetyMed } from "@/lib/safety/check";
import { genericMatches, interactionRules } from "@/lib/safety/interaction-rules";

const med = (id: string, generic: string, prescriber: string | null = null): SafetyMed => ({ id, generic, prescriber });

describe("interaction rules", () => {
  it("flags clopidogrel + omeprazole across doctors as high, rule-based", () => {
    const alerts = checkInteractions([med("a", "clopidogrel", "Dr. S. Nair"), med("b", "omeprazole", "Dr. R. Singh")]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ type: "interaction", severity: "high", origin: "rule", factIds: ["a", "b"] });
    expect(alerts[0].detail).toContain("Dr. S. Nair, Dr. R. Singh");
  });

  it("catches every rule-table pair (PRD: 100% of rule cases)", () => {
    for (const rule of interactionRules) {
      const alerts = checkInteractions([med("a", rule.a[0]), med("b", rule.b[0])]);
      expect(alerts.length, rule.id).toBeGreaterThan(0);
    }
  });

  it("matches warfarin + any NSAID", () => {
    expect(checkInteractions([med("a", "warfarin"), med("b", "diclofenac")])).toHaveLength(1);
  });

  it("does not flag unrelated medicines", () => {
    expect(checkInteractions([med("a", "metformin"), med("b", "atorvastatin")])).toEqual([]);
  });

  it("matches whole words only", () => {
    expect(genericMatches("insulin glargine", "insulin")).toBe(true);
    expect(genericMatches("amoxicillin + clavulanic acid", "amoxicillin")).toBe(true);
    expect(genericMatches("aspirinx", "aspirin")).toBe(false);
  });
});

describe("allergy classes", () => {
  it("flags a sulfa allergy against co-trimoxazole", () => {
    const alerts = checkAllergyConflicts([med("m", "sulfamethoxazole + trimethoprim")], [{ id: "al", text: "Allergic to sulfa drugs" }]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ type: "allergy_conflict", severity: "high", factIds: ["al", "m"] });
  });

  it("flags a penicillin allergy against amoxicillin", () => {
    expect(checkAllergyConflicts([med("m", "amoxicillin")], [{ id: "al", text: "Penicillin" }])).toHaveLength(1);
  });

  it("flags an NSAID allergy against aspirin", () => {
    expect(checkAllergyConflicts([med("m", "aspirin")], [{ id: "al", text: "NSAIDs" }])).toHaveLength(1);
  });

  it("ignores unrelated allergies", () => {
    expect(checkAllergyConflicts([med("m", "aspirin")], [{ id: "al", text: "Peanuts" }])).toEqual([]);
  });
});

describe("critical classes", () => {
  it("classifies blood thinners, insulin and steroids", () => {
    expect(criticalClassOf("clopidogrel")).toBe("antiplatelet");
    expect(criticalClassOf("warfarin")).toBe("anticoagulant");
    expect(criticalClassOf("insulin glargine")).toBe("insulin");
    expect(criticalClassOf("prednisolone")).toBe("steroid");
    expect(criticalClassOf("metformin")).toBeNull();
  });
});
