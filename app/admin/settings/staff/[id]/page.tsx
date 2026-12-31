import { redirect, notFound } from "next/navigation";
import Link from "next/link";

import { ActionForm, ActionSubmitButton } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { StaffAccessPanel } from "@/components/admin/staff-access-panel";
import { PasswordResetPanel } from "@/components/admin/password-reset-panel";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getAllRoles, getStaffById } from "@/lib/data/staff";
import { PERMISSIONS } from "@/lib/rbac/permissions";
import {
  assignStaffRole,
  removeStaffRole,
  resetStaffOrAgentPassword,
  setStaffActive,
} from "@/lib/actions/staff";
import { StaffEditForm } from "./staff-edit-form";

// Module 51: staff-only now, see lib/data/agents.ts's own comment for
// why. An id here that belongs to an agent instead simply 404s, correct
// behavior, that account's own page now lives at /admin/agents/[id].
export default async function StaffDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.permissions.has(PERMISSIONS.STAFF_MANAGE)) redirect("/admin/settings/staff");

  const { id } = await params;
  const account = await getStaffById(id);
  if (!account) notFound();

  const canManageRoles = user.permissions.has(PERMISSIONS.RBAC_MANAGE);
  const heldRoleIds = new Set(account.memberships.map((membership) => membership.roleId));
  const addableRoles = canManageRoles ? (await getAllRoles()).filter((role) => !heldRoleIds.has(role.id)) : [];
  const isOwnAccount = account.id === user.id;

  return (
    <>
      <header className="border-b border-border px-8 py-5">
        <div className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight">
          {account.fullName}
          {account.isActive ? null : <Badge variant="bad">Access removed</Badge>}
        </div>
        <div className="mt-0.5 text-[13px] text-text-soft">
          {account.roles.length > 0 ? account.roles.join(", ") : "No role assigned yet"}. See{" "}
          <Link href="/admin/settings/staff" className="font-bold text-accent-dark hover:underline">
            all staff
          </Link>
          .
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 px-8 py-6 lg:grid-cols-2 lg:items-start">
        <Card className="p-6">
          <StaffEditForm
            userId={account.id}
            fullName={account.fullName}
            email={account.email}
            phone={account.phone ?? ""}
            jobTitle={account.jobTitle}
          />
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="p-6">
            <div className="mb-4 text-[13.5px] font-extrabold">Roles</div>
            {account.memberships.length === 0 ? (
              <div className="mb-4 text-[13px] text-text-soft">No role assigned yet.</div>
            ) : (
              <div className="mb-4 flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
                {account.memberships.map((membership) => (
                  <div key={membership.assignmentId} className="flex items-center justify-between gap-3 bg-surface px-4 py-3">
                    <div className="flex items-center gap-2 text-[13px] font-bold">
                      {membership.roleName}
                      {membership.isSystem ? <Badge variant="accent">System</Badge> : null}
                    </div>
                    {canManageRoles ? (
                      <ActionForm action={removeStaffRole}>
                        <input type="hidden" name="assignmentId" value={membership.assignmentId} />
                        <ActionSubmitButton size="sm" variant="ghost">
                          Remove
                        </ActionSubmitButton>
                      </ActionForm>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {canManageRoles ? (
              addableRoles.length > 0 ? (
                <ActionForm action={assignStaffRole} className="flex flex-col gap-2.5 border-t border-border pt-4">
                  <input type="hidden" name="userId" value={account.id} />
                  <label htmlFor="roleId" className="text-[12.5px] font-semibold text-text-soft">
                    Add a role
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="roleId"
                      name="roleId"
                      required
                      defaultValue=""
                      className="flex h-10 w-full rounded-xl border border-border bg-background px-3 py-2 text-[13px] text-text outline-none focus:border-accent focus:ring-4 focus:ring-accent-soft"
                    >
                      <option value="" disabled>
                        Choose a role
                      </option>
                      {addableRoles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                    <ActionSubmitButton size="sm">Add</ActionSubmitButton>
                  </div>
                </ActionForm>
              ) : (
                <div className="border-t border-border pt-4 text-[12.5px] text-text-soft">
                  This person already holds every role.
                </div>
              )
            ) : (
              <div className="border-t border-border pt-4 text-[12.5px] text-text-soft">
                Changing roles needs the &quot;Manage roles&quot; permission.
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-4 text-[13.5px] font-extrabold">Account access</div>
            <PasswordResetPanel
              action={resetStaffOrAgentPassword}
              idFieldName="userId"
              idValue={account.id}
              subjectLabel={account.fullName}
            />
            <StaffAccessPanel
              action={setStaffActive}
              userId={account.id}
              subjectLabel={account.fullName}
              isActive={account.isActive}
              isOwnAccount={isOwnAccount}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
