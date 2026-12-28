"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import ErrorState from "@/app/(components)/ErrorState";
import Logo from "@/app/(components)/Logo";
import Navbar from "@/app/(components)/Navbar";
import Sidebar from "@/app/(components)/Sidebar";
import TabBar from "@/app/(components)/TabBar";
import { useGetCurrentUserQuery } from "@/state/api";

/** The navigation around every page, for signed-in users only. */
const AppShell = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, isError, refetch } = useGetCurrentUserQuery();
  const isSignedOut = user === null;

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
          <p role="status" className="text-muted">
            Loading…
          </p>
        </>
      )}
    </main>
  );
};

export default AppShell;
