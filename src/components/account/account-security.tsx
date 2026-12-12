"use client";

import type { RecoveryCode } from "@ominity/api-typescript/channel";
import { useSignIns, useUser } from "@ominity/next/react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { MfaSetupDialog } from "./mfa-setup-dialog";

const LABELS: Readonly<Record<string, string>> = { authenticator: "Authenticator app", email: "Email", sms: "SMS" };
const label = (method: string) => LABELS[method] ?? method;

function date(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleString() : "—";
}

/** The signed-in user's profile, MFA methods, recovery codes and sign-in history. */
export function AccountSecurity() {
  const profile = useUser();
  const activity = useSignIns({ pageSize: 10 });
  const [setupMethod, setSetupMethod] = useState<string | null>(null);
  /** The method being turned off, or "recovery" for new recovery codes, while the user confirms it. */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<ReadonlyArray<RecoveryCode> | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const user = profile.user;
  if (!user) return null;

  const attempt = async (action: () => Promise<unknown>, done?: string) => {
    setMessage(null);
    try {
      await action();
      if (done) setMessage(done);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That did not work.");
    }
  };

  /** Runs what the user just confirmed: new recovery codes, or turning a method off. */
  const confirm = (what: string) => {
    setConfirming(null);
    if (what === "recovery") void attempt(async () => setRecoveryCodes(await profile.regenerateRecoveryCodes()));
    else void attempt(() => profile.disableMfa(what), `${label(what)} turned off.`);
  };

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void attempt(() => profile.update({
      firstName: String(form.get("firstName") ?? ""),
      lastName: String(form.get("lastName") ?? ""),
    }), "Profile saved.");
  };


  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Your personal details.</CardDescription></CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={saveProfile}>
            <div className="space-y-1"><Label htmlFor="profile-first">First name</Label><Input id="profile-first" name="firstName" defaultValue={user.firstName ?? ""} /></div>
            <div className="space-y-1"><Label htmlFor="profile-last">Last name</Label><Input id="profile-last" name="lastName" defaultValue={user.lastName ?? ""} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="profile-email">Email</Label><Input id="profile-email" type="email" value={user.email} readOnly disabled /></div>
            <Button type="submit" disabled={profile.pending} className="sm:col-span-2 sm:w-fit">Save profile</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Two-factor authentication</CardTitle><CardDescription>{user.isMfaEnabled ? "On" : "Off"} for this account.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {/* Ominity lists the methods the account has and the ones it can add, each with `isEnabled`. */}
          {profile.mfaLoading && profile.mfaMethods.length === 0 && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!profile.mfaLoading && profile.mfaMethods.length === 0 && <p className="text-sm text-muted-foreground">No two-factor methods are available yet.</p>}
          {profile.mfaMethods.map(({ method, isEnabled: enabled }) => (
            <div key={method} className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <span className="font-medium">{label(method)}</span>
              {enabled
                ? <Button size="sm" variant="outline" disabled={profile.pending} onClick={() => { setMessage(null); setConfirming(method); }}>Turn off</Button>
                : <Button size="sm" disabled={profile.pending} onClick={() => setSetupMethod(method)}>Set up</Button>}
            </div>
          ))}

          <Button size="sm" variant="secondary" disabled={profile.pending} onClick={() => setConfirming("recovery")}>
            New recovery codes
          </Button>
          {confirming && (
            <div className="space-y-2 rounded-lg border p-3 text-sm">
              <p>
                {confirming === "recovery"
                  ? "New codes replace your current ones."
                  : `Turn off ${label(confirming)}? You can set it up again later.`}
              </p>
              <div className="flex gap-2">
                <Button size="sm" disabled={profile.pending} onClick={() => confirm(confirming)}>
                  {confirming === "recovery" ? "Create codes" : "Turn off"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirming(null)}>Cancel</Button>
              </div>
            </div>
          )}
          {recoveryCodes && recoveryCodes.length > 0 && (
            <div className="space-y-1 rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Save these now: they are shown only once and each works one time.</p>
              <p className="font-mono text-xs">{recoveryCodes.map((entry) => entry.code).join("  ")}</p>
            </div>
          )}
          {message && <p className="text-sm text-muted-foreground">{message}</p>}
          <MfaSetupDialog
            method={setupMethod}
            profile={profile}
            onClose={() => { setSetupMethod(null); setMessage(null); }}
          />
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Recent sign-ins</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {activity.loading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {activity.items.map((signIn, index) => (
            <div key={`${signIn.createdAt}-${index}`} className="flex flex-wrap justify-between gap-2 rounded-md border p-3 text-sm">
              <span>{signIn.device || "Unknown device"}{signIn.method ? ` · ${signIn.method}` : ""}</span>
              <span className="text-muted-foreground">{signIn.location ? `${signIn.location} · ` : ""}{date(signIn.createdAt)}</span>
            </div>
          ))}
          {activity.hasNext && <Button size="sm" variant="outline" onClick={activity.next}>Older</Button>}
        </CardContent>
      </Card>
    </div>
  );
}
