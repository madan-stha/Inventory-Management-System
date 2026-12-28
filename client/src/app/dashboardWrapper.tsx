"use client";

import React, { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "@mui/material/styles";
import AppShell from "@/app/(components)/AppShell";
import { muiThemes } from "@/theme/muiTheme";
import StoreProvider, { useAppSelector } from "./redux";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const isLoginPage = usePathname() === "/login";
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);

  // On <html> so the page background and MUI's portalled menus follow it too.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  return (
    <ThemeProvider theme={isDarkMode ? muiThemes.dark : muiThemes.light}>
      {isLoginPage ? children : <AppShell>{children}</AppShell>}
    </ThemeProvider>
  );
};

const DashboardWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <StoreProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </StoreProvider>
  );
};

export default DashboardWrapper;
