import Link from "next/link";
import Image from "next/image";
import { CalendarCheck, MessageSquare, ShieldCheck, Wallet } from "lucide-react";
import { getT } from "@/i18n/server";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";
import styles from "./auth.module.css";

const POINTS = [
  { icon: CalendarCheck, key: "auth.point1" },
  { icon: MessageSquare, key: "auth.point2" },
  { icon: Wallet, key: "auth.point3" },
  { icon: ShieldCheck, key: "auth.point4" },
] as const;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <Image src="/kite-embossed-mark.png" alt="" width={34} height={34} />
        Kite
      </Link>
      <LanguageSwitch />
    </header>
    <div className={styles.content}>
      <aside className={styles.panel}>
        <div className={styles.panelCopy}>
          <h2>{t("auth.headline")}</h2>
          <ul className={styles.points}>
            {POINTS.map(({ icon: Icon, key }) => (
              <li key={key}><Icon size={18} aria-hidden="true" />{t(key)}</li>
            ))}
          </ul>
        </div>
        <p className={styles.privacy}>{t("auth.privacy")}</p>
      </aside>
      <main className={styles.main}>
        <div className={styles.form}>{children}</div>
      </main>
    </div>
  </div>;
}
