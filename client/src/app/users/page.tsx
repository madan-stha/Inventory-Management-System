"use client";

import { useGetUsersQuery } from "@/state/api";
import Header from "@/app/(components)/Header";
import ErrorState from "@/app/(components)/ErrorState";
import Skeleton from "@/app/(components)/Skeleton";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const Users = () => {
  const { data: users, isError, refetch } = useGetUsersQuery();

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Header name="Users" />
        <p className="mt-1 min-h-5 text-muted">
          {users &&
            `${users.length.toLocaleString()} ${
              users.length === 1 ? "person" : "people"
            } with access`}
        </p>
      </div>

      {isError ? (
        <ErrorState title="Couldn't load users." onRetry={refetch} />
      ) : !users ? (
        <Skeleton className="h-80" />
      ) : users.length === 0 ? (
        <p className="rounded-card border border-line bg-surface px-4 py-10 text-center text-muted">
          No users yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-sunken text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Name
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Email
                </th>
                <th
                  scope="col"
                  className="hidden px-4 py-2.5 font-semibold md:table-cell"
                >
                  User ID
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.userId} className="border-t border-line">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-3">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand"
                        aria-hidden
                      >
                        {initials(user.name)}
                      </span>
                      <span className="font-semibold">{user.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <a
                      href={`mailto:${user.email}`}
                      className="text-muted hover:text-brand hover:underline"
                    >
                      {user.email}
                    </a>
                  </td>
                  <td className="hidden px-4 py-2.5 font-mono text-xs text-faint md:table-cell">
                    {user.userId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Users;
