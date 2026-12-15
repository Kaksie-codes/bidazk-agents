"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { shrinkImage } from "@/lib/client/shrink-image";
import { SPEC_FIELDS, type Category } from "@/lib/catalog";
import { addPhotos, addProduct, makeCover, removePhoto, saveAgentSettings, updateProduct, type FormState } from "./actions";
import { Icon } from "./icons";
import ui from "../app-ui.module.css";
import styles from "./seller.module.css";

const MAX_NEW_PHOTOS = 5;

function Status({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <span className={state.ok ? ui.ok : ui.errorText} role="status">
      {state.message}
    </span>
  );
}

const formatNaira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

// ---------------------------------------------------------------- agent settings

const RULES = [
  ["Never below your floor", "Each item's floor is a hard limit. The database itself rejects a lower bid."],
  ["Only what you have", "It offers items in stock, in the size, model or storage the buyer asked for."],
  ["Never touches money", "It can't accept for the buyer or move funds. Payment goes through escrow."],
  ["Always explained", "Every offer records the steps behind its price."],
] as const;

/**
 * The agent's controls as one slim bar: the switch saves the moment it is
 * flipped; the discount slider and the rules open under the bar on request.
 *
 * Two forms share one action. The switch form sends the SAVED discount and the
 * slider form sends the SAVED on/off state, so flipping the switch never saves
 * a half-dragged slider by accident, and vice versa.
 */
