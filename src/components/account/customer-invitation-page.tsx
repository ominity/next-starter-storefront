"use client";

import type { InvitationInfo } from "@ominity/api-typescript/channel";
import { useAuth, useOminityCustomerAccounts } from "@ominity/next/react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface CustomerInvitationPageProps {
  readonly token: string;
  readonly paths: {
    readonly account: string;
    readonly login: string;
    readonly register: string;
  };
}

function text(entry: Readonly<Record<string, unknown>>, field: string): string {
  const value = entry[field];
  return typeof value === "string" ? value : "";
}

/**
 * An invitation to join a customer account (`GET auth/invitations/{token}`, public). Signed in with the invited
 * address, the user accepts it here; otherwise they sign in or register first and come back to this page.
 */
export function CustomerInvitationPage({ token, paths }: CustomerInvitationPageProps) {
  const router = useRouter();
  const pathname = usePathname() ?? paths.account;
  const auth = useAuth();
  const accounts = useOminityCustomerAccounts();
  const { inspectInvitation } = accounts;
  const [invitation, setInvitation] = useState<InvitationInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    inspectInvitation(token)
      .then((loaded) => { if (current) setInvitation(loaded); })
      .catch((error: unknown) => { if (current) setLoadError(error instanceof Error ? error.message : "This invitation could not be loaded."); });
    return () => { current = false; };
  }, [inspectInvitation, token]);

  const accept = async () => {
    setMessage(null);
    try {
      await accounts.acceptInvitation(token);
      router.replace(paths.account as Route);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not accept the invitation.");
    }
  };

  if (loadError) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle>Invitation unavailable</CardTitle>
          <CardDescription>{loadError}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href={paths.account as Route} className="text-sm font-medium text-primary hover:underline">Go to account</Link>
        </CardContent>
      </Card>
    );
  }

  if (!invitation || !auth.ready) {
    return <Card className="mx-auto max-w-lg"><CardContent className="pt-6 text-sm text-muted-foreground">Loading invitation…</CardContent></Card>;
  }

  const invitedEmail = text(invitation, "email").trim().toLowerCase();
  const signedInEmail = auth.user?.email.trim().toLowerCase();
  const emailMatches = !invitedEmail || signedInEmail === invitedEmail;
  const back = `?returnTo=${encodeURIComponent(pathname)}`;
  const accepting = accounts.isMutationPending("acceptInvitation");

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle className="text-2xl">Join {invitation._embedded.customer.name ?? "a customer account"}</CardTitle>
        <CardDescription>
          {invitation._embedded.invitedBy?.name ? `${invitation._embedded.invitedBy.name} invited you` : "You were invited"}
          {invitation.makesOwner ? " as the owner" : invitation._embedded.role?.name ? ` as ${invitation._embedded.role.name}` : ""}
          {invitedEmail ? ` using ${invitedEmail}` : ""}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {auth.user && emailMatches && (
          <Button type="button" disabled={accepting} onClick={() => { void accept(); }}>
            {accepting ? "Accepting…" : "Accept invitation"}
          </Button>
        )}
        {auth.user && !emailMatches && (
          <div className="space-y-3">
            <p className="text-sm text-destructive">
              You are signed in as {auth.user.email}. Sign in as {invitedEmail} to accept this invitation.
            </p>
            <Button type="button" variant="outline" onClick={() => { void auth.signOut(); }}>Sign out</Button>
          </div>
        )}
        {!auth.user && (
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">Sign in, or create an account with the invited email address, then accept here.</p>
            <div className="flex gap-2">
              <Link href={`${paths.login}${back}` as Route} className="font-medium text-primary hover:underline">Sign in</Link>
              <span className="text-muted-foreground">or</span>
              <Link href={`${paths.register}${back}` as Route} className="font-medium text-primary hover:underline">Create account</Link>
            </div>
          </div>
        )}
        {message && <p className="text-sm text-destructive" role="alert">{message}</p>}
      </CardContent>
    </Card>
  );
}
