"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { Link, useRouter } from "@/i18n/navigation";
import { Stars } from "./stars";
import { ReviewForm } from "./review-form";
import { deleteReviewAction } from "./reviews.actions";
import { reviewViewerKey, useReviewViewer } from "./use-review-viewer";

/**
 * The reviewer's own corner above the list. Signed out: a sign-in prompt. Unverified email: a note. Signed in but the
 * product was never delivered to them: who may write. Without a review yet: the form. With a review: a summary with Edit and Delete (delete asks first, inline, with a way back). A calm
 * status line (a live region) says what just happened; after a delete or a post the server data is refreshed.
 */
export function OwnReviewPanel({ productId, loginHref }: { productId: string; loginHref: string }) {
  const t = useTranslations("Reviews");
  const router = useRouter();
  const queryClient = useQueryClient();
  const viewer = useReviewViewer(productId);
  const own = viewer?.own ?? null;
  /** The page's list and this panel are read again; the panel first, so a thank-you never stands above an old form. */
  const reread = async () => {
    await queryClient.invalidateQueries({ queryKey: reviewViewerKey(productId) });
    router.refresh();
  };
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errT = useTranslations("Reviews.errors");

  // After a post/save/delete the old controls may be gone; put focus on this panel's heading.
  useEffect(() => {
    if (status) headingRef.current?.focus();
  }, [status]);

  // Room for the usual case, so the reviews below do not jump.
  if (!viewer) return <div aria-hidden className="min-h-40" data-testid="review-loading" />;
  if (viewer.kind !== "buyer") {
    const [prompt, href] = {
      guest: [t("signInPrompt"), loginHref],
      unverified: [t("verifyPrompt"), routes.account],
      visitor: [t("buyersOnly"), null],
    }[viewer.kind] as [string, string | null];
    return (
      <section
        aria-labelledby="own-review-title"
        className="bg-background rounded-panel flex flex-col items-start gap-3 p-6 in-data-[empty]:items-center in-data-[empty]:bg-transparent in-data-[empty]:p-0"
      >
        <h3 id="own-review-title" className="text-heading font-semibold in-data-[empty]:sr-only">
          {t("writeTitle")}
        </h3>
        <p className="text-muted-foreground" data-testid={`review-${viewer.kind}`}>
          {prompt}
        </p>
        {href ? (
          <Link
            href={href}
            className={buttonStyles({ variant: "secondary" })}
            data-testid={viewer.kind === "guest" ? "review-sign-in" : undefined}
          >
            {t(viewer.kind === "guest" ? "signIn" : "verifyLink")}
          </Link>
        ) : null}
      </section>
    );
  }

  async function remove() {
    if (!own) return;
    setBusy(true);
    setError(undefined);
    const res = await deleteReviewAction({ reviewId: own.id });
    setBusy(false);
    if (res.data || res.serverError?.issue === "review_not_found") {
      setConfirming(false);
      setStatus(t("deleted"));
      await reread();
      return;
    }
    const e = res.serverError;
    const key =
      e?.code === "RATE_LIMITED"
        ? "rateLimited"
        : e?.code === "UNAVAILABLE"
          ? "unavailable"
          : "generic";
    setError(errT(key));
  }

  if (!own || editing) {
    return (
      <section
        aria-labelledby="own-review-title"
        className="flex flex-col gap-3 in-data-[empty]:mt-3 in-data-[empty]:w-full in-data-[empty]:max-w-xl in-data-[empty]:text-start"
        data-testid="own-review"
      >
        <ReviewForm
          productId={productId}
          mode={own ? "edit" : "create"}
          {...(own ? { initial: { rating: own.rating, title: own.title, body: own.body } } : {})}
          onSaved={(kind) => {
            setEditing(false);
            setStatus(kind === "posted" ? t("posted") : t("saved"));
            void reread();
          }}
          {...(own ? { onCancel: () => setEditing(false) } : {})}
        />
        <span id="own-review-title" className="sr-only">
          {t("writeTitle")}
        </span>
        {status ? (
          <p role="status" className="text-success" data-testid="review-status">
            {status}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="own-review-title"
      className="bg-background rounded-panel flex flex-col gap-3 p-6 in-data-[empty]:mt-3 in-data-[empty]:w-full in-data-[empty]:max-w-xl in-data-[empty]:text-start"
      data-testid="own-review"
    >
      <h3
        id="own-review-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-heading font-semibold outline-none"
      >
        {t("yourReviewTitle")}
      </h3>
      {status ? (
        <p role="status" className="text-success" data-testid="review-status">
          {status}
        </p>
      ) : null}
      {own.hidden ? (
        <p
          className="text-small border-warning text-warning rounded-control border px-3 py-2"
          data-testid="review-hidden-note"
        >
          {t("hiddenNote")}
        </p>
      ) : (
        <p className="text-small text-muted-foreground">{t("yourPublished")}</p>
      )}
      <div className="flex items-center gap-2">
        <Stars value={own.rating} />
        <span className="sr-only">{t("ratedLabel", { rating: own.rating })}</span>
      </div>
      {own.title ? (
        <p className="font-semibold" dir="auto">
          {own.title}
        </p>
      ) : null}
      <p className="max-w-prose whitespace-pre-line" dir="auto">
        {own.body}
      </p>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
      {confirming ? (
        <div
          role="group"
          aria-labelledby="confirm-delete-title"
          className="border-danger rounded-control flex flex-col gap-3 border p-4"
        >
          <p id="confirm-delete-title" className="font-semibold">
            {t("confirmDeleteTitle")}
          </p>
          <p className="text-small text-muted-foreground">{t("confirmDeleteBody")}</p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={remove}
              disabled={busy}
              data-testid="review-confirm-delete"
              className="border-danger text-danger border"
            >
              {t("confirmDelete")}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} autoFocus>
              {t("keep")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setStatus(undefined);
              setEditing(true);
            }}
            data-testid="review-edit"
          >
            {t("edit")}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(true)} data-testid="review-delete">
            {t("delete")}
          </Button>
        </div>
      )}
    </section>
  );
}
