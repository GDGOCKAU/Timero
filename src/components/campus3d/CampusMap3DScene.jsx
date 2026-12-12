import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { DEPARTMENTS } from '../../data/config'
import { placementToWorld, DEPT_BUILDINGS, DEVU_OFFSET, SECONDARY_BUILDINGS } from './campus3dLayout'
import { CampusPlatform3D, GdgLogoPlaza3D } from './CampusPlatform3D'
import { DepartmentBuilding3D } from './DepartmentBuilding3D'
import { DevuCharacter3D } from './DevuCharacter3D'
import { SecondaryBuilding3D } from './SecondaryBuilding3D'
import {
  Bench3D,
  FlowerBed3D,
  Fountain3D,
  Playground3D,
  PondBridge3D,
  Pergola3D,
  Streetlight3D,
  Tree3D,
} from './CampusEnvironment3D'
import { PlacedProp3D } from './PlacedProp3D'

export function CampusMap3DScene({
  departments = [],
  placements = [],
  celebratingIds = [],
  onSelect,
  onShopClick,
  interactive = true,
  unlockMode = 'department',
}) {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(11.5, 13.5, 11.5)
    camera.lookAt(0, 0.5, 0)
    camera.updateProjectionMatrix()
  }, [camera])

  const byId = Object.fromEntries(departments.map((d) => [d.id, d]))

  const pick = (payload) => interactive && onSelect?.(payload)

  return (
    <>
      <CampusPlatform3D />
      <GdgLogoPlaza3D />
      <Fountain3D position={[0.6, 0, 0.8]} />

      <Tree3D position={[-7.5, 0, -2]} large />
      <Tree3D position={[7.2, 0, -1.5]} large />
      <Tree3D position={[-6.5, 0, 3]} />
      <Tree3D position={[6.8, 0, 3.2]} />
      <Tree3D position={[-3.5, 0, -6.5]} scale={0.85} />
      <Tree3D position={[3.2, 0, -6.2]} scale={0.85} />
      <FlowerBed3D position={[-4, 0, 1.8]} />
      <FlowerBed3D position={[4.2, 0, 1.6]} />
      <PondBridge3D position={[-3.8, 0, 6.2]} />
      <Playground3D position={[6, 0, 6]} />
      <Pergola3D position={[6.5, 0, 0.5]} />
      <Bench3D position={[-1.2, 0, 0.4]} />
      <Bench3D position={[1.5, 0, -0.3]} />
      {[
        [-4.5, -3.5],
        [4.5, -3.5],
        [-4.5, 3.5],
        [4.5, 3.5],
      ].map(([x, z], i) => (
        <Streetlight3D key={i} position={[x, 0, z]} />
      ))}

      {SECONDARY_BUILDINGS.map((b) => (
        <SecondaryBuilding3D
          key={b.id}
          type={b.type}
          position={b.position}
          onClick={(type) => {
            if (type === 'shop') onShopClick?.()
            pick({ kind: 'structure', id: b.id, name: b.name, structureType: type })
          }}
        />
      ))}

      {DEPARTMENTS.map((dept) => {
        const data = byId[dept.id] ?? { hours: 0 }
        const slot = DEPT_BUILDINGS[dept.id]
        const target = unlockMode === 'personal' ? 0 : dept.targetHours
        return (
          <DepartmentBuilding3D
            key={dept.id}
            departmentId={dept.id}
            hours={data.hours ?? 0}
            targetHours={target}
            celebrating={celebratingIds.includes(dept.id)}
            position={slot.position}
            onClick={() => pick({ kind: 'building', ...dept, ...data })}
          />
        )
      })}

      {DEPARTMENTS.map((dept) => {
        const data = byId[dept.id] ?? { hours: 0 }
        return (
          <DevuCharacter3D
            key={`devu-${dept.id}`}
            departmentId={dept.id}
            hours={data.hours ?? 0}
            position={DEVU_OFFSET[dept.id]}
            onClick={() => pick({ kind: 'devu', id: dept.id, hours: data.hours, name: `${dept.name} Devu`, accent: dept.accent })}
            interactive={interactive}
          />
        )
      })}

      {placements.map((item) => {
        const [x, , z] = placementToWorld(item.x, item.z)
        return <PlacedProp3D key={item.id} type={item.type} position={[x, 0, z]} />
      })}
    </>
  )
}