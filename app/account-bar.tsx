import { logout } from "./login/actions";
import styles from "./account-bar.module.css";

/** Top bar for logged-in pages: who you are, and a way out. */
export function AccountBar({ name, detail }: { name: string; detail: string }) {
  return (
    <header className={styles.bar}>
      <strong>Bidazk Agents</strong>
      <div className={styles.who}>
        <span>
          {name} <span className={styles.detail}>· {detail}</span>
        </span>
        <form action={logout}>
          <button type="submit" className={styles.logout}>
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
