import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Locale-aware wrappers around the Next.js navigation APIs.
const navigation = createNavigation(routing);
export const { Link, redirect, permanentRedirect, useRouter, getPathname } = navigation;

/** The address shoppers see: on the server, a live page (ADR 0058) knows itself by its inner one. */
export const usePathname = (): string => navigation.usePathname().replace(/^\/live(?=\/)/, "");
