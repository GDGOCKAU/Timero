import { CMBuilding } from './CMBuilding'
import { MediaBuilding } from './MediaBuilding'
import { PRBuilding } from './PRBuilding'
import { TechBuilding } from './TechBuilding'

const ARTS = {
  tech: TechBuilding,
  media: MediaBuilding,
  pr: PRBuilding,
  cm: CMBuilding,
}

export function DepartmentBuilding({ id, locked, celebrating }) {
  const Art = ARTS[id]
  return <Art locked={locked} celebrating={celebrating} />
}
