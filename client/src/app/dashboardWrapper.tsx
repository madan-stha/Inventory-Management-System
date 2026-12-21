"use client";

import React, { useLayoutEffect } from "react";
import { ThemeProvider } from "@mui/material/styles";
import Navbar from "@/app/(components)/Navbar";
import Sidebar from "@/app/(components)/Sidebar";
import TabBar from "@/app/(components)/TabBar";
import { muiThemes } from "@/theme/muiTheme";
import StoreProvider, { useAppSelector } from "./redux";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);

  // On <html> so the page background and MUI's portalled menus follow it too.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  return (
    <ThemeProvider theme={isDarkMode ? muiThemes.dark : muiThemes.light}>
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
