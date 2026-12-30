"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  loginSchema,
  toFieldErrors,
  type FieldErrors,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import Logo from "@/app/(components)/Logo";
import { readApiError } from "@/lib/apiError";
import { useGetCurrentUserQuery, useLogInMutation } from "@/state/api";
import DemoCard from "./DemoCard";

/** Only pages of this site, so a crafted link can't send people elsewhere. */
const safePage = (next: string | null) => {
  if (!next) return "/dashboard";
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin && url.pathname !== "/login"
    ? url.pathname + url.search
    : "/dashboard";
};

const LoginForm = () => {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { data: user } = useGetCurrentUserQuery();
  const [logIn, { isLoading }] = useLogInMutation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Also runs after signing in, once the user is known.
  useEffect(() => {
    if (user) router.replace(safePage(next));
  }, [user, next, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    try {
      await logIn(parsed.data).unwrap();
    } catch (error) {
      setFormError(
        readApiError(error, "Couldn't reach the server. Try again.").message
      );
    }
  };

  return (
    <>
      <DemoCard isSignedIn={Boolean(user)} />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 md:p-6"
      >
        <h1 className="font-display text-2xl font-semibold">Sign in</h1>
        {formError && <FormError message={formError} />}
        <Field id="email" label="Email" error={fieldErrors.email?.[0]}>
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            {...controlProps("email", fieldErrors.email?.[0])}
          />
        </Field>
        <Field id="password" label="Password" error={fieldErrors.password?.[0]}>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            {...controlProps("password", fieldErrors.password?.[0])}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          disabled={isLoading || Boolean(user)}
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </Button>
        <p className="text-xs text-muted">
          No account, or forgot your password? Ask an admin.
        </p>
      </form>
    </>
  );
};

const LoginPage = () => (
  <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4 py-10">
    <div className="flex items-center justify-center gap-3">
      <Logo className="h-10 w-10" />
      <span className="font-display text-2xl font-semibold">Rootstock</span>
    </div>
    <Suspense>
      <LoginForm />
    </Suspense>
  </main>
);

export default LoginPage;
