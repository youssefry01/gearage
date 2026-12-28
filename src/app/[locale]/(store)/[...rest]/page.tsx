import { notFound } from "next/navigation";

/** Any path without a page of its own: a real 404 (status 404) inside the store's layout, in the visitor's language. */
export default function CatchAllPage() {
  notFound();
}
