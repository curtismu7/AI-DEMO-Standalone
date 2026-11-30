import { useEffect, useState } from "react";
import TopMenu from "../top-menu/TopMenu.jsx";
import ModeModal from "../mode-modal/ModeModal.jsx";
import TalkTrackDialog from "../talk-track/TalkTrackDialog.jsx";
import HelpDialog from "../help-dialog/HelpDialog.jsx";
import "../top-menu/top-menu.css";
import "../mode-modal/mode-modal.css";
import "../floating-dialog/floating-dialog.css";
import "../agent-run/agent-run.css";

// The Ping page shell every mock wears: shell-bar + shared TopMenu + the shared mode modal (rule 2: the banner is gone).
export default function Frame({ logo, name, tag, nav, talk, help, onReset, children }) {
  const [theme, setTheme] = useState("auto");
  const [fontSize, setFontSize] = useState("M");
  const [present, setPresent] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return (
    <div className="page">
      <header className="shell-bar">
        <div className="shell-brand">
          <span className="shell-logo" aria-hidden="true">{logo}</span>
          <span className="shell-brand__text">
            <span className="shell-brand__name">{name}</span>
            <span className="shell-brand__tag">{tag}</span>
          </span>
        </div>
        <nav className="shell-nav" aria-label="Pages"><span className="shell-nav__list">{nav}</span></nav>
        <div className="shell-right">
          <TopMenu
            mode={{ value: "mock", onChange: () => {} }}
            theme={{ value: theme, onChange: setTheme }}
            fontSize={{ value: fontSize, onChange: setFontSize }}
            present={{ active: present, onToggle: () => setPresent((v) => !v) }}
            talkTrack={{ active: talkOpen, onToggle: () => setTalkOpen((v) => !v) }}
            help={{ onClick: () => setHelpOpen(true) }}
            onReset={onReset}
          />
        </div>
      </header>
      <ModeModal mode="mock" storageKey="mock.frame" />
      <main className="frame">{children}</main>
      <TalkTrackDialog isOpen={talkOpen} onClose={() => setTalkOpen(false)} talk={talk} title="Talk track" storageKey="mock.talk" />
      <HelpDialog isOpen={helpOpen} onClose={() => setHelpOpen(false)} sections={help} title="About this mock" storageKey="mock.help" />
      <nav className="mock-switch" aria-label="Mock review">
        <span>Mock review</span>
        <a href="#1" aria-current={location.hash === "#1" || !location.hash ? "page" : undefined}>1 · Chat lab</a>
        <a href="#2" aria-current={location.hash === "#2" ? "page" : undefined}>2 · Runner lab</a>
      </nav>
    </div>
  );
}