export function AgentControls({ agentEnabled, maxDiscountPct }: { agentEnabled: boolean; maxDiscountPct: number }) {
  const [open, setOpen] = useState<"adjust" | "rules" | null>(null);
  const [pct, setPct] = useState(maxDiscountPct);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await saveAgentSettings(prev, form);
    if (result?.ok) setOpen(null);
    return result;
  }, null);
  // While a save is in flight show what the seller asked for; afterwards the
  // server's value. A failed save therefore snaps the switch back by itself.
  const [wantOn, setWantOn] = useState(agentEnabled);
  const on = pending ? wantOn : agentEnabled;

  function toggle(panel: "adjust" | "rules") {
    if (panel === "adjust") setPct(maxDiscountPct); // start from what is saved
    setOpen(open === panel ? null : panel);
  }

  return (
    <section className={styles.agentBar} aria-label="Agent settings">
      <div className={styles.barRow}>
        <form action={action} className={styles.barCell}>
          <input type="hidden" name="maxDiscountPct" value={maxDiscountPct} />
          <input
            className={styles.switch}
            type="checkbox"
            name="agentEnabled"
            role="switch"
            aria-label="Agent answering buyers"
            checked={on}
            disabled={pending}
            onChange={(e) => {
              setWantOn(e.target.checked);
              e.currentTarget.form?.requestSubmit();
            }}
          />
          <span className={styles.barText}>
            <strong>{on ? "Answering buyers" : "Paused"}</strong>
            <span>{on ? "Offers on matching requests, day and night" : "No new offers until you switch it on"}</span>
          </span>
        </form>

        <div className={styles.barCell}>
          <span className={styles.barValue}>{maxDiscountPct}%</span>
          <span className={styles.barText}>
            <strong>Max discount</strong>
            <span>
              A {formatNaira(100_000)} item goes no lower than {formatNaira(100_000 * (1 - maxDiscountPct / 100))}
            </span>
          </span>
        </div>

        <div className={styles.barActions}>
          <button
            type="button"
            className={`${styles.barBtn} ${open === "adjust" ? styles.barBtnOn : ""}`}
            aria-expanded={open === "adjust"}
            aria-controls="agent-adjust"
            onClick={() => toggle("adjust")}
          >
            Adjust discount
          </button>
          <button
            type="button"
            className={`${styles.barBtn} ${open === "rules" ? styles.barBtnOn : ""}`}
            aria-expanded={open === "rules"}
            aria-controls="agent-rules"
            onClick={() => toggle("rules")}
          >
            How it decides
          </button>
        </div>
      </div>

      {open === "adjust" && (
        <form id="agent-adjust" action={action} className={styles.barPanel}>
          {agentEnabled && <input type="hidden" name="agentEnabled" value="on" />}
          <div className={styles.adjustTop}>
            <label htmlFor="agent-pct" className={styles.barText}>
              <strong>How far your agent may come down</strong>
              <span>It never goes below an item&apos;s floor price, whatever you set here.</span>
            </label>
            <span className={styles.barValue}>{pct}%</span>
          </div>
          <input
            id="agent-pct"
            className={styles.range}
            type="range"
            name="maxDiscountPct"
            min={0}
            max={50}
            step={0.5}
            value={pct}
            onChange={(e) => setPct(Number(e.target.value))}
          />
          <div className={styles.scale} aria-hidden="true">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
          </div>
          <div className={styles.adjustFoot}>
            <p className={styles.example}>
              On a <b>{formatNaira(100_000)}</b> item: as low as <b>{formatNaira(100_000 * (1 - pct / 100))}</b>, or the
              floor if that is higher.
            </p>
            <div className={styles.formActions}>
              <button type="button" className={ui.btnGhost} onClick={() => setOpen(null)}>
                Cancel
              </button>
              <button className={ui.btnPrimary} disabled={pending || pct === maxDiscountPct}>
                {pending ? "Saving…" : "Save discount"}
              </button>
            </div>
          </div>
        </form>
      )}

      {open === "rules" && (
        <div id="agent-rules" className={styles.barPanel}>
          <ol className={styles.ruleRow}>
            {RULES.map(([title, text], i) => (
              <li key={title}>
                <span className={styles.ruleNum}>{i + 1}</span>
                <strong>{title}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {state && !pending && (
        <div className={styles.barStatus}>
          <Status state={state} />
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- price and stock

export function PriceStockForm({ productId, price, floor, stock }: { productId: string; price: number; floor: number; stock: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProduct, null);
  return (
    <form action={action} className={styles.formGrid + " " + styles.formGrid3}>
      <input type="hidden" name="productId" value={productId} />
      <label className={ui.field}>
        List price
        <span className={styles.inputNaira}>
          <input className={ui.input} type="number" name="price" min={1} defaultValue={price} required />
        </span>
      </label>
      <label className={ui.field}>
        Floor (hidden from buyers)
        <span className={styles.inputNaira}>
          <input className={ui.input} type="number" name="floor" min={1} defaultValue={floor} required />
        </span>
      </label>
      <label className={ui.field}>
        In stock
        <input className={ui.input} type="number" name="stock" min={0} defaultValue={stock} required />
      </label>
      <div className={`${styles.formActions} ${styles.wide}`}>
        <button className={ui.btnPrimary} disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- photos of an existing item

export function PhotoManager({ productId, images }: { productId: string; images: string[] }) {
  const [state, upload, uploading] = useActionState<FormState, FormData>(addPhotos, null);
  const [message, setMessage] = useState<FormState>(null);
  // The photo order this component last acted on. After a successful action,
  // the server re-renders with a new order; until it arrives, the tiles on
  // screen are stale, so a quick second click would hit the wrong photo
  // (e.g. remove the old cover). We wait for the order to change instead of
  // guessing a delay. Derived, not an effect: no extra render pass.
  const [staleOrder, setStaleOrder] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const room = 6 - images.length;
  const order = images.join("\n");
  const waiting = busy || staleOrder === order;

  function act(fn: (f: FormData) => Promise<FormState>, url: string) {
    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("url", url);
    start(async () => {
      const result = await fn(fd);
      if (result?.ok) setStaleOrder(order);
      setMessage(result);
      router.refresh();
    });
  }

  // Shrink the chosen photos, put them back in the input, then send the form.
  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const files = [...(input.files ?? [])].slice(0, room);
    if (!files.length) return;
    const dt = new DataTransfer();
    for (const f of files) {
      const small = await shrinkImage(f).catch(() => f);
      dt.items.add(new File([small], "photo.jpg", { type: small.type || "image/jpeg" }));
    }
    input.files = dt.files;
    form.current?.requestSubmit();
  }

  return (
    <div className={styles.stack}>
      <div className={styles.photoGrid}>
        {images.map((src, i) => (
          <div key={src} className={styles.photoTile}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Photo ${i + 1}`} />
            {i === 0 && <span className={styles.coverBadge}>Cover</span>}
            <div className={styles.photoActions}>
              {i > 0 && (
                <button type="button" className={styles.photoBtn} disabled={waiting} onClick={() => act(makeCover, src)}>
                  Make cover
                </button>
              )}
              {images.length > 1 && (
                <button
                  type="button"
                  className={`${styles.photoBtn} ${styles.photoBtnDanger}`}
                  disabled={waiting}
                  onClick={() => act(removePhoto, src)}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
        {room > 0 && (
          <form ref={form} action={upload}>
            <input type="hidden" name="productId" value={productId} />
            <label className={styles.addTile}>
              <Icon name="plus" />
              {uploading ? "Uploading…" : "Add photos"}
              <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} disabled={uploading} />
            </label>
          </form>
        )}
      </div>
      <Status state={waiting ? null : (message ?? state)} />
    </div>
  );
}

// ---------------------------------------------------------------- add a new item

type Picked = { blob: Blob; url: string };

export function AddProductForm({ categories }: { categories: Category[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addProduct, null);
  const form = useRef<HTMLFormElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Category>(categories[0]);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [preparing, setPreparing] = useState(false);

  // Keep the hidden input that the form sends in step with the picked photos.
  function sync(next: Picked[]) {
    const dt = new DataTransfer();
    next.forEach((p, i) => dt.items.add(new File([p.blob], `photo-${i + 1}.jpg`, { type: p.blob.type || "image/jpeg" })));
    if (filesInput.current) filesInput.current.files = dt.files;
    setPhotos(next);
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.currentTarget.files ?? [])].slice(0, MAX_NEW_PHOTOS - photos.length);
    e.currentTarget.value = "";
    if (!files.length) return;
    setPreparing(true);
    const added: Picked[] = [];
    for (const f of files) {
      const blob = await shrinkImage(f).catch(() => f);
      added.push({ blob, url: URL.createObjectURL(blob) });
    }
    setPreparing(false);
    sync([...photos, ...added]);
  }

  function remove(i: number) {
    URL.revokeObjectURL(photos[i].url);
    sync(photos.filter((_, k) => k !== i));
  }

  // After a successful add, clear the form; its reset event clears the photos.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className={styles.addLayout} onReset={() => sync([])}>
      <section className={`${styles.panel} ${styles.photoPanel}`}>
        <div className={styles.panelHead}>
          <h2 className={styles.panelTitle}>Photos</h2>
          <span className={styles.panelNote}>
            {photos.length} of {MAX_NEW_PHOTOS}
          </span>
        </div>
        <p className={styles.panelNote}>Add up to {MAX_NEW_PHOTOS}. The first is the cover. Show the front, the back and any marks.</p>
        <div className={styles.photoGrid}>
          {photos.map((p, i) => (
            <div key={p.url} className={styles.photoTile}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Photo ${i + 1}`} />
              {i === 0 && <span className={styles.coverBadge}>Cover</span>}
              <button type="button" className={styles.removeX} aria-label={`Remove photo ${i + 1}`} onClick={() => remove(i)}>
                ×
              </button>
            </div>
          ))}
          {photos.length < MAX_NEW_PHOTOS && (
            <label className={styles.addTile}>
              <Icon name="camera" />
              {preparing ? "Preparing…" : photos.length ? "Add more" : "Add photos"}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} />
            </label>
          )}
        </div>
        <input ref={filesInput} type="file" name="photos" multiple hidden />
      </section>

      <div className={styles.stack}>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>About the item</h2>
          <div className={styles.formGrid}>
            <label className={`${ui.field} ${styles.wide}`}>
              Item name
              <input className={ui.input} name="name" placeholder="e.g. iPhone 13, 128GB, UK used" required maxLength={150} />
            </label>
            <label className={`${ui.field} ${styles.wide}`}>
              Description
              <input className={ui.input} name="description" placeholder="Condition, what's included…" required maxLength={500} />
            </label>
            <label className={ui.field}>
              Category
              <select className={ui.input} name="category" required value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              Condition
              <select className={ui.input} name="condition" required>
                <option value="fairly_used">Fairly used</option>
                <option value="new">New</option>
              </select>
            </label>
          </div>
        </section>

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>Details buyers ask about</h2>
          <div className={styles.formGrid}>
            {SPEC_FIELDS[category].map((f) => (
              <label key={`${category}-${f.label}`} className={ui.field}>
                {f.label}
                <input className={ui.input} name={`spec:${f.label}`} placeholder={f.placeholder} maxLength={120} />
              </label>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>Price and stock</h2>
          <div className={`${styles.formGrid} ${styles.formGrid3}`}>
            <label className={ui.field}>
              List price
              <span className={styles.inputNaira}>
                <input className={ui.input} type="number" name="price" min={1} required />
              </span>
            </label>
            <label className={ui.field}>
              Floor (hidden)
              <span className={styles.inputNaira}>
                <input className={ui.input} type="number" name="floor" min={1} required />
              </span>
            </label>
            <label className={ui.field}>
              In stock
              <input className={ui.input} type="number" name="stock" min={0} defaultValue={1} required />
            </label>
          </div>
          <div className={styles.formActions}>
            <button className={`${ui.btnPrimary} ${ui.btnLarge}`} disabled={pending || preparing || photos.length === 0}>
              {pending ? "Adding…" : "Add item"}
            </button>
            {photos.length === 0 && <span className={styles.panelNote}>Add at least one photo first.</span>}
            <Status state={state} />
          </div>
        </section>
      </div>
    </form>
  );
}
