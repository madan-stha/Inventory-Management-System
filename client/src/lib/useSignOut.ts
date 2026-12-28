import { useLogOutMutation } from "@/state/api";

export const useSignOut = () => {
  const [logOut, { isLoading }] = useLogOutMutation();
  const signOut = async () => {
    const result = await logOut();
    // A full load, so nothing the user saw stays in memory.
    if ("error" in result) return;
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  };
  return { signOut, isSigningOut: isLoading };
};
