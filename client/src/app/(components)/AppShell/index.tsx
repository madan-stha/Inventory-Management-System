"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isDemoUser } from "@inventory/shared";
import ErrorState from "@/app/(components)/ErrorState";
import Logo from "@/app/(components)/Logo";
import Navbar from "@/app/(components)/Navbar";
import Sidebar from "@/app/(components)/Sidebar";
import TabBar from "@/app/(components)/TabBar";
import { useLiveUpdates } from "@/lib/useLiveUpdates";
import { useIsSlow, wakingMessage } from "@/lib/useIsSlow";
import { useGetCurrentUserQuery } from "@/state/api";

/** The navigation around every page, for signed-in users only. */
const AppShell = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, isError, isLoading, refetch } = useGetCurrentUserQuery();
  const isWaking = useIsSlow(isLoading);
  const isSignedOut = user === null;
  useLiveUpdates(Boolean(user));

  useEffect(() => {
    if (!isSignedOut) return;
    const page = pathname + window.location.search;
    router.replace(
      pathname === "/" ? "/login" : `/login?next=${encodeURIComponent(page)}`
    );
  }, [isSignedOut, pathname, router]);

  if (user) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar />
          {isDemoUser(user) && (
            <p className="bg-brand-soft px-4 py-2 text-[13px] text-brand md:px-7">
              <strong>You&apos;re in the demo.</strong> Try anything: visitors
              share this sample data, and it&apos;s reset every day.
            </p>
          )}
          <main className="flex-1 px-4 pb-24 pt-6 md:px-7 md:pb-8">
            {children}
          </main>
        </div>
        <TabBar />
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-4 px-4">
      {isError ? (
        <ErrorState title="Couldn't reach the server." onRetry={refetch} />
      ) : (
        <>
          <Logo className="h-10 w-10 motion-safe:animate-pulse" />
          <p role="status" className="text-center text-muted">
            {isWaking ? wakingMessage : "Loading…"}
          </p>
        </>
      )}
    </main>
  );
};

export default AppShell;
