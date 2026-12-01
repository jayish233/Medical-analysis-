import type {
  Alert,
  Conflict,
  Document,
  EmergencyCard,
  EmergencyContact,
  Fact,
  Profile,
  ProfileFact,
  ProfileSummary,
} from "@/lib/contracts/domain";
import { ageFromDob } from "@/lib/format";

export const RAJESH_PROFILE_ID = "11111111-1111-4111-8111-111111111111";
export const LAKSHMI_PROFILE_ID = "11111111-1111-4111-8111-111111111112";
export const JAYISH_PROFILE_ID = "11111111-1111-4111-8111-111111111113";
export const RAJESH_CARD_ID = "22222222-2222-4222-8222-222222222222";
export const RAJESH_TOKEN = "k9Qm3pL8nR2vT7wY4xZ1aB6cD0eF";
export const PROFILE_IDS = [RAJESH_PROFILE_ID, LAKSHMI_PROFILE_ID, JAYISH_PROFILE_ID];

const profile: Profile = {
  id: RAJESH_PROFILE_ID,
  fullName: "Rajesh Kumar",
  dob: "1964-04-12",
  sex: "male",
  relation: "father",
  status: "live",
  createdAt: "2026-11-20T09:00:00.000Z",
  updatedAt: "2026-12-01T08:30:00.000Z",
};

export function rajeshProfile(): Profile {
  return profile;
}

export function rajeshSummary(): ProfileSummary {
  return {
    ...profile,
    status: "live",
    age: ageFromDob(profile.dob),
    needsReviewCount: 0,
    documentCount: 14,
    factCount: 42,
    viewCount: 3,
    alertCount: 0,
    updatedLabel: "Updated 01 Dec 2026",
    emptyDetail: null,
    action: "card",
  };
}

const lakshmi: Profile = {
  id: LAKSHMI_PROFILE_ID,
  fullName: "Lakshmi Kumar",
  dob: "1968-03-01",
  sex: "female",
  relation: "mother",
  status: "needs_review",
  createdAt: "2026-12-01T07:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const jayish: Profile = {
  id: JAYISH_PROFILE_ID,
  fullName: "S. Jayish",
  dob: null,
  sex: null,
  relation: "self",
  status: "draft",
  createdAt: "2026-12-01T11:00:00.000Z",
  updatedAt: "2026-12-01T11:00:00.000Z",
};

export function allProfiles(): Profile[] {
  return [profile, lakshmi, jayish];
}

export function profileById(id: string): Profile | null {
  return allProfiles().find((item) => item.id === id) ?? null;
}

export function peopleSummaries(): ProfileSummary[] {
  return [
    rajeshSummary(),
    {
      ...lakshmi,
      age: ageFromDob(lakshmi.dob),
      needsReviewCount: 5,
      documentCount: 8,
      factCount: 27,
      viewCount: 0,
      alertCount: 1,
      updatedLabel: "Updated today",
      emptyDetail: null,
      action: "review",
    },
    {
      ...jayish,
      age: null,
      needsReviewCount: 0,
      documentCount: 0,
      factCount: 0,
      viewCount: 0,
      alertCount: 0,
      updatedLabel: "Created today",
      emptyDetail: "No documents yet.",
      action: "upload",
    },
  ];
}

export const fixtureFileByDocumentId: Record<string, string> = {
  "doc-nair": "rx-nair.svg",
  "doc-iyer": "rx-iyer.svg",
  "doc-lab": "lab-b.svg",
  "doc-discharge": "discharge.svg",
};

export function rajeshDocuments(): Document[] {
  return [
    {
      id: "doc-nair",
      profileId: RAJESH_PROFILE_ID,
      mimeType: "image/svg+xml",
      kind: "image",
      docType: "prescription",
      docDate: "2025-03-12",
      facility: "City Clinic",
      doctor: "Dr. S. Nair",
      status: "extracted",
      error: null,
      fileName: "nair-prescription.jpg",
    },
    {
      id: "doc-iyer",
      profileId: RAJESH_PROFILE_ID,
      mimeType: "image/svg+xml",
      kind: "image",
      docType: "prescription",
      docDate: "2025-06-02",
      facility: "Lakeview Clinic",
      doctor: "Dr. R. Singh",
      status: "extracted",
      error: null,
      fileName: "iyer-prescription.jpg",
    },
    {
      id: "doc-lab",
      profileId: RAJESH_PROFILE_ID,
      mimeType: "image/svg+xml",
      kind: "image",
      docType: "lab_report",
      docDate: "2024-11-03",
      facility: "Amrita Hospital",
      doctor: null,
      status: "extracted",
      error: null,
      fileName: "blood-group-lab.jpg",
    },
    {
      id: "doc-discharge",
      profileId: RAJESH_PROFILE_ID,
      mimeType: "image/svg+xml",
      kind: "pdf",
      docType: "discharge_summary",
      docDate: "2021-08-18",
      facility: "Amrita Hospital",
      doctor: "Dr. P. Menon",
      status: "extracted",
      error: null,
      fileName: "discharge-summary.pdf",
    },
    {
      id: "doc-voice",
      profileId: RAJESH_PROFILE_ID,
      mimeType: "audio/webm",
      kind: "voice",
      docType: "other",
      docDate: "2026-12-01",
      facility: null,
      doctor: null,
      status: "extracted",
      error: null,
      fileName: "voice-note.webm",
    },
  ];
}

