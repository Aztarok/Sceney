"use client";

import { useEffect, useState } from "react";
import { ArrowDown, Check, GripVertical, Keyboard, Pause, Play, SkipForward, Volume2 } from "lucide-react";

const scenes = [
  { id: "alpine", title: "Alpine dawn", file: "alpine-dawn.mp4", mood: "A quieter kind of opening.", duration: "00:24", key: "1" },
  { id: "coast", title: "Coastline", file: "coastline.mp4", mood: "A change of scenery.", duration: "00:18", key: "2" },
  { id: "dunes", title: "After the sun", file: "after-the-sun.mp4", mood: "End on a warm note.", duration: "00:32", key: "3" },
];

export function LandingDemo() {
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const scene = scenes[selected] ?? scenes[0];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setSelected((current) => (current + 1) % scenes.length), 5000);
    return () => window.clearInterval(timer);
  }, [playing]);

  if (!scene) return null;

  function selectScene(index: number) {
    setSelected(index);
    setPlaying(false);
  }

  return (
    <div className="demo-wrap">
      <div
        className="demo-window"
        aria-label="Interactive studio illustration"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
          const index = scenes.findIndex((item) => item.key === event.key);
          if (index >= 0) {
            event.preventDefault();
            selectScene(index);
          }
        }}
      >
        <div className="demo-window-bar">
          <span className="demo-window-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="demo-window-title">sceney <span>/</span> studio</span>
          <span className="demo-preview-label"><span /> Interactive preview</span>
        </div>
        <div className="demo-workspace">
          <div className="demo-player">
            <div className="demo-player-heading"><span><span className="demo-status-dot" /> Now in view</span><span>0{selected + 1} <i>/ 03</i></span></div>
            <div className={`demo-scene demo-scene-${scene.id}`}>
              {/* Illustrative artwork, not the authenticated video player. */}
              <img src={`/landing/${scene.id}.svg`} alt="" className="demo-scene-art" width={1200} height={675} />
              <div className="demo-scene-shade" />
              <span className="demo-scene-badge">SCENE 0{selected + 1}</span>
              <div className="demo-scene-caption" aria-live="polite">
                <span>{scene.mood}</span>
                <h3>{scene.title}</h3>
              </div>
              <button className="demo-big-play" aria-label={playing ? "Pause preview sequence" : "Play preview sequence"} aria-pressed={playing} onClick={() => setPlaying((value) => !value)}>
                {playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
              </button>
              <div className="demo-player-progress"><span key={`${selected}-${playing}`} className={playing ? "demo-progress-running" : ""} /></div>
            </div>
            <div className="demo-player-controls">
              <span>{scene.file}</span>
              <div><Volume2 size={15} aria-hidden="true" /><button aria-label="Next preview scene" onClick={() => selectScene((selected + 1) % scenes.length)}><SkipForward size={16} /></button></div>
            </div>
          </div>
          <div className="demo-queue">
            <div className="demo-queue-heading"><span>Your sequence <b>3</b></span><span>KEY</span></div>
            <div className="demo-queue-list">
              {scenes.map((item, index) => (
                <button key={item.id} className={`demo-queue-row${selected === index ? " demo-queue-active" : ""}`} onClick={() => selectScene(index)} aria-label={`Preview ${item.title}`} aria-pressed={selected === index}>
                  <GripVertical size={14} className="demo-grip" aria-hidden="true" />
                  <img src={`/landing/${item.id}.svg`} alt="" className="demo-thumbnail" width={80} height={60} />
                  <span className="demo-queue-title"><strong>{item.title}</strong><span>{item.duration}</span></span>
                  <kbd>{item.key}</kbd>
                </button>
              ))}
            </div>
            <div className="demo-queue-spacer"><ArrowDown size={16} /><span>One scene flows into the next.</span></div>
            <div className="demo-auto-label"><span>Play in sequence</span><span className="demo-auto-indicator"><Check size={12} /></span></div>
          </div>
        </div>
        <div className="demo-window-footer"><span><Keyboard size={14} /> Click a scene. Or focus this preview and press <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>.</span><span>Illustrative demo</span></div>
      </div>
      <div className="demo-caption"><span className="demo-caption-line" /> A little order. A lot more flow. <span className="demo-caption-line" /></div>
    </div>
  );
}
