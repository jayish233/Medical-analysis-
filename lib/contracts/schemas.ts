import { z } from "zod";
import { relations, sexes } from "@/lib/contracts/domain";

export const createProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter a name").max(120),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
    .nullable()
    .or(z.literal("")),
  sex: z.enum(sexes).nullable(),
  relation: z.enum(relations),
});

export const factActionSchema = z.object({
  profileId: z.string().min(1),
  factId: z.string().min(1),
});

export const editFactSchema = factActionSchema.extend({
  value: z.string().trim().min(1, "Enter a value").max(500),
});

export const resolveConflictSchema = z.object({
  profileId: z.string().min(1),
  conflictId: z.string().min(1),
  choice: z.discriminatedUnion("type", [
    z.object({ type: z.literal("option"), factId: z.string().min(1) }),
    z.object({
      type: z.literal("manual"),
      value: z.string().trim().min(1).max(120),
    }),
  ]),
});

export const contactInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  relation: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(30),
});

export const updateContactsSchema = z.object({
  profileId: z.string().min(1),
  contacts: z.array(contactInputSchema).max(6),
});

export const profileIdSchema = z.object({
  profileId: z.string().min(1),
});

export const signInEmailSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});
