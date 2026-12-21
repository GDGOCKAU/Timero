import { useEffect, useRef, useState } from 'react'
import {
  ArrowsInIcon, ArrowsOutIcon, CheckIcon, ClockIcon, CoffeeIcon, CornersOutIcon, CrosshairIcon, PauseIcon,
  PictureInPictureIcon, PlayIcon, SlidersHorizontalIcon, SparkleIcon, SquareIcon, StarIcon, TimerIcon,
} from '@phosphor-icons/react'
import { AccessMessage } from '../components/AccessMessage'
import { BrandRule, PointsSummary, StudyHeader } from '../components/StudyHeader'
import { GdgLogo } from '../components/GdgLogo'
import { useStudy } from '../state/StudyProvider'
import {
  clockTime, focusModes, maxSeconds, readTimerSetting, standaloneBreakKey, writeTimerSetting,
} from './timerSettings'
import { useStudyBreak } from './useStudyBreak'

const durations = [10, 30, 50]
const modes = [['timer', ClockIcon], ['pomodoro', TimerIcon], ['deep', CrosshairIcon], ['breakBlock', CoffeeIcon]]
const breakOptions = [[focusModes.pomodoro.rest, 'shortBreak'], [focusModes.deep.rest, 'longBreak']]
const maxHours = Math.floor(maxSeconds / 3600)

function constrainDurationPart(value, max) {
  if (value === '') return value
  return String(Math.min(max, Math.max(0, Math.trunc(Number(value)))))
}

export function TimerPage(props) {
  const study = useStudy()
  return <StudyTimer key={study.memberId ?? 'guest'} study={study} {...props} />
}

