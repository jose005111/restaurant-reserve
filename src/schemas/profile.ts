import { z } from "zod";

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Indica o teu nome")
    .max(120, "Máximo de 120 caracteres"),
  email: z
    .string()
    .trim()
    .min(1, "Indica o teu email")
    .email("Email inválido")
    .max(255, "Máximo de 255 caracteres")
    .transform((value) => value.toLowerCase()),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Indica a palavra-passe atual"),
    newPassword: z
      .string()
      .min(8, "A nova palavra-passe deve ter pelo menos 8 caracteres")
      .max(72, "Máximo de 72 caracteres"),
    confirmPassword: z.string().min(1, "Confirma a nova palavra-passe"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "As palavras-passe não coincidem",
    path: ["confirmPassword"],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: "A nova palavra-passe deve ser diferente da atual",
    path: ["newPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
