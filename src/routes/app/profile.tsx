import { createFileRoute } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyRound,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword, useUpdateProfile } from "@/hooks/use-profile";
import { getApiErrorMessage } from "@/lib/api";
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordFormValues,
  type ProfileFormValues,
} from "@/schemas/profile";
import { useAuthStore } from "@/stores/auth-store";
import { UserRole, type AuthUser } from "@/types/api";

export const Route = createFileRoute("/app/profile")({
  component: ProfilePage,
});

function roleLabel(role: UserRole): string {
  if (role === UserRole.SUPER_ADMIN) {
    return "Administrador da plataforma";
  }

  if (role === UserRole.ADMIN) {
    return "Administrador";
  }

  return "Balcão";
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function ProfilePage() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  return <ProfileContent user={user} />;
}

function ProfileContent({ user }: { user: AuthUser }) {
  const updateProfile = useUpdateProfile();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
    },
  });
  const nameError = form.formState.errors.name?.message;
  const emailError = form.formState.errors.email?.message;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync(values);
      form.reset(values);
      toast.success("Perfil atualizado com sucesso");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível atualizar o perfil"),
      );
    }
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary">
          Conta
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">O meu perfil</h1>
        <p className="text-sm text-muted-foreground">
          Atualiza os dados que aparecem no painel e para a tua equipa.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações pessoais</CardTitle>
              <CardDescription>
                O email é usado para iniciares sessão e receber comunicações da
                conta.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form noValidate onSubmit={onSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Nome</Label>
                  <Input
                    id="profile-name"
                    autoComplete="name"
                    maxLength={120}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={
                      nameError ? "profile-name-error" : undefined
                    }
                    {...form.register("name")}
                  />
                  {nameError ? (
                    <p
                      id="profile-name-error"
                      className="text-sm text-destructive"
                    >
                      {nameError}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    type="email"
                    autoComplete="email"
                    maxLength={255}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={
                      emailError ? "profile-email-error" : undefined
                    }
                    {...form.register("email")}
                  />
                  {emailError ? (
                    <p
                      id="profile-email-error"
                      className="text-sm text-destructive"
                    >
                      {emailError}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Usa um email a que tenhas acesso.
                    </p>
                  )}
                </div>

                <div className="flex justify-end border-t border-border pt-5">
                  <Button
                    type="submit"
                    disabled={
                      updateProfile.isPending || !form.formState.isDirty
                    }
                  >
                    {updateProfile.isPending ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save />
                    )}
                    Guardar alterações
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <ChangePasswordCard />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Resumo da conta</CardTitle>
            <CardDescription>
              Como o teu perfil aparece dentro da plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar className="size-14">
                <AvatarFallback className="text-base font-semibold">
                  {initials(user.name) || "RR"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <Badge variant="secondary" className="mt-1">
                  {roleLabel(user.role)}
                </Badge>
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-muted/50 p-3">
              <div className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Email
                  </p>
                  <p className="break-all text-sm">{user.email}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Função
                  </p>
                  <p className="text-sm">{roleLabel(user.role)}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Estado
                  </p>
                  <p className="text-sm">Sessão ativa</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ChangePasswordCard() {
  const changePassword = useChangePassword();
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const currentPasswordError = form.formState.errors.currentPassword?.message;
  const newPasswordError = form.formState.errors.newPassword?.message;
  const confirmPasswordError = form.formState.errors.confirmPassword?.message;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      form.reset();
      toast.success("Palavra-passe alterada com sucesso");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível alterar a palavra-passe"),
      );
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Segurança</CardTitle>
        <CardDescription>
          Confirma a palavra-passe atual antes de definires uma nova.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="current-password">Palavra-passe atual</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              aria-invalid={Boolean(currentPasswordError)}
              aria-describedby={
                currentPasswordError ? "current-password-error" : undefined
              }
              {...form.register("currentPassword")}
            />
            {currentPasswordError ? (
              <p
                id="current-password-error"
                className="text-sm text-destructive"
              >
                {currentPasswordError}
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nova palavra-passe</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                maxLength={72}
                aria-invalid={Boolean(newPasswordError)}
                aria-describedby={
                  newPasswordError ? "new-password-error" : undefined
                }
                {...form.register("newPassword")}
              />
              {newPasswordError ? (
                <p id="new-password-error" className="text-sm text-destructive">
                  {newPasswordError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Mínimo de 8 caracteres.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar nova palavra-passe</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                maxLength={72}
                aria-invalid={Boolean(confirmPasswordError)}
                aria-describedby={
                  confirmPasswordError ? "confirm-password-error" : undefined
                }
                {...form.register("confirmPassword")}
              />
              {confirmPasswordError ? (
                <p
                  id="confirm-password-error"
                  className="text-sm text-destructive"
                >
                  {confirmPasswordError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              disabled={changePassword.isPending || !form.formState.isDirty}
            >
              {changePassword.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <KeyRound />
              )}
              Alterar palavra-passe
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
