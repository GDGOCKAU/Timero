import { buildingDesign } from '../../data/buildingDesigns'
import { departmentById } from '../../data/config'
import { DEVU_STAGE_HOURS, MAX_BUILDING_FLOORS } from '../../data/worldObjects'
import { formatDuration, formatStudyTime } from '../../state/studyLogic'
import { constructionProgress, devuColorUnlock, devuStageFromHours } from '../../state/worldLogic'
import { ProgressBar } from '../ProgressBar'

function Details({ name, onClose, children }) {
  return <aside className="world-info-panel card panel">
    <div className="card-head">
      <h2>{name}</h2>
      <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
    </div>
    {children}
  </aside>
}

const stageNames = ['Starter Building', 'Developing Building', 'Established Building', 'Advanced Building', 'Landmark Building', 'Completed Landmark']

function BuildingProgress({ hours, unlockHours, owned, accent }) {
  const progress = constructionProgress(hours, unlockHours, owned)
  const stage = progress.maxed ? 5 : Math.ceil(progress.floors / 2) - 1
  return <>
    <p><strong>Floor {progress.floors} of {MAX_BUILDING_FLOORS}</strong> · {stageNames[stage]}</p>
    <p>Construction time: <strong>{progress.constructionHours.toFixed(1)} h</strong></p>
    <p>{progress.unlocked ? 'Unlocked' : `Locked · unlocks at ${unlockHours} h`}</p>
    {progress.maxed
      ? <p className="badge open">MAX LEVEL</p>
      : <p>{progress.remaining.toFixed(1)} h until {progress.unlocked ? 'the next floor' : 'unlock'}</p>}
    <ProgressBar ratio={progress.progress} color={accent}/>
  </>
}

export function WorldInfoPanel({ selection, onClose, mode = 'department', facilityHours = 0, sceneryHours = facilityHours, actions }) {
  if (!selection) return null
  if (selection.kind === 'structure') {
    const design = buildingDesign(selection.structureType)
    return <Details name={design.name} onClose={onClose}>
      <p>{design.description}</p>
      <BuildingProgress hours={facilityHours} unlockHours={selection.unlockHours ?? 0} owned accent={design.color} />
      {actions}
    </Details>
  }
  if (selection.kind === 'env') {
    const completedMinutes = Math.round(sceneryHours * 3600000) / 60000
    const remaining = Math.max(0, Math.ceil(selection.targetMinutes - completedMinutes))
    const ratio = Math.min(1, completedMinutes / selection.targetMinutes)
    const percent = remaining ? Math.min(99, Math.round(ratio * 100)) : 100
    return <Details name={selection.name} onClose={onClose}>
      {selection.description && <p>{selection.description}</p>}
      <p>Study target: <strong>{formatStudyTime(selection.targetMinutes)}</strong></p>
      <p>{mode === 'personal' ? 'Personal' : 'Department'} study: <strong>{formatStudyTime(completedMinutes)}</strong> · {percent}%</p>
      <ProgressBar ratio={ratio} color="var(--green-deep)" />
      <p className="notice">{remaining ? `${formatStudyTime(remaining)} to reach the target` : 'Study target reached'}</p>
      {actions}
    </Details>
  }

  const dept = departmentById(selection.id)
  const hours = selection.hours ?? 0
  const devuStage = devuStageFromHours(hours)
  if (selection.kind === 'devu') {
    const completedHours = mode === 'personal' ? facilityHours : hours
    const color = devuColorUnlock(completedHours, mode)
    return <Details name={selection.name ?? `${dept?.name} Devu`} onClose={onClose}>
      <p><strong>{color.unlocked ? 'Color unlocked' : 'Color locked'}</strong></p>
      <p>{mode === 'personal' ? 'Personal' : 'Department'} study: <strong>{formatDuration(Math.floor(completedHours * 60))}</strong> / {color.target} h</p>
      {!color.unlocked && <p className="notice">{formatDuration(Math.ceil(color.remaining * 60))} of completed study to unlock color.</p>}
      <ProgressBar ratio={Math.min(1, completedHours / color.target)} color={dept?.accent} />
      {mode === 'department' && <p className="notice">Construction stage {devuStage + 1} of {DEVU_STAGE_HOURS.length}</p>}
    </Details>
  }
  return <Details name={dept?.name ?? selection.name} onClose={onClose}>
    <p>{buildingDesign(dept?.id)?.description}</p>
    <p><strong>{hours.toFixed(1)} h</strong> {mode === 'personal' ? 'personal' : 'combined department'} study</p>
    <BuildingProgress hours={hours} unlockHours={mode === 'personal' ? 0 : dept.targetHours} accent={dept.accent} />
    <p>Devu landmark stage: <strong>{devuStage + 1}</strong> / {DEVU_STAGE_HOURS.length}</p>
  </Details>
}