export function rajeshFacts(): Fact[] {
  return [
    {
      id: "fact-sulfa",
      documentId: "doc-nair",
      profileId: RAJESH_PROFILE_ID,
      category: "allergy",
      value: "Sulfa drugs",
      normalized: { substance: "sulfonamide" },
      sourceQuote: "Allergic to sulfa drugs",
      bbox: { page: 1, ymin: 900, xmin: 70, ymax: 1020, xmax: 760 },
      confidence: 0.91,
      source: "document",
    },
    {
      id: "fact-clopi",
      documentId: "doc-nair",
      profileId: RAJESH_PROFILE_ID,
      category: "medication",
      value: "Clopidogrel 75 mg OD",
      normalized: {
        generic: "clopidogrel",
        brand: "Clopilet",
        strength: "75 mg",
        frequency: "OD",
        criticalClass: "antiplatelet",
      },
      sourceQuote: "Tab Clopilet 75 mg 1-0-0",
      bbox: { page: 1, ymin: 560, xmin: 70, ymax: 700, xmax: 820 },
      confidence: 0.88,
      source: "document",
    },
    {
      id: "fact-omep",
      documentId: "doc-iyer",
      profileId: RAJESH_PROFILE_ID,
      category: "medication",
      value: "Omeprazole 20 mg OD",
      normalized: {
        generic: "omeprazole",
        brand: "Omez",
        strength: "20 mg",
        frequency: "OD",
      },
      sourceQuote: "Cap Omez 20 mg once daily",
      bbox: { page: 1, ymin: 560, xmin: 70, ymax: 700, xmax: 820 },
      confidence: 0.93,
      source: "document",
    },
    {
      id: "fact-bg-b",
      documentId: "doc-lab",
      profileId: RAJESH_PROFILE_ID,
      category: "blood_group",
      value: "B+",
      normalized: { abo: "B", rh: "positive" },
      sourceQuote: "Blood group: B positive",
      bbox: { page: 1, ymin: 620, xmin: 80, ymax: 820, xmax: 700 },
      confidence: 0.96,
      source: "document",
    },
    {
      id: "fact-bg-o",
      documentId: "doc-discharge",
      profileId: RAJESH_PROFILE_ID,
      category: "blood_group",
      value: "O+",
      normalized: { abo: "O", rh: "positive" },
      sourceQuote: "Blood group O positive",
      bbox: { page: 1, ymin: 480, xmin: 70, ymax: 620, xmax: 720 },
      confidence: 0.84,
      source: "document",
    },
    {
      id: "fact-stent",
      documentId: "doc-discharge",
      profileId: RAJESH_PROFILE_ID,
      category: "implant_device",
      value: "Coronary stent (2021)",
      normalized: { device: "coronary stent", year: "2021" },
      sourceQuote: "Coronary stent placed 2021",
      bbox: { page: 1, ymin: 700, xmin: 70, ymax: 860, xmax: 860 },
      confidence: 0.9,
      source: "document",
    },
    {
      id: "fact-dm",
      documentId: "doc-discharge",
      profileId: RAJESH_PROFILE_ID,
      category: "condition",
      value: "Type 2 diabetes",
      normalized: { condition: "type 2 diabetes mellitus" },
      sourceQuote: "Known case of type 2 diabetes mellitus",
      bbox: { page: 1, ymin: 900, xmin: 70, ymax: 1040, xmax: 900 },
      confidence: 0.94,
      source: "document",
    },
    {
      id: "fact-voice-angio",
      documentId: "doc-voice",
      profileId: RAJESH_PROFILE_ID,
      category: "procedure",
      value: "Angioplasty at Amrita, 2021",
      normalized: { procedure: "angioplasty", year: "2021", facility: "Amrita" },
      sourceQuote: "Papa had angioplasty in 2021 at Amrita",
      bbox: null,
      confidence: 0.6,
      source: "voice",
    },
    {
      id: "fact-hba1c",
      documentId: "doc-lab",
      profileId: RAJESH_PROFILE_ID,
      category: "lab_result",
      value: "HbA1c 7.4%",
      normalized: { analyte: "HbA1c", value: "7.4%" },
      sourceQuote: "HbA1c 7.4%",
      bbox: { page: 1, ymin: 880, xmin: 80, ymax: 1020, xmax: 640 },
      confidence: 0.92,
      source: "document",
    },
    {
      id: "fact-bp",
      documentId: "doc-nair",
      profileId: RAJESH_PROFILE_ID,
      category: "vital",
      value: "BP 138/86 mmHg",
      normalized: { systolic: "138", diastolic: "86", unit: "mmHg" },
      sourceQuote: "BP 138/86",
      bbox: { page: 1, ymin: 740, xmin: 70, ymax: 860, xmax: 520 },
      confidence: 0.62,
      source: "document",
    },
    {
      id: "fact-dr-nair",
      documentId: "doc-nair",
      profileId: RAJESH_PROFILE_ID,
      category: "doctor",
      value: "Dr. S. Nair",
      normalized: { name: "S. Nair" },
      sourceQuote: "Dr. S. Nair",
      bbox: { page: 1, ymin: 180, xmin: 70, ymax: 300, xmax: 640 },
      confidence: 0.97,
      source: "document",
    },
    {
      id: "fact-dr-iyer",
      documentId: "doc-iyer",
      profileId: RAJESH_PROFILE_ID,
      category: "doctor",
      value: "Dr. R. Singh",
      normalized: { name: "R. Singh" },
      sourceQuote: "Dr. R. Singh",
      bbox: { page: 1, ymin: 180, xmin: 70, ymax: 300, xmax: 640 },
      confidence: 0.95,
      source: "document",
    },
    {
      id: "fact-amrita",
      documentId: "doc-discharge",
      profileId: RAJESH_PROFILE_ID,
      category: "facility",
      value: "Amrita Hospital",
      normalized: { name: "Amrita Hospital" },
      sourceQuote: "Amrita Hospital",
      bbox: { page: 1, ymin: 160, xmin: 70, ymax: 280, xmax: 700 },
      confidence: 0.98,
      source: "document",
    },
  ];
}

