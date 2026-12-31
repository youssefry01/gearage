"use client";

import { useEffect, useRef } from "react";

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<Turnstile> | null = null;
function load(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error()));
    script.onerror = () => reject(new Error("The bot check did not load"));
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** Cloudflare puts its answer into the form in a hidden field of this name. */
export const HUMAN_CHECK_FIELD = "cf-turnstile-response";
export const resetHumanCheck = (): void => window.turnstile?.reset();

/**
 * Cloudflare's bot check (ADR 0063), inside a form. Most people see nothing; it asks for a click only when it is unsure.
 */
export function HumanCheck({ siteKey, locale }: { siteKey: string; locale: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    load()
      .then((turnstile) => {
        if (gone || !box.current) return;
        id = turnstile.render(box.current, {
          sitekey: siteKey,
          language: locale,
          appearance: "interaction-only",
        });
      })
      // Without an answer the server refuses with a message that says what to do.
      .catch(() => undefined);
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, locale]);
  return <div ref={box} data-testid="human-check" />;
}
