import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
  date,
} from "drizzle-orm/pg-core";
import type {
  BBox,
  CardSnapshot,
  DocKind,
  DocType,
  DocumentStatus,
  FactCategory,
  ProfileStatus,
  Relation,
  ReviewReason,
  ReviewState,
  Sex,
} from "@/lib/contracts/domain";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ── Auth.js tables (shape required by @auth/drizzle-adapter) ──────────────

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<"oauth" | "oidc" | "email" | "webauthn">().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => [primaryKey({ columns: [table.provider, table.providerAccountId] })],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.identifier, table.token] })],
);

// ── App tables ────────────────────────────────────────────────────────────

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    dob: date("dob"),
    sex: text("sex").$type<Sex>(),
    relation: text("relation").$type<Relation>().notNull(),
    status: text("status").$type<ProfileStatus>().notNull().default("draft"),
    /** Claim marker so only one poll starts consolidation. */
    consolidationStartedAt: timestamp("consolidation_started_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("profiles_user_idx").on(table.userId)],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    /** Never sent to the client. Null only for seeded demo documents. */
    blobPathname: text("blob_pathname"),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    kind: text("kind").$type<DocKind>().notNull(),
    docType: text("doc_type").$type<DocType>(),
    docDate: date("doc_date"),
    facility: text("facility"),
    doctor: text("doctor"),
    status: text("status").$type<DocumentStatus>().notNull().default("uploaded"),
    error: text("error"),
    rawExtraction: jsonb("raw_extraction"),
    extractionStartedAt: timestamp("extraction_started_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("documents_profile_idx").on(table.profileId)],
);

export const facts = pgTable(
  "facts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    category: text("category").$type<FactCategory>().notNull(),
    value: text("value").notNull(),
    normalized: jsonb("normalized").$type<Record<string, string>>(),
    sourceQuote: text("source_quote").notNull(),
    bbox: jsonb("bbox").$type<BBox>(),
    confidence: real("confidence").notNull(),
    source: text("source").$type<"document" | "voice">().notNull().default("document"),
    createdAt: createdAt(),
  },
  (table) => [index("facts_profile_idx").on(table.profileId)],
);

export const profileFacts = pgTable(
  "profile_facts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    category: text("category").$type<FactCategory>().notNull(),
    value: text("value").notNull(),
    normalized: jsonb("normalized").$type<Record<string, string>>(),
    isCritical: boolean("is_critical").notNull().default(false),
    reviewState: text("review_state").$type<ReviewState>().notNull(),
    reviewReason: text("review_reason").$type<ReviewReason>(),
    sourceFactIds: uuid("source_fact_ids").array().notNull(),
    supersededBy: uuid("superseded_by"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("profile_facts_profile_idx").on(table.profileId)],
);

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: text("type").$type<"interaction" | "duplicate" | "allergy_conflict" | "conflict">().notNull(),
    severity: text("severity").$type<"high" | "medium" | "low">().notNull(),
    origin: text("origin").$type<"rule" | "ai">().notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull(),
    factIds: uuid("fact_ids").array().notNull(),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("alerts_profile_idx").on(table.profileId)],
);

export const emergencyContacts = pgTable("emergency_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  relation: text("relation").notNull(),
  phone: text("phone").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** One card per profile. Republishing keeps the token; revoking rotates it. */
export const cards = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id")
    .notNull()
    .unique()
    .references(() => profiles.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  snapshot: jsonb("snapshot").$type<CardSnapshot>().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cardViews = pgTable(
  "card_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
    uaFamily: text("ua_family").notNull(),
  },
  (table) => [index("card_views_card_idx").on(table.cardId)],
);