export function rajeshProfileFacts(): ProfileFact[] {
  return [
    fact("pf-sulfa", "allergy", "Sulfa drugs", { substance: "sulfonamide" }, true, "needs_review", "critical", ["fact-sulfa"]),
    fact(
      "pf-clopi",
      "medication",
      "Clopidogrel 75 mg OD",
      { generic: "clopidogrel", brand: "Clopilet", strength: "75 mg", frequency: "OD", criticalClass: "antiplatelet" },
      true,
      "needs_review",
      "critical",
      ["fact-clopi"],
    ),
    fact(
      "pf-omep",
      "medication",
      "Omeprazole 20 mg OD",
      { generic: "omeprazole", brand: "Omez", strength: "20 mg", frequency: "OD" },
      false,
      "auto_ok",
      null,
      ["fact-omep"],
    ),
    fact(
      "pf-stent",
      "implant_device",
      "Coronary stent (2021)",
      { device: "coronary stent", year: "2021" },
      true,
      "needs_review",
      "critical",
      ["fact-stent"],
    ),
    fact(
      "pf-dm",
      "condition",
      "Type 2 diabetes",
      { condition: "type 2 diabetes mellitus" },
      false,
      "auto_ok",
      null,
      ["fact-dm"],
    ),
    fact(
      "pf-angio",
      "procedure",
      "Angioplasty at Amrita, 2021",
      { procedure: "angioplasty", year: "2021" },
      false,
      "needs_review",
      "voice_source",
      ["fact-voice-angio"],
    ),
    fact(
      "pf-hba1c",
      "lab_result",
      "HbA1c 7.4%",
      { analyte: "HbA1c", value: "7.4%" },
      false,
      "auto_ok",
      null,
      ["fact-hba1c"],
    ),
    fact(
      "pf-bp",
      "vital",
      "BP 138/86 mmHg",
      { systolic: "138", diastolic: "86" },
      false,
      "needs_review",
      "low_confidence",
      ["fact-bp"],
    ),
    fact("pf-nair", "doctor", "Dr. S. Nair", { name: "S. Nair" }, false, "auto_ok", null, ["fact-dr-nair"]),
    fact("pf-iyer", "doctor", "Dr. R. Singh", { name: "R. Singh" }, false, "auto_ok", null, ["fact-dr-iyer"]),
    fact("pf-amrita", "facility", "Amrita Hospital", { name: "Amrita Hospital" }, false, "auto_ok", null, ["fact-amrita"]),
  ];
}

function fact(
  id: string,
  category: ProfileFact["category"],
  value: string,
  normalized: Record<string, string>,
  isCritical: boolean,
  reviewState: ProfileFact["reviewState"],
  reviewReason: ProfileFact["reviewReason"],
  sourceFactIds: string[],
): ProfileFact {
  return {
    id,
    profileId: RAJESH_PROFILE_ID,
    category,
    value,
    normalized,
    isCritical,
    reviewState,
    reviewReason,
    sourceFactIds,
    supersededBy: null,
    confirmedAt: null,
  };
}