function StudyTimer({ study, t, language, toggleLanguage, focusHidden = false, setFocusHidden = () => {} }) {
  const sessionKey = study.memberId ? 'timero:session:' + study.memberId : null
  const breakKey = study.memberId ? 'timero:break:' + study.memberId : null
  const [sessionDetails, setSessionDetails] = useState(() => readTimerSetting(sessionKey))
  const [mode, setMode] = useState(() => {
    if (readTimerSetting(standaloneBreakKey)) return 'breakBlock'
    const savedBreak = readTimerSetting(breakKey)
    if (focusModes[study.active?.mode]) return study.active.mode
    return savedBreak ? savedBreak.mode ?? 'pomodoro' : sessionDetails?.mode ?? 'timer'
  })
  const [breakMinutes, setBreakMinutes] = useState(() => readTimerSetting(standaloneBreakKey)?.minutes ?? breakOptions[0][0])
  const [duration, setDuration] = useState(10)
  const [hours, setHours] = useState('0')
  const [minutes, setMinutes] = useState('30')
  const [hoursCapped, setHoursCapped] = useState(false)
  const [notice, setNotice] = useState(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [continuing, setContinuing] = useState(false)
  const heading = useRef(null)
  const surface = useRef(null)
  const status = study.active?.status
  const program = focusModes[mode]
  const breakSelected = mode === 'breakBlock'
  const custom = mode === 'timer' && duration === 'custom'
  const maxMinutes = Number(hours) === maxHours ? 0 : 59
  const seconds = breakSelected ? breakMinutes * 60 : program ? program.work * 60
    : custom ? Number(hours) * 3600 + Number(minutes) * 60 : duration * 60
  const validCustom = Number.isInteger(Number(hours)) && Number(hours) >= 0 && Number(hours) <= maxHours
    && Number.isInteger(Number(minutes)) && Number(minutes) >= 0 && Number(minutes) <= maxMinutes
  const valid = seconds >= 60 && seconds <= maxSeconds && (!custom || validCustom)
  const localDetails = study.active && sessionDetails?.id === study.active.id ? sessionDetails : null
  const activeMode = focusModes[study.active?.mode] ? study.active.mode : localDetails?.mode ?? 'timer'
  const plannedMs = study.active?.plannedMs ?? localDetails?.totalMs
  const finished = status === 'pending' && plannedMs && study.active.elapsedMs >= plannedMs
  const completedMode = finished && focusModes[activeMode] ? activeMode : null
  const serverBreak = study.active?.break
  const checkpoint = study.active?.checkpoint
  const changeRest = checkpoint ? study.changeCheckpoint : study.changeBreak
  // Sessions started before server-managed breaks can finish using their saved local state.
  const legacyRest = useStudyBreak(breakKey, {
    sessionId: completedMode && !serverBreak ? study.active.id : null, mode: completedMode,
  })
  const rest = serverBreak ? {
    active: serverBreak.status === 'running' || serverBreak.status === 'paused',
    paused: serverBreak.status === 'paused', readyToStart: serverBreak.status === 'ready',
    total: serverBreak.durationMs, remaining: study.breakRemainingMs,
    start: () => changeRest('start'), pause: () => changeRest('pause'), resume: () => changeRest('resume'),
  } : legacyRest
  const standaloneBreak = useStudyBreak(standaloneBreakKey, { standalone: true, minutes: breakMinutes })
  const usingStandalone = !status && (standaloneBreak.active || standaloneBreak.complete)
  const shownBreak = usingStandalone ? standaloneBreak : rest
  const phase = continuing ? 'cycle-ready'
    : usingStandalone && shownBreak.complete ? 'break-complete'
      : shownBreak.active && (completedMode || checkpoint || !status) ? 'break'
        : checkpoint ? (rest.readyToStart ? 'checkpoint' : 'checkpoint-ready')
          : completedMode ? (rest.readyToStart ? 'break-ready' : 'cycle-ready')
            : status === 'pending' ? 'review' : status ? 'focus' : 'setup'
  const inSession = phase !== 'setup'

  useEffect(() => {
    if (inSession) heading.current?.focus({ preventScroll: true })
  }, [inSession, phase])

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === surface.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  useEffect(() => {
    if (!sessionKey) return
    function sync(event) {
      if (event.key === sessionKey) setSessionDetails(readTimerSetting(sessionKey))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [sessionKey])

  useEffect(() => {
    if (!inSession && !study.working && fullscreen) void document.exitFullscreen().catch(() => {})
  }, [inSession, study.working, fullscreen])

  // A minimized focus screen only applies to the session that was running.
  useEffect(() => {
    if (study.ready && !inSession && !study.working && focusHidden) setFocusHidden(false)
  }, [study.ready, inSession, study.working, focusHidden, setFocusHidden])

  function minimizeFocus() {
    if (fullscreen) void document.exitFullscreen().catch(() => {})
    setFocusHidden(true)
  }

  function openFullscreen() {
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      void surface.current?.requestFullscreen().catch(() => {})
    }
  }

  function changeHours(event) {
    const value = constrainDurationPart(event.target.value, maxHours)
    // Show the limit only when the typed value was above it and got capped.
    setHoursCapped(event.target.value !== '' && Number(event.target.value) > maxHours)
    setHours(value)
    if (Number(value) === maxHours) setMinutes('0')
  }

  async function startFocus(durationSeconds, nextMode) {
    const result = await study.startSession(durationSeconds, nextMode)
    if (result?.session?.status !== 'running') return
    setFocusHidden(false)
    setNotice(null)
    setMode(result.session.mode ?? nextMode)
  }

  function start(event) {
    event.preventDefault()
    if (breakSelected) {
      setNotice(null)
      setFocusHidden(false)
      standaloneBreak.start()
      return
    }
    if (!valid || study.working || !study.ready) return
    void startFocus(seconds, mode)
  }

  async function finish(action) {
    const result = await study.changeSession(action)
    if (!result || (action === 'save' && result.session?.status !== 'saved')) return
    setSessionDetails(null)
    writeTimerSetting(sessionKey, null)
    if (completedMode) {
      setMode(completedMode)
      if (!serverBreak) legacyRest.clear()
    }
    setNotice(action === 'save' ? { kind: 'saved', points: result.session.points } : { kind: 'discarded' })
    return true
  }

  async function continueCycle() {
    if (continuing || study.working || !completedMode) return
    if (serverBreak) {
      const result = await study.continueCycle()
      if (result?.session?.status === 'running') {
        setMode(result.session.mode)
        setNotice(null)
      }
      return
    }
    setContinuing(true)
    try {
      if (await finish('save')) await startFocus(focusModes[completedMode].work * 60, completedMode)
    } finally {
      setContinuing(false)
    }
  }

  if (inSession) {
    const onBreak = phase === 'break'
    const breakReady = phase === 'break-ready'
    const cycleReady = phase === 'cycle-ready'
    const standaloneComplete = phase === 'break-complete'
    const review = phase === 'review'
    const hourlyPrompt = phase === 'checkpoint'
    const hourlyBreakComplete = phase === 'checkpoint-ready'
    const paused = onBreak ? shownBreak.paused : status === 'paused'
    const title = cycleReady || hourlyBreakComplete ? t.readyToContinue
        : standaloneComplete ? t.breakComplete : onBreak ? (paused ? t.restPaused : t.rest)
          : breakReady || finished ? t.complete : review ? t.ended : paused ? t.paused : t.working
    const restStage = onBreak || breakReady || cycleReady || standaloneComplete || hourlyBreakComplete
    const milliseconds = breakReady ? rest.total : cycleReady || standaloneComplete || hourlyBreakComplete ? 0 : onBreak ? shownBreak.remaining
      : review ? study.active.elapsedMs : study.remainingMs
    const total = restStage ? shownBreak.total : plannedMs
    const settling = study.checkpointDue || milliseconds === 0 && (phase === 'focus' && status === 'running'
      || onBreak && serverBreak?.status === 'running')
    const busy = study.working || continuing

    const FocusSurface = focusHidden ? 'section' : 'main'
    const Heading = focusHidden ? 'h2' : 'h1'
    const focusView = <FocusSurface className="focus-view" data-phase={phase} data-scene={restStage ? 'break' : 'focus'}
      data-paused={paused} data-docked={focusHidden} aria-label={focusHidden ? t.activeSession : undefined}>
        <FocusBackdrop emblem={!focusHidden} calm={restStage} />
        <div className="focus-controls">
          {focusHidden ? <button className="header-button" type="button" onClick={() => setFocusHidden(false)}
            aria-label={t.showFocus} title={t.showFocus}>
            <CornersOutIcon aria-hidden="true" />
          </button> : <>
            <button className="header-button" type="button" onClick={minimizeFocus}
              aria-label={t.hideFocus} title={t.hideFocus}>
              <PictureInPictureIcon aria-hidden="true" />
            </button>
            {document.fullscreenEnabled && <button className="header-button" type="button"
              onClick={fullscreen ? () => document.exitFullscreen().catch(() => {}) : openFullscreen}
              aria-label={fullscreen ? t.exitFullscreen : t.enterFullscreen}>
              {fullscreen ? <ArrowsInIcon aria-hidden="true" /> : <ArrowsOutIcon aria-hidden="true" />}
            </button>}
          </>}
        </div>
        <div className="focus-content">
          {!hourlyPrompt && <Heading className="focus-status" ref={heading} tabIndex={-1}><i aria-hidden="true" />{title}</Heading>}
          <FocusClock milliseconds={milliseconds} total={total} t={t} review={review} ring={restStage} />
          {review && <p className="review-prompt">{t.review}</p>}
          {hourlyPrompt ? <section className="hourly-reminder" role="dialog"
            aria-labelledby="hourly-reminder-milestone hourly-reminder-heading" aria-describedby="hourly-reminder-prompt">
            <div className="hourly-reminder-intro">
              <span className="hourly-reminder-icon"><SparkleIcon weight="duotone" aria-hidden="true" /></span>
              <div>
                <p id="hourly-reminder-milestone" className="hourly-reminder-milestone">{t.hourOfFocus}</p>
                <Heading id="hourly-reminder-heading" ref={heading} tabIndex={-1}>{t.hourlyBreakTitle}</Heading>
                <p id="hourly-reminder-prompt" className="hourly-reminder-prompt">{t.hourlyBreakPrompt}</p>
              </div>
            </div>
            <div className="session-actions hourly-reminder-actions">
              <button className="timer-button primary" type="button" disabled={busy} onClick={() => study.changeCheckpoint('continue')}>
                <PlayIcon weight="fill" />{t.continueFocus}
              </button>
              <button className="timer-button secondary" type="button" disabled={busy} onClick={rest.start}>
                <CoffeeIcon weight="bold" />{t.takeBreak(rest.total / 60000)}
              </button>
            </div>
          </section> : <div className="session-actions">
            {hourlyBreakComplete ? <button className="timer-button primary" type="button" disabled={busy} onClick={() => study.changeCheckpoint('continue')}>
              <PlayIcon weight="fill" />{t.continueFocus}
            </button> : breakReady ? <button className="timer-button primary" type="button" disabled={busy} onClick={rest.start}>
              <CoffeeIcon weight="bold" />{t.takeBreak(rest.total / 60000)}
            </button> : cycleReady ? <>
              <button className="timer-button primary" type="button" disabled={busy} onClick={continueCycle}>
                <PlayIcon weight="fill" />{t.continueCycle}
              </button>
              <button className="timer-button secondary" type="button" disabled={busy} onClick={() => finish('save')}>
                <SquareIcon weight="fill" />{t.end}
              </button>
            </> : standaloneComplete ? <button className="timer-button primary" type="button" onClick={standaloneBreak.clear}>
              <CheckIcon />{t.backToTimer}
            </button> : review ? <>
              <button className="timer-button primary" type="button" disabled={busy} onClick={() => finish('save')}>
                <CheckIcon />{t.save}
              </button>
              <button className="timer-button secondary" type="button" disabled={busy} onClick={() => finish('discard')}>
                {t.discard}
              </button>
            </> : <>
              <button className="timer-button primary" type="button" disabled={busy || settling} onClick={() => {
                if (onBreak) paused ? shownBreak.resume() : shownBreak.pause()
                else void study.changeSession(paused ? 'resume' : 'pause')
              }}>
                {paused ? <PlayIcon weight="fill" /> : <PauseIcon weight="fill" />}{paused ? t.resume : t.pause}
              </button>
              {(!onBreak || (!completedMode && !checkpoint)) && <button className="timer-button secondary" type="button" disabled={busy || settling}
                onClick={onBreak ? shownBreak.end : () => study.changeSession('end')}>
                <SquareIcon weight="fill" />{onBreak ? t.endBreak : t.end}
              </button>}
            </>}
          </div>}
          {settling && <p className="timer-message" role="status">{study.checkpointDue ? t.pausingForBreak : t.settling}</p>}
          {study.error && !usingStandalone && (!onBreak || serverBreak) && <p className="timer-message" role="alert">{t.actionError}</p>}
        </div>
      </FocusSurface>

    if (focusHidden) return <div className="timer-app" ref={surface}>
      <StudyHeader t={t} language={language} toggleLanguage={toggleLanguage} />
      <main className="timer-workspace">
        <div className="timer-intro workspace-heading">
          <div><BrandRule /><h1>{t.title}</h1><p>{t.description}</p></div>
          <PointsSummary points={study.points} t={t} language={language} />
        </div>
        {focusView}
      </main>
    </div>

    return <div className="timer-app" ref={surface}>{focusView}</div>
  }

  return <div className="timer-app" ref={surface}>
    <StudyHeader t={t} language={language} toggleLanguage={toggleLanguage} />
    <main className="timer-workspace">
      <div className="timer-intro workspace-heading">
        <div><BrandRule /><h1>{t.title}</h1><p>{t.description}</p></div>
        <PointsSummary points={study.points} t={t} language={language} />
      </div>
      <div className="timer-layout">
        <section className="timer-preview" aria-label={t.timer}>
          <FocusBackdrop />
          <div className="preview-top">
            <span className="focus-status"><i aria-hidden="true" />{breakSelected ? t.readyForBreak : t.ready}</span>
            <span className="preview-mode">{t[mode]}</span>
          </div>
          <FocusClock milliseconds={valid ? seconds * 1000 : 0} t={t} preview />
        </section>
        <form className="timer-setup" onSubmit={start}>
          <h2>{t.setup}</h2>
          <div className="mode-switch session-modes" role="group" aria-label={t.mode}>
            {modes.map(([id, Icon]) => <button key={id} type="button"
              aria-pressed={mode === id} onClick={() => setMode(id)}>
              <Icon aria-hidden="true" />{t[id]}
            </button>)}
          </div>
          {breakSelected ? <fieldset className="duration-field">
            <legend>{t.breakDuration}</legend>
            <div className="duration-grid">
              {breakOptions.map(([value, label], index) => <button type="button" key={value} data-tone={index === 0 ? 3 : 0}
                className="duration-choice break-choice" aria-pressed={breakMinutes === value} onClick={() => setBreakMinutes(value)}>
                <span className="choice-caption"><strong>{value}</strong> <span>{t.min}</span><small>{t[label]}</small></span>
                <span className="choice-mark" aria-hidden="true">{breakMinutes === value && <CheckIcon weight="bold" />}</span>
              </button>)}
            </div>
          </fieldset> : program ? <fieldset className="duration-field">
            <legend>{t.duration}</legend>
            <div className="pomodoro-summary">
              <div data-tone="0"><span>{t.focusBlock}</span><strong>{program.work} <small>{t.min}</small></strong></div>
              <div data-tone="3"><span>{t.breakBlock}</span><strong>{program.rest} <small>{t.min}</small></strong></div>
            </div>
          </fieldset> : <fieldset className="duration-field">
            <legend>{t.duration}</legend>
            <div className="duration-grid">
              {durations.map((value, index) => <button type="button" key={value} data-tone={index}
                className="duration-choice" aria-pressed={duration === value} onClick={() => setDuration(value)}>
                <span className="choice-caption"><strong>{value}</strong> <span>{t.min}</span></span>
                <span className="choice-mark" aria-hidden="true">{duration === value && <CheckIcon weight="bold" />}</span>
              </button>)}
              <button className="duration-choice custom-choice" type="button" data-tone="3"
                aria-pressed={custom} onClick={() => setDuration('custom')}>
                <span className="choice-caption"><SlidersHorizontalIcon aria-hidden="true" /><strong>{t.custom}</strong></span>
                <span className="choice-mark" aria-hidden="true">{custom && <CheckIcon weight="bold" />}</span>
              </button>
            </div>
            {custom && <div className="custom-fields">
              <div>
                <div className="custom-label">
                  <label htmlFor="custom-hours">{t.hours}</label>
                  <span className="field-limit" id="custom-hours-limit" role="status">
                    {hoursCapped && t.maxHoursLimit(maxHours)}
                  </span>
                </div>
                <input id="custom-hours" type="number" inputMode="numeric" min="0" max={maxHours} step="1"
                  placeholder="0" value={hours} onChange={changeHours} aria-invalid={hoursCapped || undefined}
                  aria-describedby={hoursCapped ? 'custom-hours-limit' : undefined} />
              </div>
              <div>
                <label htmlFor="custom-minutes">{t.minutes}</label>
                <input id="custom-minutes" type="number" inputMode="numeric" min="0" max={maxMinutes} step="1"
                  placeholder="0" value={minutes} disabled={maxMinutes === 0}
                  onChange={event => setMinutes(constrainDurationPart(event.target.value, maxMinutes))} />
              </div>
            </div>}
          </fieldset>}
          <button className="timer-button primary start-button" disabled={!breakSelected && (!valid || !study.ready || study.working)} type="submit">
            {breakSelected ? <CoffeeIcon weight="bold" /> : <PlayIcon weight="fill" />}{breakSelected ? t.startBreak : t.start}
          </button>
          {!breakSelected && <>
            <p className="point-rule"><StarIcon aria-hidden="true" weight="fill" />{t.pointsRule}</p>
            <AccessMessage error={study.error} ready={study.ready} retry={study.retry} t={t} />
          </>}
          {notice && <SessionNotice notice={notice} language={language} t={t} />}
        </form>
      </div>
    </main>
  </div>
}

function SessionNotice({ notice, language, t }) {
  return <p className="timer-message session-notice" role="status">
    {t[notice.kind]}
    {notice.points > 0 && <span><StarIcon weight="fill" aria-hidden="true" />
      +{notice.points.toLocaleString(language)} {t.pts}</span>}
  </p>
}

function FocusBackdrop({ emblem = false, calm = false }) {
  return <div className="focus-backdrop" aria-hidden="true">
    {calm ? <><div className="break-aurora" /><div className="break-horizon" /></> : <div className="focus-lights" />}
    <div className="focus-sparks">{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</div>
    {calm && <div className="break-stars">{Array.from({ length: 34 }, (_, index) => <i key={index}
      style={{ '--x': `${(index * 37 + 13) % 97}%`, '--y': `${(index * 59 + 19) % 91}%` }} />)}</div>}
    {emblem && <div className="focus-emblem"><GdgLogo size={112} /></div>}
  </div>
}

function FocusClock({ milliseconds, total, t, preview = false, review = false, ring = false }) {
  const remaining = clockTime(milliseconds, review ? Math.floor : Math.ceil)
  const time = !review && total >= 3600000 && remaining.length === 5 ? '00:' + remaining : remaining
  const parts = time.split(':')
  const progress = total ? Math.min(1, milliseconds / total) : 1
  const units = [t.hours, t.minutes, t.seconds].slice(-parts.length)
  return <div className="focus-clock" data-preview={preview} data-parts={parts.length} data-wide={parts[0].length > 2}
    data-ring={ring} style={{ '--focus-progress': progress * 100 + '%' }}>
    <span role="timer" aria-label={review ? t.timeStudied : t.remaining} className="visually-hidden" dir="ltr">{time}</span>
    <div className="focus-digits" aria-hidden="true" dir="ltr">
      {parts.map((part, index) => <div className="clock-part" key={units[index]}>
        <div className="clock-strip">{part}</div>
        {preview && <small dir="auto">{units[index]}</small>}
      </div>)}
    </div>
    {!ring && <div className="focus-meter" aria-hidden="true" dir="ltr"><BrandRule /></div>}
  </div>
}
