import { hasRole, type Role, type User } from "@inventory/shared";
import { useGetCurrentUserQuery } from "@/state/api";

/** The signed-in user. AppShell only shows pages once there is one. */
export const useCurrentUser = (): User | null =>
  useGetCurrentUserQuery().data ?? null;

/**
 * Whether to offer an action that needs this role. Only for showing the right
 * buttons: the API checks the role itself.
 */
export const useHasRole = (minimum: Role) => {
  const user = useCurrentUser();
  return user !== null && hasRole(user.role, minimum);
};
