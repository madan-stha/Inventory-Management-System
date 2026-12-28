"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { roleLabels, type ManagedUser } from "@inventory/shared";
import Button from "@/app/(components)/Button";
import ErrorState from "@/app/(components)/ErrorState";
import Header from "@/app/(components)/Header";
import Skeleton from "@/app/(components)/Skeleton";
import { initials } from "@/lib/initials";
import { useCurrentUser, useHasRole } from "@/lib/useCurrentUser";
import { useGetUsersQuery } from "@/state/api";
import UserFormDialog from "./UserFormDialog";

const accessOf = (user: ManagedUser) => {
  if (!user.isActive) return { label: "Inactive", className: "text-danger" };
  if (!user.hasPassword)
    return { label: "No password yet", className: "text-muted" };
  return { label: "Can sign in", className: "text-brand" };
};

const Users = () => {
  const isAdmin = useHasRole("ADMIN");
  const currentUser = useCurrentUser();
  const {
    data: users,
    isError,
    refetch,
  } = useGetUsersQuery(undefined, { skip: !isAdmin });
  // "new", or the user being edited.
  const [editing, setEditing] = useState<ManagedUser | "new" | null>(null);

  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-5">
        <Header name="Users" />
        <p className="rounded-card border border-line bg-surface px-4 py-10 text-center text-muted">
          Only admins can see and manage users.
        </p>
      </div>
    );
  }

  const canSignIn = users?.filter((u) => u.isActive && u.hasPassword).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <Header name="Users" />
          <p className="mt-1 min-h-5 text-muted">
            {users &&
              `${users.length.toLocaleString()} ${
                users.length === 1 ? "person" : "people"
              }, ${canSignIn} can sign in`}
          </p>
        </div>
        <Button variant="primary" onClick={() => setEditing("new")}>
          <UserPlus className="h-4 w-4" aria-hidden />
          New user
        </Button>
      </div>

      {isError ? (
        <ErrorState title="Couldn't load users." onRetry={refetch} />
      ) : !users ? (
        <Skeleton className="h-80" />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-sunken text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Name
                </th>
                <th
                  scope="col"
                  className="hidden px-4 py-2.5 font-semibold sm:table-cell"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="hidden px-4 py-2.5 font-semibold md:table-cell"
                >
                  Access
                </th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const access = accessOf(user);
                return (
                  <tr key={user.userId} className="border-t border-line">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand"
                          aria-hidden
                        >
                          {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {user.name}
                            {user.userId === currentUser?.userId && (
                              <span className="font-normal text-muted">
                                {" "}
                                (you)
                              </span>
                            )}
                          </p>
                          <p className="break-all text-xs text-muted">
                            {user.email}
                          </p>
                          <p className="text-xs text-muted md:hidden">
                            <span className="sm:hidden">
                              {roleLabels[user.role]},{" "}
                            </span>
                            {access.label}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-2.5 sm:table-cell">
                      {roleLabels[user.role]}
                    </td>
                    <td
                      className={`hidden px-4 py-2.5 font-medium md:table-cell ${access.className}`}
                    >
                      {access.label}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        aria-label={`Edit ${user.name}`}
                        onClick={() => setEditing(user)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <UserFormDialog
          user={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};

export default Users;
