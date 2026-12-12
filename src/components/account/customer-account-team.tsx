"use client";

import { CUSTOMER_PERMISSIONS, CustomerPermissionBoundary, useCustomerTeam } from "@ominity/next/react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface CustomerAccountTeamProps {
  /** The invitation page's path with a `{token}` placeholder; Ominity's email links there. */
  readonly invitationPath: string;
}

type Entry = Readonly<Record<string, unknown>>;

function text(entry: Entry, field: string): string {
  const value = entry[field];
  return typeof value === "string" ? value : "";
}

/** The role of a member or invitation: `role: { id, name }` or `roleId`. */
function roleOf(entry: Entry): { readonly id: number | null; readonly name: string } {
  const role = entry.role && typeof entry.role === "object" ? entry.role as Entry : {};
  const id = typeof role.id === "number" ? role.id : typeof entry.roleId === "number" ? entry.roleId : null;
  return { id, name: text(role, "name") || (id === null ? "No role" : `Role ${id}`) };
}

function memberName(member: Entry): string {
  return [text(member, "firstName"), text(member, "lastName")].filter(Boolean).join(" ") || text(member, "email") || `User ${String(member.userId)}`;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** The active customer's team: members and their roles, invitations, and inviting someone. */
export function CustomerAccountTeam({ invitationPath }: CustomerAccountTeamProps) {
  const team = useCustomerTeam({ pageSize: 100 });
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  if (!team.canView) return null;

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const selectedRoleId = Number(roleId);
    if (!email.includes("@") || !Number.isSafeInteger(selectedRoleId) || selectedRoleId <= 0) {
      setMessage("Enter an email address and select a role.");
      return;
    }
    setMessage(null);
    try {
      await team.invite({
        email: email.trim().toLowerCase(),
        roleId: selectedRoleId,
        // Where the invitation email links to; Ominity fills in `{token}`.
        acceptUrl: `${window.location.origin}${invitationPath}`,
      });
      setEmail("");
      setMessage("Invitation sent.");
    } catch (error) {
      setMessage(errorMessage(error, "Could not send the invitation."));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team</CardTitle>
        <CardDescription>Invite people and assign one of the roles available for this channel.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {team.members.loading && team.members.items.length === 0 && <p className="text-sm text-muted-foreground">Loading team…</p>}
        {team.members.error && <p className="text-sm text-destructive">{team.members.error.message}</p>}

        <div className="space-y-3">
          {team.members.items.map((member) => {
            const role = roleOf(member);
            const isOwner = member.isOwner === true;
            const canManage = team.canManage && !isOwner;
            const label = text(member, "email") || memberName(member);
            return (
              <div key={member.userId} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {memberName(member)}
                    {isOwner && (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">Owner</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{text(member, "email")}</p>
                </div>
                <Select
                  value={role.id === null ? "" : String(role.id)}
                  disabled={!canManage || team.pending}
                  onValueChange={(next) => {
                    setMessage(null);
                    void team.updateMemberRole({ userId: member.userId, roleId: Number(next) })
                      .catch((error: unknown) => setMessage(errorMessage(error, "Could not change the role.")));
                  }}
                >
                  <SelectTrigger aria-label={`Role for ${label}`} className="w-40"><SelectValue placeholder={role.name} /></SelectTrigger>
                  <SelectContent>
                    {role.id !== null && !team.roles.some((entry) => entry.id === role.id) && (
                      <SelectItem value={String(role.id)}>{role.name}</SelectItem>
                    )}
                    {team.roles.map((entry) => <SelectItem key={entry.id} value={String(entry.id)}>{entry.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {canManage && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={team.pending}
                    onClick={() => {
                      if (!window.confirm(`Remove ${label} from this account?`)) return;
                      setMessage(null);
                      void team.removeMember(member.userId)
                        .catch((error: unknown) => setMessage(errorMessage(error, "Could not remove the member.")));
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
            );
          })}
          {team.members.ready && team.members.items.length === 0 && <p className="text-sm text-muted-foreground">No team members found.</p>}
        </div>

        <CustomerPermissionBoundary permission={CUSTOMER_PERMISSIONS.usersManage}>
          <form className="space-y-3 rounded-lg border bg-muted/30 p-4" onSubmit={(event) => { void invite(event); }}>
            <div>
              <p className="text-sm font-semibold">Invite a user</p>
              <p className="text-xs text-muted-foreground">They get an email and accept with the same email address.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_13rem_auto] sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="team-invite-email">Email address</Label>
                <Input
                  id="team-invite-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="colleague@example.com"
                  disabled={team.pending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team-invite-role">Role</Label>
                <Select value={roleId} onValueChange={setRoleId} disabled={team.pending || team.roles.length === 0}>
                  <SelectTrigger id="team-invite-role"><SelectValue placeholder="Select a role" /></SelectTrigger>
                  <SelectContent>
                    {team.roles.map((role) => <SelectItem key={role.id} value={String(role.id)}>{role.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={team.pending || team.roles.length === 0}>{team.pending ? "Sending…" : "Invite"}</Button>
            </div>
          </form>

          {team.invitations.error && <p className="text-sm text-destructive">{team.invitations.error.message}</p>}
          {team.invitations.items.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Pending invitations</p>
              {team.invitations.items.map((invitation) => {
                const expiresAt = text(invitation, "expiresAt");
                const status = text(invitation, "status");
                return (
                  <div key={invitation.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{text(invitation, "email")}</p>
                      <p className="text-xs text-muted-foreground">
                        {[roleOf(invitation).name, status, expiresAt ? `expires ${new Date(expiresAt).toLocaleDateString()}` : ""].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {(status === "" || status === "pending") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={team.pending}
                        onClick={() => {
                          if (!window.confirm(`Revoke the invitation for ${text(invitation, "email")}?`)) return;
                          setMessage(null);
                          void team.revokeInvitation(invitation.id)
                            .catch((error: unknown) => setMessage(errorMessage(error, "Could not revoke the invitation.")));
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CustomerPermissionBoundary>

        {message && <p className="text-sm text-muted-foreground" role="status">{message}</p>}
      </CardContent>
    </Card>
  );
}
