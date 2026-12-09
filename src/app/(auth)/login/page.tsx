"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { logInAction } from "@/lib/actions/auth";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending} data-testid="login-submit">
      {pending ? "Logging in…" : "Log in"}
    </Button>
  );
}

export default function LoginPage() {
  const [state, dispatch] = useActionState(logInAction, null);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <p className="text-sm text-muted-foreground">Log in to your cohort groups.</p>
        </CardHeader>
        <CardContent>
          <form action={dispatch} className="flex flex-col gap-4">
            {state?.error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {state.error}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required data-testid="login-email" placeholder="you@example.com" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required data-testid="login-password" placeholder="••••••••" />
            </div>
            <SubmitButton />
            <p className="text-center text-sm text-muted-foreground">
              No account?{" "}
              <Link href="/signup" className="font-medium text-primary hover:underline">
                Sign up
              </Link>
            </p>
          </form>
          <div className="mt-4 rounded-lg bg-muted/70 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Demo accounts (password: Password123!)</p>
            <p className="mt-1">Member: member@karmaq.test</p>
            <p>Helper: helper@karmaq.test</p>
            <p>Admin: admin@karmaq.test</p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
