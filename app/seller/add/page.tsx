import type { Metadata } from "next";
import { requireSeller } from "@/lib/auth/dal";
import { CATEGORIES } from "@/lib/catalog";
import SectionLabel from "../../section-label";
import { AddProductForm } from "../seller-forms";
import styles from "../seller.module.css";

// Adding an item embeds it with Gemini and uploads photos; allow time.
export const maxDuration = 60;

export const metadata: Metadata = { title: "Add an item · Your shop · Bidazk" };

export default async function AddItemPage() {
  await requireSeller();
  return (
    <div className={styles.page}>
      <div className={styles.headText}>
        <SectionLabel icon="planned" tone="blush">
          New item
        </SectionLabel>
        <h1 className={styles.title}>
          Add an item <em>to your shop</em>
        </h1>
        <p className={styles.lede}>
          Good photos and the details buyers ask about (size, colour, storage…) help your agent answer the right requests.
        </p>
      </div>
      <AddProductForm categories={[...CATEGORIES]} />
    </div>
  );
}
