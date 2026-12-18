import { mailtoHref, telHref } from "../lib/content.js";

export default function SiteFooter({ content, homePrefix = "", t }) {
  const p = content.settings.profile || {};
  const f = content.settings.footer || {};
  const phones = [p.phone1, p.phone2].filter(Boolean);
  const mail = mailtoHref(p.email);

  const H3 = "m-0 mb-4 font-display text-[.95rem] font-medium text-[var(--bone)]";
  const P = "m-0 mb-[.4rem]";
  const A = "no-underline hover:text-[var(--brassd)]";
  const UL = "m-0 list-none p-0";
  const LI = "mb-[.4rem]";

  const cols = [
    {
      title: "Contact Us",
      body: (
        <>
          {p.location ? <p className={P}>{p.location}</p> : null}
          {phones.length ? (
            <p className={P}>
              {phones.map((ph, i) => (
                <span key={i}>
                  {i > 0 ? " · " : null}
                  <a className={A} href={telHref(ph)}>
                    {ph}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
          {mail ? (
            <p className={P}>
              <a className={A} href={mail}>
                {p.email}
              </a>
            </p>
          ) : null}
        </>
      ),
    },
    {
      title: "Explore",
      body: (
        <ul className={UL}>
          <li className={LI}><a className={A} href={`${homePrefix}#top`}>{t("Home")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#about`}>{t("About")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#experiences`}>{t("Experiences")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#education`}>{t("Education")}</a></li>
        </ul>
      ),
    },
    {
      title: "Details",
      body: (
        <ul className={UL}>
          <li className={LI}><a className={A} href={`${homePrefix}#certification`}>{t("Certification")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#skills`}>{t("Technical Skill")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#references`}>{t("References")}</a></li>
          <li className={LI}><a className={A} href={`${homePrefix}#achievements`}>{t("Achievements")}</a></li>
          <li className={LI}><a className={A} href="gallery.html">{t("Gallery")}</a></li>
          <li className={LI}><a className={A} href="news.html">{t("Knowledge")}</a></li>
          <li className={LI}><a className={A} href="#contact">{t("Contact")}</a></li>
        </ul>
      ),
    },
    {
      title: "About",
      body: <p className={P}>{f.about || ""}</p>,
    },
  ];

  return (
    <footer className="foot relative z-[2] bg-[rgba(255,250,250,.88)] px-[clamp(1.25rem,5vw,5rem)] pt-14 pb-10 backdrop-blur-[10px]" id="contact">
      <div className="wrap full">
        <div className="cols grid grid-cols-4 gap-8 text-[.95rem] text-[var(--steel)] max-[960px]:grid-cols-2 max-[560px]:grid-cols-1">
          {cols.map((col, i) => (
            <div key={col.title} className="rv" style={{ "--sd": `${Math.min(i, 6) * 70}ms` }}>
              <h3 className={H3}>{t(col.title)}</h3>
              {col.body}
            </div>
          ))}
        </div>
        <p className="copy rv m-0 mt-10 text-[.85rem] text-[var(--steel)]">{f.copyright || ""}</p>
      </div>
    </footer>
  );
}
