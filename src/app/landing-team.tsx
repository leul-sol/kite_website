import { CalendarDays, CalendarOff, Check, ClipboardCheck, Mail, UserPlus } from "lucide-react";
import type { getT } from "@/i18n/server";
import { LandingTeamCards } from "./landing-team-cards";
import styles from "./landing-team.module.css";

const crew = ["AM", "NT", "SE"];

export function LandingTeam({ t }: { t: Awaited<ReturnType<typeof getT>>["t"] }) {
  return (
    <section id="team-and-scheduling" className={styles.section} aria-labelledby="team-and-scheduling-title" data-scroll-stop>
      <header className={styles.heading}>
        <h2 id="team-and-scheduling-title">{t("landing.team.title")}</h2>
        <p className={styles.intro}>{t("landing.team.intro")}</p>
      </header>

      <LandingTeamCards>
        <article className={`${styles.card} ${styles.scheduleCard}`}>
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
          <div className={styles.cardCopy}>
            <h3>{t("landing.team.schedule.title")}</h3>
            <p>{t("landing.team.schedule.text")}</p>
          </div>
        </article>

        <article className={`${styles.card} ${styles.assignmentCard}`}>
          <div className={styles.cardCopy}>
            <h3>{t("landing.team.assign.title")}</h3>
            <p>{t("landing.team.assign.text")}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.assignment}>
              <span className={styles.iconTile}><ClipboardCheck size={19} /></span>
              <div>
                <strong>{t("landing.team.booking")}</strong>
                <span className={styles.assigned}><Check size={13} />{t("landing.team.assigned")}</span>
              </div>
            </div>
          </div>
        </article>

        <article className={`${styles.card} ${styles.leaveCard}`}>
          <div className={styles.cardCopy}>
            <h3>{t("landing.team.leave.title")}</h3>
            <p>{t("landing.team.leave.text")}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.leave}>
              <span className={styles.previewLabel}><CalendarOff size={14} />{t("stf.timeOff")}</span>
              <div className={styles.leaveDates}>
                {[12, 13, 14, 15, 16].map(date => <span key={date} data-off={date === 14 || date === 15}>{date}</span>)}
              </div>
            </div>
          </div>
        </article>

        <article className={`${styles.card} ${styles.crewCard}`}>
          <div className={styles.cardCopy}>
            <h3>{t("landing.team.work.title")}</h3>
            <p>{t("landing.team.work.text")}</p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.invite}>
              <UserPlus size={15} />
              <span>{t("landing.team.invite.title")}</span>
              <Mail size={15} />
            </div>
            <div className={styles.crew}>
              {crew.map(initials => <span key={initials}>{initials}</span>)}
              <span><Check size={17} /></span>
            </div>
          </div>
          <p className={styles.inviteNote}>{t("landing.team.invite.text")}</p>
        </article>
      </LandingTeamCards>
    </section>
  );
}