export function rajeshAlerts(): Alert[] {
  return [
    {
      id: "alert-clopi-omep",
      profileId: RAJESH_PROFILE_ID,
      type: "interaction",
      severity: "high",
      origin: "rule",
      title: "Clopidogrel + Omeprazole",
      detail:
        "Omeprazole can reduce how well clopidogrel works. They were prescribed by different doctors (Dr. Nair, Dr. Singh). Ask the prescribing doctor whether both are still needed.",
      factIds: ["pf-clopi", "pf-omep"],
      dismissedAt: null,
    },
    {
      id: "alert-bg",
      profileId: RAJESH_PROFILE_ID,
      type: "conflict",
      severity: "medium",
      origin: "ai",
      title: "Blood group papers disagree",
      detail:
        "One report reads B positive and another reads O positive. AI-suggested — verify which result is current before it is shared.",
      factIds: ["fact-bg-b", "fact-bg-o"],
      dismissedAt: null,
    },
  ];
}

export function rajeshConflicts(): Conflict[] {
  return [
    {
      id: "conflict-bg",
      profileId: RAJESH_PROFILE_ID,
      category: "blood_group",
      isCritical: true,
      prompt: "Which one is correct?",
      options: [
        {
          factId: "fact-bg-b",
          value: "B+",
          sourceLabel: "Lab report · SRL · Jan 2024",
          quote: "Blood group: B positive",
        },
        {
          factId: "fact-bg-o",
          value: "O+",
          sourceLabel: "Blood group card · 2009",
          quote: "Blood group O positive",
        },
      ],
      resolvedValue: null,
    },
  ];
}

export function rajeshContacts(): EmergencyContact[] {
  return [
    {
      id: "contact-ananya",
      profileId: RAJESH_PROFILE_ID,
      name: "Ananya Kumar",
      relation: "Daughter",
      phone: "+919847011223",
      sortOrder: 0,
    },
    {
      id: "contact-meera",
      profileId: RAJESH_PROFILE_ID,
      name: "Lakshmi Kumar",
      relation: "Wife",
      phone: "+919847044556",
      sortOrder: 1,
    },
  ];
}

export function rajeshCard(): EmergencyCard {
  const contacts = rajeshContacts();
  return {
    id: RAJESH_CARD_ID,
    profileId: RAJESH_PROFILE_ID,
    token: RAJESH_TOKEN,
    publishedAt: "2026-12-01T09:00:00.000Z",
    revokedAt: null,
    snapshot: {
      name: "Rajesh Kumar",
      age: 62,
      sex: "Male",
      city: "Kochi",
      bloodGroup: "B+",
      allergies: ["Sulfa drugs"],
      criticalMeds: [
        {
          generic: "Clopidogrel",
          brand: "Clopilet",
          dose: "75 mg",
          frequency: "once daily",
          note: "Aspirin 75 mg · once daily",
          criticalLabel: "Blood thinner",
        },
      ],
      medications: [
        { generic: "Clopidogrel", brand: "Clopilet", dose: "75 mg", frequency: "once daily" },
        { generic: "Aspirin", brand: "Ecosprin", dose: "75 mg", frequency: "once daily" },
        { generic: "Omeprazole", brand: "Omez", dose: "20 mg", frequency: "once daily" },
        { generic: "Metformin", brand: "Glycomet", dose: "500 mg", frequency: "twice daily" },
      ],
      conditions: ["Coronary artery disease", "Type 2 diabetes"],
      implants: ["Coronary stent, 2021"],
      labs: [
        { name: "HbA1c", value: "7.8 %", date: "2025-10-01" },
        { name: "Creatinine", value: "1.1", date: "2025-10-01" },
        { name: "Echo EF", value: "55 %", date: "2025-06-01" },
      ],
      contacts: contacts.map((contact) => ({
        name: contact.name,
        relation: contact.relation,
        phone: contact.phone,
      })),
      verifiedAt: "2026-12-01T09:00:00.000Z",
    },
    views: [
      {
        id: "view-1",
        cardId: RAJESH_CARD_ID,
        viewedAt: "2026-12-01T14:32:00.000Z",
        uaFamily: "Mobile · Chrome",
      },
      {
        id: "view-2",
        cardId: RAJESH_CARD_ID,
        viewedAt: "2026-11-28T09:10:00.000Z",
        uaFamily: "Mobile · Safari",
      },
      {
        id: "view-3",
        cardId: RAJESH_CARD_ID,
        viewedAt: "2026-11-22T18:45:00.000Z",
        uaFamily: "Desktop · Edge",
      },
    ],
  };
}
