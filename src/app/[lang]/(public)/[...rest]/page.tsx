// Any URL that doesn't match a page shows the translated 404 above.
import { notFound } from "next/navigation";

/** Shows the 404 page. */
export default function CatchAll() {
  notFound();
}
