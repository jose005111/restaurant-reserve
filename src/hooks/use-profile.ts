import { useMutation, useQueryClient } from "@tanstack/react-query";
import { changePassword, updateProfile } from "@/services/profile";
import { useAuthStore } from "@/stores/auth-store";
import { usersQueryKey } from "@/hooks/use-users";
import type { ChangePasswordInput, UpdateProfileInput } from "@/types/api";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: (updated) => {
      const session = useAuthStore.getState();
      if (session.user?.id === updated.id && session.token) {
        session.setSession({
          accessToken: session.token,
          user: {
            id: updated.id,
            name: updated.name,
            email: updated.email,
            role: updated.role,
            restaurantId: updated.restaurantId,
          },
        });
      }
      queryClient.invalidateQueries({ queryKey: usersQueryKey });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword(input),
  });
}
