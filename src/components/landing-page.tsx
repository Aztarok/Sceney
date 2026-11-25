import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Command, GripVertical, HardDrive, Keyboard, Layers3, LockKeyhole, Play, ShieldCheck, Upload } from "lucide-react";
import { Brand } from "./brand";
import { LandingDemo } from "./landing-demo";

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="landing-page">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="Sceney home"><Brand /></Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <Link href="/playlists">Playlists</Link>
          <a href="#questions">FAQs</a>
        </nav>
        <div className="landing-header-actions">
          {!signedIn && <Link href="/login" className="landing-sign-in">Sign in</Link>}
          <Link href="/studio" className="landing-button landing-button-small">Open studio<ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <main id="main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-glow" aria-hidden="true" />
          <div className="landing-hero-copy">
            <span className="landing-eyebrow"><span className="landing-live-dot" /> YOUR PERSONAL VIDEO STUDIO</span>
            <h1 id="landing-title">Every clip.<br /><span>Right on cue.</span></h1>
            <p>Give your videos a little direction. Build a queue, find your flow, and switch scenes with a single key.</p>
            <div className="landing-hero-actions">
              <Link href="/studio" className="landing-button">Play local videos<ArrowRight size={17} /></Link>
              <Link href="/playlists" className="landing-text-link">Browse playlists<ArrowRight size={16} /></Link>
            </div>
            <span className="landing-local-note"><LockKeyhole size={13} /> Local playback works without an account.</span>
          </div>
          <LandingDemo />
        </section>

        <div className="landing-capabilities" aria-label="Studio capabilities">
          <span><Layers3 size={18} /> Your clips, in order</span>
          <span><Keyboard size={19} /> Keyboard-first control</span>
          <span><HardDrive size={18} /> Local file playback</span>
          <span><Play size={17} /> A continuous sequence</span>
        </div>

        <section id="how-it-works" className="landing-workflow landing-section" aria-labelledby="workflow-title">
          <div className="landing-section-heading">
            <div><span className="landing-eyebrow">FROM FOLDER TO FLOW</span><h2 id="workflow-title">Less searching.<br />More playing.</h2></div>
            <p>A home for the clips you want to watch together. Set the order once, then stay in the moment.</p>
          </div>
          <div className="landing-steps">
            <article className="landing-step">
              <div className="landing-step-visual landing-upload-visual" aria-hidden="true">
                <span className="landing-file-card landing-file-back"><Play size={20} /></span>
                <span className="landing-file-card"><Play size={24} fill="currentColor" /><span>your-next-scene.mp4</span></span>
                <span className="landing-upload-badge"><Upload size={17} /></span>
              </div>
              <span className="landing-step-number">01 / BRING YOUR CLIPS</span>
              <h3>Drop them in.</h3>
              <p>Add videos from your device. A few favorites or a whole session, all in one queue.</p>
            </article>
            <article className="landing-step">
              <div className="landing-step-visual landing-order-visual" aria-hidden="true">
                <span className="landing-order-row"><GripVertical size={15} /><i /> Opening scene <span>1</span></span>
                <span className="landing-order-row landing-order-lifted"><GripVertical size={15} /><i /> The main event <span>2</span></span>
                <span className="landing-order-row"><GripVertical size={15} /><i /> One more moment <span>3</span></span>
              </div>
              <span className="landing-step-number">02 / MAKE IT YOURS</span>
              <h3>Find the right order.</h3>
              <p>Drag clips into place and give each one a shortcut. Your keys stay with your clips.</p>
            </article>
            <article className="landing-step">
              <div className="landing-step-visual landing-keys-visual" aria-hidden="true"><kbd>1</kbd><kbd className="landing-key-active">2</kbd><kbd>3</kbd><span><Command size={13} /> You're in control</span></div>
              <span className="landing-step-number">03 / TAKE THE CONTROLS</span>
              <h3>Press play. Or a key.</h3>
              <p>Let the queue roll, or jump to exactly the clip you want. Pause and pick up when you're ready.</p>
            </article>
          </div>
        </section>

        <section id="features" className="landing-features landing-section" aria-labelledby="features-title">
          <div className="landing-feature-copy">
            <span className="landing-eyebrow">A SMALL TOOL. A BETTER RHYTHM.</span>
            <h2 id="features-title">Keep your hands<br />on the moment.</h2>
            <p>For showing your work, revisiting your favorites, or setting the mood. Sceney keeps the next clip within reach.</p>
            <div className="landing-feature-list">
              <div><span><Keyboard size={20} /></span><div><h3>A shortcut to every scene.</h3><p>Assign keys 1 to 9. Switch instantly, without hunting through folders.</p></div></div>
              <div><span><Layers3 size={20} /></span><div><h3>Your sequence sets the pace.</h3><p>Play through the queue automatically, or take it one clip at a time.</p></div></div>
              <div><span><ShieldCheck size={20} /></span><div><h3>You choose what to share.</h3><p>Play files on your device, or sign in to create a playlist and share it by link.</p></div></div>
            </div>
          </div>
          <div className="landing-control-card">
            <div className="landing-control-top"><span className="landing-live-dot" /><span>YOUR SHORTCUTS</span><Keyboard size={16} /></div>
            <div className="landing-keyboard-art" aria-hidden="true">
              <div><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd><kbd>5</kbd></div>
              <div><kbd>6</kbd><kbd>7</kbd><kbd>8</kbd><kbd>9</kbd></div>
              <div><kbd className="landing-space-key">space</kbd></div>
            </div>
            <dl className="landing-shortcut-reference">
              <div><dt>Switch scene</dt><dd><kbd>1</kbd><span>to</span><kbd>9</kbd></dd></div>
              <div><dt>Play / pause</dt><dd><kbd>Space</kbd></dd></div>
              <div><dt>Previous / next</dt><dd><kbd>←</kbd><kbd>→</kbd></dd></div>
            </dl>
            <div className="landing-control-note"><Check size={14} /> Reorder your queue. Keep your keys.</div>
          </div>
        </section>

        <section id="questions" className="landing-faq landing-section" aria-labelledby="questions-title">
          <div><span className="landing-eyebrow">GOOD TO KNOW</span><h2 id="questions-title">A few details,<br />before you play.</h2><p>Simple by design. Here's what to expect.</p></div>
          <div className="landing-faq-items">
            <details><summary>Do I need an account?<ChevronDown size={18} /></summary><p>Anyone can play local videos in the studio and browse public playlists. Sign in to create and edit your own playlists.</p></details>
            <details><summary>Are my videos uploaded anywhere?<ChevronDown size={18} /></summary><p>Files you open in the studio stay on your device. Adding a file to a saved playlist uploads it so you can play it on other devices.</p></details>
            <details><summary>Who can see my playlist?<ChevronDown size={18} /></summary><p>New playlists are private. When you make one public, anyone can find it in the directory or view it from your link. Only you can edit it.</p></details>
            <details><summary>Will my local queue be saved?<ChevronDown size={18} /></summary><p>The local queue clears when you refresh the page or leave the studio. For a collection you can return to, create a playlist in your account.</p></details>
            <details><summary>Which video files can I play?<ChevronDown size={18} /></summary><p>Start with MP4 or WebM. Other formats, including MOV, depend on the codecs your browser supports.</p></details>
            <details><summary>Can I add links from other websites?<ChevronDown size={18} /></summary><p>You can add HTTPS links to a saved playlist. They open on the original website.</p></details>
          </div>
        </section>

        <section className="landing-final-cta" aria-labelledby="final-title">
          <span className="landing-cta-orbit" aria-hidden="true"><Play size={29} fill="currentColor" /></span>
          <span className="landing-eyebrow">THE NEXT SCENE IS YOURS</span>
          <h2 id="final-title">Save your next playlist.</h2>
          <p>Keep it private or share it with a link.</p>
          <Link href={signedIn ? "/playlists" : "/signup?next=/playlists"} className="landing-button">{signedIn ? "Your playlists" : "Create an account"}<ArrowRight size={17} /></Link>
        </section>
      </main>
      <footer className="landing-footer">
        <Link href="/" aria-label="Sceney home"><Brand /></Link>
        <span>A little order for your videos.</span>
        <div><Link href="/playlists">Playlists</Link><a href="#questions">FAQs</a><Link href={signedIn ? "/studio" : "/login"}>{signedIn ? "Studio" : "Sign in"}<ArrowUpRight size={13} /></Link></div>
      </footer>
    </div>
  );
}
