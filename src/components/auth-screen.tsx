import Link from "next/link";
import { ArrowLeft, GripVertical, Play, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import type { ReactNode } from "react";

export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <main className="access-page">
      <section className="access-story" aria-label="About Sceney">
        <Link href="/" className="brand-link" aria-label="Sceney home"><Brand /></Link>
        <div className="access-story-content">
          <span className="access-eyebrow"><span /> YOUR PERSONAL VIDEO STUDIO</span>
          <h2>Set the order.<br /><span>Own the moment.</span></h2>
          <p>A place for your clips. A key for every scene.<br />Make the next moment yours.</p>
          <div className="access-art" aria-hidden="true">
            <div className="access-art-screen"><div className="access-art-orbit" /><span className="access-art-play"><Play size={28} fill="currentColor" /></span><span className="access-art-time">SCENE 01 <span>00:24</span></span></div>
            <div className="access-cue access-cue-one"><GripVertical size={17} /><span className="access-cue-swatch" /><strong>Opening scene</strong><kbd>1</kbd></div>
            <div className="access-cue access-cue-two"><GripVertical size={17} /><span className="access-cue-swatch" /><strong>Change the mood</strong><kbd>2</kbd></div>
            <span className="access-art-caption">Your sequence. Your call.</span>
          </div>
        </div>
        <p className="access-private"><ShieldCheck size={16} /> Only you can edit your playlists.</p>
      </section>
      <section className="access-panel" aria-label="Your account">
        <Link href="/" className="access-home"><ArrowLeft size={16} /> Back to home</Link>
        <div className="access-panel-content">{children}</div>
        <p className="access-footer"><Link href="/studio">Continue to the local studio without an account</Link></p>
      </section>
    </main>
  );
}
