"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

type AccessResult = { error?: string };

/**
 * Remove or restore a staff member's access. Removing is a deactivation,
 * not a delete: the account, its history and its audit trail stay, but
 * the person can no longer sign in. Two clicks on purpose, the first one
 * only asks "are you sure", so a stray click can't cut someone off.
 */
export function StaffAccessPanel({
  action,
  userId,
  subjectLabel,
  isActive,
  isOwnAccount,
}: {
  action: (formData: FormData) => Promise<AccessResult>;
  userId: string;
  subjectLabel: string;
  isActive: boolean;
  isOwnAccount: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(nextActive: boolean) {
    setError(null);
    setIsSubmitting(true);
    const formData = new FormData();
    formData.set("userId", userId);
    formData.set("active", nextActive ? "true" : "false");
    const result = await action(formData);
    setIsSubmitting(false);
    setConfirming(false);
    if (result?.error) setError(result.error);
  }

  return (
    <div className="mt-5 flex flex-col gap-2.5 border-t border-border pt-4">
      {isActive ? (
        isOwnAccount ? (
          <div className="text-[12.5px] text-text-soft">You can&apos;t remove your own access.</div>
        ) : confirming ? (
          <>
            <div className="text-[12.5px] font-semibold text-text-soft">
              {subjectLabel} will be signed out and unable to sign in again. Their history and audit trail are kept. You can
              restore access later.
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" loading={isSubmitting} onClick={() => submit(false)}>
                Yes, remove access
              </Button>
              <Button size="sm" variant="ghost" disabled={isSubmitting} onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <div>
            <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>
              Remove access
            </Button>
          </div>
        )
      ) : (
        <>
          <div className="text-[12.5px] text-text-soft">This account can&apos;t sign in right now.</div>
          <div>
            <Button size="sm" loading={isSubmitting} onClick={() => submit(true)}>
              Restore access
            </Button>
          </div>
        </>
      )}
      {error ? <p className="text-[12.5px] font-medium text-bad-ink">{error}</p> : null}
    </div>
  );
}
