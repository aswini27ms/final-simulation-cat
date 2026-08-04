import { useCallback, useRef } from 'react';
import { formatTime } from '../data/pathing';
import { truckDisplayName } from '../data/truckNames';

const SPEEDS = [1, 2, 4, 8];

export default function Timeline({
  t, duration, playing, speed, setSpeed,
  onToggle, onReset, onSeek, onStep, plan,
  mode, setMode,
}) {
  const barRef = useRef(null);
  const dragging = useRef(false);

  const handleSeek = useCallback((ev) => {
    const bar = barRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    onSeek(ratio * duration);
  }, [duration, onSeek]);

  const onMouseDown = (e) => {
    dragging.current = true;
    handleSeek(e);
  };
  const onMouseMove = (e) => {
    if (dragging.current) handleSeek(e);
  };
  const onMouseUp = () => { dragging.current = false; };

  return (
    <footer
      className="timeline"
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <div className="transport">
        <button className="tbtn" onClick={onReset} aria-label="Reset to start" title="Reset">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12l7-7M5 12l7 7M19 5v14" strokeLinecap="round"/>
          </svg>
        </button>
        <button className="tbtn" onClick={() => onStep(-10)} aria-label="Back 10 seconds" title="−10s">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 17l-5-5 5-5M19 17l-5-5 5-5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button className="tbtn primary" onClick={onToggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg>
          )}
        </button>
        <button className="tbtn" onClick={() => onStep(10)} aria-label="Forward 10 seconds" title="+10s">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M13 17l5-5-5-5M5 17l5-5-5-5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <div className="timeline-scrubber">
        <div
          className="scrub-bar"
          ref={barRef}
          onMouseDown={onMouseDown}
          role="slider"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={t}
        >
          <div className="scrub-track">
            <div className="scrub-fill" style={{ width: `${(t / duration) * 100}%` }} />
            {/* time-slot markers */}
            {plan.trucks.map((tr, i) => (
              <div
                key={tr.truck_id}
                className="scrub-seg-marker"
                style={{
                  left: `${(tr.time_slot_start_s / duration) * 100}%`,
                }}
                title={`${truckDisplayName(i)} starts at ${formatTime(tr.time_slot_start_s)}`}
              />
            ))}
            <div className="scrub-thumb" style={{ left: `${(t / duration) * 100}%` }} />
          </div>
        </div>
        <div className="scrub-labels">
          <span>00:00</span>
          <span className="scrub-time-marker">{formatTime(t)} / {formatTime(duration)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="timeline-right">
        <div className="mode-toggle" role="tablist" aria-label="Schedule mode">
          <button
            className={mode === 'staggered' ? 'active' : ''}
            onClick={() => setMode('staggered')}
            title="Planner's actual conflict-free schedule"
          >Staggered</button>
          <button
            className={mode === 'concurrent' ? 'active' : ''}
            onClick={() => setMode('concurrent')}
            title="All trucks start at t=0 for an at-a-glance view"
          >Concurrent</button>
        </div>
        <div className="speed-control">
          <span className="speed-label">Speed</span>
          <div className="speed-buttons">
            {SPEEDS.map(s => (
              <button
                key={s}
                className={`speed-btn ${speed === s ? 'active' : ''}`}
                onClick={() => setSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
