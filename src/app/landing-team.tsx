import { ArrowRight, CalendarDays, CalendarOff, Check, ClipboardCheck, IdCard, LockKeyhole, Mail, UserPlus } from "lucide-react";
import type { getT } from "@/i18n/server";
import { LandingTeamCards } from "./landing-team-cards";
import styles from "./landing-team.module.css";

const crew = ["AM", "NT", "SE"];
const teamHighlights = ["conflicts", "profiles", "access"] as const;

export function LandingTeam({ t }: { t: Awaited<ReturnType<typeof getT>>["t"] }) {
  return (
    <section id="team-and-scheduling" className={styles.section} aria-labelledby="team-and-scheduling-title" data-scroll-stop>
      <h2 id="team-and-scheduling-title">{t("landing.team.title")}</h2>
      <p className={styles.intro}>{t("landing.team.intro")}</p>

      <LandingTeamCards>
        <article className={styles.card}>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.schedule}>
              <span className={styles.previewLabel}><CalendarDays size={14} />{t("stf.thisWeek")}</span>
              <div className={styles.week}>
                {[34, 52, 40, 69, 56, 87, 64].map((height, index) => (
                  <span key={height} style={{ height: `${height}%`, animationDelay: `calc(var(--card-delay, 0ms) + ${160 + index * 48}ms)` }} />
                ))}
              </div>
            </div>
          </div>
          <h3>{t("landing.team.schedule.title")}</h3>
          <p>{t("landing.team.schedule.text")}</p>
        </article>

        <article className={styles.card}>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.assignment}>
              <span className={styles.iconTile}><ClipboardCheck size={19} /></span>
              <div>
                <strong>{t("landing.team.booking")}</strong>
                <span className={styles.assigned}><Check size={13} />{t("landing.team.assigned")}</span>
              </div>
            </div>
          </div>
          <h3>{t("landing.team.assign.title")}</h3>
          <p>{t("landing.team.assign.text")}</p>
        </article>

        <article className={styles.card}>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.leave}>
              <span className={styles.previewLabel}><CalendarOff size={14} />{t("stf.timeOff")}</span>
              <div className={styles.leaveDates}>
                {[12, 13, 14, 15, 16].map(date => <span key={date} data-off={date === 14 || date === 15}>{date}</span>)}
              </div>
            </div>
          </div>
          <h3>{t("landing.team.leave.title")}</h3>
          <p>{t("landing.team.leave.text")}</p>
        </article>

        <article className={`${styles.card} ${styles.wide}`}>
          <div>
            <h3>{t("landing.team.invite.title")}</h3>
            <p>{t("landing.team.invite.text")}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.invite}>
              <span className={styles.iconTile}><UserPlus size={21} /></span>
              <ArrowRight size={16} />
              <span className={styles.iconTile}><Mail size={21} /></span>
            </div>
          </div>
        </article>

        <article className={`${styles.card} ${styles.wide}`}>
          <div>
            <h3>{t("landing.team.work.title")}</h3>
            <p>{t("landing.team.work.text")}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.crew}>
              {crew.map(initials => <span key={initials}>{initials}</span>)}
              <span><Check size={17} /></span>
            </div>
          </div>
        </article>
      </LandingTeamCards>

      <div className={styles.highlightRows}>
        <ul className={styles.highlights}>
          {teamHighlights.map(key => (
            <li key={key}><Check size={14} aria-hidden="true" />{t(`landing.team.highlight.${key}`)}</li>
          ))}
        </ul>
        <ul className={styles.highlights}>
          <li><IdCard size={14} aria-hidden="true" />{t("landing.team.highlight.identity")}</li>
          <li><LockKeyhole size={14} aria-hidden="true" />{t("landing.team.highlight.documents")}</li>
        </ul>
      </div>
    </section>
  );
}
