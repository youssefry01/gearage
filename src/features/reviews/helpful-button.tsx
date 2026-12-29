"use client";

import { ThumbsUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { routes } from "@/config/routes";
import { voteState } from "@/domain/review";
import { Link, useRouter } from "@/i18n/navigation";
import { setHelpfulAction } from "./reviews.actions";
import { useReviewViewer } from "./use-review-viewer";

/**
 * "Helpful" on one review. Signed-out visitors see a link to sign in instead of a button that does nothing; the
 * author sees only the count. The button is a toggle (`aria-pressed`) and the count is a live region, so a screen reader
 * hears the new figure. A refused vote (rate limit, review gone) rolls the button back and says why, calmly.
 */
export function HelpfulButton({
  productId,
  reviewId,
  initialCount,
  loginHref,
}: {
  productId: string;
  reviewId: string;
  initialCount: number;
  /** Where "sign in" leads (with `next` back to this product). Built on the server so it matches on first paint. */
  loginHref: string;
}) {
  const t = useTranslations("Reviews");
  const err = useTranslations("Reviews.errors");
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  /** What this visitor pressed here; until then, what the server knows. */
  const [pressed, setPressed] = useState<boolean | null>(null);
  const viewer = useReviewViewer(productId);
  const voted = pressed ?? viewer?.helpful.includes(reviewId) ?? false;
  const state = viewer ? voteState(viewer, reviewId) : null;
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function toggle() {
    const next = !voted;
    setMessage(undefined);
    setPressed(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    start(async () => {
      const res = await setHelpfulAction({ reviewId, on: next });
      if (res.data) {
        setCount(res.data.helpfulCount);
        setPressed(res.data.votedHelpful);
        return;
      }
      setPressed(!next);
      setCount((c) => Math.max(0, c + (next ? -1 : 1)));
      const e = res.serverError;
      if (e?.code === "UNAUTHENTICATED") {
        router.replace(`${routes.login}?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      const key =
        e?.issue ??
        (e?.code === "RATE_LIMITED"
          ? "rateLimited"
          : e?.code === "UNAVAILABLE"
            ? "unavailable"
            : "generic");
      setMessage(err.has(key as never) ? err(key as never) : err("generic"));
      if (e?.issue === "review_not_found") router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {state === "member" ? (
          <button
            type="button"
            onClick={toggle}
            disabled={pending}
            aria-pressed={voted}
            aria-label={voted ? t("helpfulOnAria") : t("helpfulAria")}
            data-testid="helpful-button"
            className="rounded-control border-input hover:bg-accent hover:text-accent-foreground aria-pressed:border-primary aria-pressed:bg-secondary inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-2 border px-4 font-medium disabled:cursor-wait"
          >
            <ThumbsUp aria-hidden="true" className={`size-4 ${voted ? "fill-current" : ""}`} />
            {t("helpful")}
          </button>
        ) : null}
        {state === "guest" ? (
          <Link
            href={loginHref}
            className="text-link hover:text-link-hover text-small inline-flex min-h-11 min-w-11 items-center underline"
          >
            {t("helpfulSignIn")}
          </Link>
        ) : null}
        <p
          className="text-small text-muted-foreground"
          aria-live="polite"
          data-testid="helpful-count"
        >
          {t("helpfulCount", { count })}
        </p>
      </div>
      {message ? (
        <p role="alert" className="text-small text-danger">
          {message}
        </p>
      ) : null}
    </div>
  );
}
