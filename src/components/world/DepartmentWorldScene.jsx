import { useMemo } from 'react'
import { departmentById } from '../../data/config'
import {
  AnimatedTree,
  CampusGround,
  DepartmentBuilding3D,
  DevuLandmark,
  Fountain,
  GdgCentralMark,
  StreetLamp,
} from './WorldMeshes'

const LAYOUT = {
  tech: [-7, 0, -7],
  media: [7, 0, -7],
  pr: [-7, 0, 7],
  cm: [7, 0, 7],
}

const DEVU_OFFSET = {
  tech: [-5, 0, -5],
  media: [5, 0, -5],
  pr: [-5, 0, 5],
  cm: [5, 0, 5],
}

export function DepartmentWorldScene({ rankings, celebratingId, onSelectDepartment }) {
  const byId = useMemo(() => Object.fromEntries(rankings.map((r) => [r.id, r])), [rankings])

  return (
    <>
      <CampusGround />
      <GdgCentralMark />
      <Fountain position={[0, 0, 3.2]} />
      <AnimatedTree position={[-9, 0, 2]} scale={1.1} />
      <AnimatedTree position={[9, 0, 1]} scale={1} />
      <AnimatedTree position={[-3, 0, 9]} />
      <AnimatedTree position={[4, 0, -9]} />
      <StreetLamp position={[-3, 0, 0]} />
      <StreetLamp position={[3, 0, 0]} />

      {Object.keys(LAYOUT).map((id) => {
        const dept = byId[id]
        const hours = dept?.hours ?? 0
        return (
          <group key={id}>
            <DepartmentBuilding3D
              departmentId={id}
              hours={hours}
              position={LAYOUT[id]}
              celebrating={celebratingId === id}
              onClick={onSelectDepartment}
            />
            <DevuLandmark departmentId={id} hours={hours} position={DEVU_OFFSET[id]} />
          </group>
        )
      })}
    </>
  )
}