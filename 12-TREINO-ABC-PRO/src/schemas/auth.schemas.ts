import { z } from "zod";

export const ProfileSetupSchema = z.object({
  name: z.string().trim().min(1, "Informe seu nome.").max(80),
  photoURL: z.union([z.literal(""), z.string().url("Informe uma URL válida.")]),
});

export type ProfileSetupInput = z.infer<typeof ProfileSetupSchema>;
