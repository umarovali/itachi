import { useI18n } from "../lib/i18n";
import { IconHeadset, IconSend } from "./Icons";

const CHANNEL = "https://t.me/+CupXqM_28Bc4Njky";
const SUPPORT = "https://t.me/faapay_support";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <div className="site-footer__buttons">
        <a className="site-footer__btn" href={SUPPORT} target="_blank" rel="noreferrer">
          <IconHeadset size={18} /> {t("nav.support")}
        </a>
        <a className="site-footer__btn site-footer__btn--tg" href={CHANNEL} target="_blank" rel="noreferrer" aria-label={t("aria.channel")}>
          <IconSend size={17} /> Telegram
        </a>
      </div>
      <div>
        FaaPay © {new Date().getFullYear()} <span>•</span> {t("footer.tagline")}
      </div>
      <div className="site-footer__support">
        🛟 {t("footer.support")}{" "}
        <a href={SUPPORT} target="_blank" rel="noreferrer">@faapay_support</a>,{" "}
        <a href="https://t.me/FaaPay_Shop" target="_blank" rel="noreferrer">@FaaPay_Shop</a>
      </div>
      <a className="site-footer__channel" href={CHANNEL} target="_blank" rel="noreferrer">
        🎁 {t("footer.channel")}
      </a>
    </footer>
  );
}
