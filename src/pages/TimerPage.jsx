import { useStudy } from '../state/StudyProvider'
import { useWorld } from '../state/WorldProvider'
import { formatStopwatch, formatStudyTime, personalStudyProgress } from '../state/studyLogic'

export function TimerPage() {
  const study = useStudy()
  const { balance } = useWorld()
  const { todayMinutes, totalMinutes, streak } = study.stats
  const progress = personalStudyProgress(totalMinutes)
  const nextLevel = progress.level + 1
  const active = Boolean(study.active)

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
        <p className="study-clock-digits" role="timer">{formatStopwatch(study.elapsedMs).replaceAll(':', ' : ')}</p>
        <p>Hours · Minutes · Seconds</p>
        <button type="button" className="btn btn-primary study-clock-button"
          onClick={active ? study.completeSession : () => study.startSession()}
          disabled={!active && study.hasActiveSession}>
          {active ? 'Stop Studying' : 'Start Studying'}
        </button>
        {study.completion && <p className="study-clock-result" role="status">Saved {formatStopwatch(study.completion.elapsedMinutes * 60000)} · +{study.completion.points} pts</p>}
      </div>

      <dl className="study-quick-stats">
        <div><dt>Studied today</dt><dd>{formatStudyTime(todayMinutes)}</dd></div>
        <div><dt>Study streak</dt><dd>{streak} {streak === 1 ? 'day' : 'days'}</dd></div>
        <div><dt>Available study points</dt><dd>{balance} pts</dd></div>
      </dl>
    </section>
  </main>
}
