import { api } from "@/lib/api";
import type {
  ChangePasswordInput,
  StaffUser,
  UpdateProfileInput,
} from "@/types/api";

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<StaffUser> {
  const { data } = await api.patch<StaffUser>("/users/me", input);
  return data;
}

export async function changePassword(
  input: ChangePasswordInput,
): Promise<void> {
  await api.patch("/users/me/password", input);
}
