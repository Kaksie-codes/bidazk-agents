"use client";

import { useActionState, useEffect, useRef } from "react";
import { addProduct, saveAgentSettings, updateProduct, type FormState } from "./actions";
import styles from "./seller.module.css";

function Status({ state }: { state: FormState }) {
  if (!state) return null;
  return <span className={state.ok ? styles.ok : styles.error}>{state.message}</span>;
}

export function AgentSettingsForm({ agentEnabled, maxDiscountPct }: { agentEnabled: boolean; maxDiscountPct: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAgentSettings, null);
  return (
    <form action={action} className={styles.settings}>
      <label className={styles.toggle}>
        <input type="checkbox" name="agentEnabled" defaultChecked={agentEnabled} />
        Agent answers buyers automatically
      </label>
      <label>
        Max discount off list price (%)
        <input type="number" name="maxDiscountPct" min={0} max={50} step={0.5} defaultValue={maxDiscountPct} required />
      </label>
      <button className={styles.primary} disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Status state={state} />
    </form>
  );
}

export function ProductRow({
  product,
}: {
  product: { id: string; name: string; label: string; price: number; floor: number; stock: number };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProduct, null);
  return (
    <form action={action} className={styles.row}>
      <input type="hidden" name="productId" value={product.id} />
      <span>
        {product.name}
        <small className={styles.muted}>{product.label}</small>
      </span>
      <input type="number" name="price" min={1} defaultValue={product.price} aria-label={`Price of ${product.name}`} required />
      <input type="number" name="floor" min={1} defaultValue={product.floor} aria-label={`Floor of ${product.name}`} required />
      <input type="number" name="stock" min={0} defaultValue={product.stock} aria-label={`Stock of ${product.name}`} required />
      <span className={styles.rowAction}>
        <button className={styles.secondary} disabled={pending}>
          {pending ? "…" : "Save"}
        </button>
        <Status state={state} />
      </span>
    </form>
  );
}

export function AddProductForm({ categories }: { categories: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addProduct, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className={styles.add}>
      <label className={styles.wide}>
        Item name
        <input name="name" placeholder="e.g. iPhone 13, 128GB, UK used" required maxLength={150} />
      </label>
      <label className={styles.wide}>
        Description
        <input name="description" placeholder="Colour, battery health, what's included…" required maxLength={500} />
      </label>
      <label>
        Category
        <select name="category" required>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Condition
        <select name="condition" required>
          <option value="fairly_used">Fairly used</option>
          <option value="new">New</option>
        </select>
      </label>
      <label>
        Price (₦)
        <input type="number" name="price" min={1} required />
      </label>
      <label>
        Floor (₦)
        <input type="number" name="floor" min={1} required />
      </label>
      <label>
        Stock
        <input type="number" name="stock" min={0} defaultValue={1} required />
      </label>
      <div className={styles.addAction}>
        <button className={styles.primary} disabled={pending}>
          {pending ? "Adding…" : "Add item"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}
