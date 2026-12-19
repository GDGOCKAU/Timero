import { useState } from 'react'
import { DURATIONS } from '../data/config'
import { useStudy } from '../state/StudyProvider'
import { useWorld } from '../state/WorldProvider'
import { formatStopwatch, formatStudyTime, personalStudyProgress } from '../state/studyLogic'

const maxSeconds = 2147483647

export function TimerPage() {
  const study = useStudy()
  const { balance } = useWorld()
  const { todayMinutes, totalMinutes, streak } = study.stats
  const progress = personalStudyProgress(totalMinutes)
  const nextLevel = progress.level + 1
  const [duration, setDuration] = useState(10)
  const [customDuration, setCustomDuration] = useState('30')
  const [unit, setUnit] = useState('minutes')
  const custom = duration === 'custom'
  const plannedSeconds = custom ? Number(customDuration) * (unit === 'hours' ? 3600 : 60) : duration * 60
  const validDuration = Number.isInteger(plannedSeconds) && plannedSeconds > 0 && plannedSeconds <= maxSeconds
  const status = study.active?.status
  const remaining = study.active ? study.remainingMs : validDuration ? plannedSeconds * 1000 : 0
  const displayMs = status === 'pending' ? study.active.elapsedMs : Math.ceil(remaining / 1000) * 1000

  return <main className="page study-timer-page">
    <section className="card study-timer-card">
      <section className="study-progress" aria-label="Personal study progress">
        <div className="study-progress-top">
          <div className="study-level">
            <span className="study-level-icon" aria-hidden="true">
              <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                <circle cx="12" cy="8.5" r="5.2" /><path d="m8.3 12.2-1.4 9 5.1-3.1 5.1 3.1-1.4-9" />
              </svg>
            </span>
            <div><h2>Level {progress.level}</h2><p>Personal study progress</p></div>
          </div>
          <div className="study-total"><strong>{formatStudyTime(progress.totalMinutes)}</strong><p>Total study time</p></div>
        </div>
        <div className="study-progress-line">
          <span id="study-next-level">Progress to Level {nextLevel}</span><strong>{progress.percent}%</strong>
        </div>
        <div className="progress study-progress-track" role="progressbar" aria-labelledby="study-next-level"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
          <span style={{ width: `${progress.ratio * 100}%`, '--bar': 'var(--blue-bright)' }} />
        </div>
        <div className="study-progress-line study-progress-detail">
          <span>{formatStudyTime(progress.minutesIntoLevel)} / {formatStudyTime(progress.minutesPerLevel)}</span>
          <span>{formatStudyTime(progress.remainingMinutes)} to next level</span>
        </div>
      </section>

      <div className="study-clock">
        <h1>Study Timer</h1>
        <p>Every minute helps your world grow.</p>
        <p className="study-clock-digits" role="timer">{formatStopwatch(displayMs).replaceAll(':', ' : ')}</p>
        <p>Hours · Minutes · Seconds</p>
        {!status ? <form className="study-timer-setup" onSubmit={event => {
          event.preventDefault()
          if (validDuration) void study.startSession(plannedSeconds)
        }}>
          <fieldset className="study-timer-duration" disabled={study.working}>
            <legend>Study duration</legend>
            <div className="study-timer-actions">
              {DURATIONS.map(preset => <button type="button" className="btn btn-secondary" key={preset}
                aria-pressed={duration === preset} onClick={() => setDuration(preset)}>{preset} min</button>)}
              <button type="button" className="btn btn-secondary" aria-pressed={custom}
                onClick={() => setDuration('custom')}>Custom</button>
            </div>
            {custom && <div className="study-timer-custom">
              <label>Duration <input type="number" min="1" max={Math.floor(maxSeconds / (unit === 'hours' ? 3600 : 60))}
                step="1" required value={customDuration} onChange={event => setCustomDuration(event.target.value)} /></label>
              <label>Unit <select value={unit} onChange={event => setUnit(event.target.value)}>
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
              </select></label>
            </div>}
          </fieldset>
          <button type="submit" className="btn btn-primary study-clock-button"
            disabled={!study.ready || !validDuration || study.working}>Start Studying</button>
        </form> : status === 'pending' ? <>
          <p role="status">Time studied. Save or discard this session.</p>
          <div className="study-timer-actions">
            <button type="button" className="btn btn-primary study-clock-button"
              onClick={() => study.changeSession('save')} disabled={study.working}>Save Session</button>
            <button type="button" className="btn btn-secondary study-clock-button"
              onClick={() => study.changeSession('discard')} disabled={study.working}>Discard</button>
          </div>
        </> : <div className="study-timer-actions">
          <button type="button" className="btn btn-primary study-clock-button"
            onClick={() => study.changeSession(status === 'paused' ? 'resume' : 'pause')}
            disabled={study.working}>{status === 'paused' ? 'Resume Studying' : 'Stop Studying'}</button>
          <button type="button" className="btn btn-secondary study-clock-button"
            onClick={() => study.changeSession('end')} disabled={study.working}>End Session</button>
        </div>}
        {(study.error || study.completion) && <p className="study-clock-result" role="status">
          {study.error ? study.error.message : `Saved ${formatStopwatch(study.completion.elapsedMinutes * 60000)} · +${study.completion.points} pts`}
        </p>}
      </div>

      <dl className="study-quick-stats">
        <div><dt>Studied today</dt><dd>{formatStudyTime(todayMinutes)}</dd></div>
        <div><dt>Study streak</dt><dd>{streak} {streak === 1 ? 'day' : 'days'}</dd></div>
        <div><dt>Available study points</dt><dd>{balance} pts</dd></div>
      </dl>
    </section>
  </main>
}
