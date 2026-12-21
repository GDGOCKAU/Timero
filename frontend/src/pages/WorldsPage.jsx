import { LockSimpleIcon } from '@phosphor-icons/react'
import CampusMap2D from '../components/campus2d/CampusMap2D'
import { PLOTS } from '../components/campus2d/campus2dLayout'
import { BrandRule, PointsSummary, StudyHeader } from '../components/StudyHeader'
import { objectById } from '../data/worldObjects'
import { useStudy } from '../state/StudyProvider'
import { personalCampusFromMinutes } from '../state/worldLogic'

// Locked teaser for the V2 worlds. The full pages (PersonalWorldPage, DepartmentWorldsPage,
// StorePage, WorldProvider, layout/) stay in the codebase but are not routed until V2.
// The preview draws the real Personal World with a fixed sample campus, not member data.
const sample = personalCampusFromMinutes(48 * 60, 'v2-preview', 'tech')
const samplePlacements = [['fountain', 'plaza-west'], ['cherry', 'west'], ['gazebo', 'east'], ['bench', 'plaza-east']]
  .flatMap(([itemId, plotId]) => {
    const plot = PLOTS.find(candidate => candidate.id === plotId)
    const catalog = objectById(itemId)
    return plot && catalog ? [{ id: itemId, itemId, type: catalog.mesh, plotId, x: plot.x, z: plot.z }] : []
  })

export function WorldsPage({ t, language, toggleLanguage }) {
  const study = useStudy()
  return <div className="timer-app">
    <StudyHeader t={t} language={language} toggleLanguage={toggleLanguage} />
    <main className="timer-workspace">
      <div className="timer-intro workspace-heading">
        <div><BrandRule /><h1>{t.worlds}</h1><p>{t.worldsDescription}</p></div>
        <PointsSummary points={study.points} t={t} language={language} />
      </div>
      <section className="worlds-preview" aria-labelledby="worlds-coming-soon">
        <div className="worlds-scene" role="img" aria-label={t.worldsPreview} inert>
          <CampusMap2D mode="personal" departments={sample.departments} homeDept={sample.homeDept}
            personalHours={sample.totalHours} placements={samplePlacements} interactive={false} showLabels={false} />
        </div>
        <div className="worlds-lock">
          <span className="worlds-lock-icon"><LockSimpleIcon weight="fill" aria-hidden="true" /></span>
          <h2 id="worlds-coming-soon">{t.worldsComingSoon}</h2>
          <p>{t.worldsEarnPoints}</p>
        </div>
      </section>
    </main>
  </div>
}
