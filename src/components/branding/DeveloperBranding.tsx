import { ArrowRight, ExternalLink, Share2, Code2, Send, ShieldCheck, Globe2, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import developerLogo from '../../assets/developer-logo';
import { APP_VERSION } from '../../version';
import { Card, CardHeader } from '../ui/Card';

export const developerProfile = {
  name: 'DARK IBRAHIM',
  title: 'Bug Bounty Hunter & Cyber Security Expert',
  github: 'https://github.com/darkibrahim193-tech',
  telegramPersonal: 'https://t.me/Hunter_1B4H14',
  telegramChannel: 'https://t.me/Darkhunterhex',
  facebook: 'https://www.facebook.com/profile.php?id=61597188071401',
  website: 'https://darkibrahim193-tech.github.io/',
};

export function DeveloperCredit() {
  return (
    <Link
      to="/settings?section=developer-profile"
      className="developer-credit"
      aria-label="Developed by DARK IBRAHIM. Open developer profile in Settings"
    >
      <img src={developerLogo} alt="DARK IBRAHIM developer logo" width="468" height="512" />
      <span>
        <small>Developed by</small>
        <strong>DARK IBRAHIM</strong>
        <em>Bug Bounty Hunter &amp; Cyber Security Expert</em>
      </span>
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}

export function DeveloperProfile() {
  return (
    <div id="developer-profile" className="grid gap-5 scroll-mt-24">
      <Card>
        <CardHeader
          title="Developer Profile"
          description="The developer behind ProfitPilot BD."
        />
        <div className="developer-profile">
          <img
            src={developerLogo}
            alt="DARK IBRAHIM developer logo"
            width="468"
            height="512"
            loading="lazy"
          />
          <div>
            <span className="eyebrow">Developer</span>
            <h3>DARK IBRAHIM</h3>
            <p className="developer-title">Bug Bounty Hunter &amp; Cyber Security Expert</p>
            <p>
              DARK IBRAHIM builds practical cybersecurity tools and business
              software for Bangladeshi online sellers and small businesses.
              ProfitPilot BD v{APP_VERSION} is a free, local-first project
              showcase; business records stay on the user's device.
            </p>
            <div className="developer-links">
              <a href={developerProfile.github} target="_blank" rel="noreferrer">
                <Code2 size={17} aria-hidden="true" /> GitHub profile
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a href={developerProfile.website} target="_blank" rel="noreferrer">
                <Globe2 size={17} aria-hidden="true" /> Personal website
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a href={developerProfile.facebook} target="_blank" rel="noreferrer">
                <Share2 size={17} aria-hidden="true" /> Facebook profile
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a href={developerProfile.telegramPersonal} target="_blank" rel="noreferrer">
                <Send size={17} aria-hidden="true" /> Telegram @Hunter_1B4H14
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a href={developerProfile.telegramChannel} target="_blank" rel="noreferrer">
                <Send size={17} aria-hidden="true" /> Telegram channel @Darkhunterhex
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
            <small className="developer-external-note">
              External links open outside ProfitPilot BD. No business data is shared.
            </small>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Developer Spotlight"
          description="Optional information about DARK IBRAHIM's own work. No advertisements or forced redirects."
        />
        <div className="developer-services">
          {[
            {
              icon: Wrench,
              title: 'Cybersecurity tool development',
              text: 'Practical security tools designed for authorized testing and defensive work.',
            },
            {
              icon: Globe2,
              title: 'Website development',
              text: 'Fast, mobile-friendly websites for businesses and professionals.',
            },
            {
              icon: ShieldCheck,
              title: 'Authorized website security assessments',
              text: 'Owner-authorized checks with clear, evidence-based findings and fixes.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <Icon size={21} aria-hidden="true" />
              <h4>{title}</h4>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          For project information, use the external GitHub or Telegram links above.
        </p>
      </Card>
    </div>
  );
}
