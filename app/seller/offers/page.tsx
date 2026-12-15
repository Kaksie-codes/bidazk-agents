import { permanentRedirect } from "next/navigation";

// Offers now live on the Sales agent page, next to the rules that made them.
// Kept so old links and bookmarks still land somewhere useful.
export default function OffersPage() {
  permanentRedirect("/seller/agent");
}
