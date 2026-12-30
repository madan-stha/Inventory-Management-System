"use client";

import type { ReactNode } from "react";
import { isDemoUser, roleLabels } from "@inventory/shared";
import Header from "@/app/(components)/Header";
import Card from "@/app/(components)/Card";
import SegmentedControl from "@/app/(components)/SegmentedControl";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import {
  setIsDarkMode,
  setIsSidebarCollapsed,
  setProductView,
  type ProductView,
} from "@/state";
import { useCurrentUser } from "@/lib/useCurrentUser";
import PasswordForm from "./PasswordForm";

const SettingRow = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="font-semibold">{title}</p>
      <p className="mt-0.5 text-muted">{description}</p>
    </div>
    <div className="sm:w-56">{children}</div>
  </div>
);

const Settings = () => {
  const dispatch = useAppDispatch();
  const user = useCurrentUser();
  const { isDarkMode, isSidebarCollapsed, productView } = useAppSelector(
    (state) => state.global
  );

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <Header name="Settings" />
      </div>

      {user && (
        <Card title="Account">
          <SettingRow title={user.name} description={user.email}>
            <p className="sm:text-right">{roleLabels[user.role]}</p>
          </SettingRow>
          {!isDemoUser(user) && <PasswordForm />}
        </Card>
      )}

      <Card
        title="Appearance"
        aside={<span className="text-muted">Saved in this browser</span>}
      >
        <SettingRow title="Theme" description="Applies to every page.">
          <SegmentedControl
            label="Theme"
            value={isDarkMode ? "dark" : "light"}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
            onChange={(value) => dispatch(setIsDarkMode(value === "dark"))}
          />
        </SettingRow>
        <SettingRow
          title="Sidebar"
          description="Collapsed shows icons only. Tablets and larger."
        >
          <SegmentedControl
            label="Sidebar"
            value={isSidebarCollapsed ? "collapsed" : "expanded"}
            options={[
              { value: "expanded", label: "Expanded" },
              { value: "collapsed", label: "Collapsed" },
            ]}
            onChange={(value) =>
              dispatch(setIsSidebarCollapsed(value === "collapsed"))
            }
          />
        </SettingRow>
        <SettingRow
          title="Products view"
          description="How the products page lists them."
        >
          <SegmentedControl<ProductView>
            label="Products view"
            value={productView}
            options={[
              { value: "grid", label: "Cards" },
              { value: "list", label: "List" },
            ]}
            onChange={(value) => dispatch(setProductView(value))}
          />
        </SettingRow>
      </Card>
    </div>
  );
};

export default Settings;
