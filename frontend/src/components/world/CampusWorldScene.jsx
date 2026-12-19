import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { CAMPUS_STRUCTURES, DEPT_SLOTS, ENV_SCATTER } from '../../data/campusLayout'
import { campusEnvMesh, CampusDiamondGround, CampusStructureBuilding, GdgCentralMark, PlacedObject } from './WorldMeshes'
import { DevuCharacter } from './DevuCharacter'
import { IsometricCampusBuilding } from './IsometricCampusBuilding'

export function CampusWorldScene({
  departments = [],
  placements = [],
  celebratingIds = [],
  interactive = true,
  onSelect,
  onShopClick,
  highlightHomeDept = null,
}) {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(14, 13, 14)
    camera.lookAt(0, 0.5, 0)
  }, [camera])

  const hoursByDept = Object.fromEntries(departments.map((d) => [d.id, d.hours ?? 0]))

  const pick = (payload) => {
    if (!interactive) return
    onSelect?.(payload)
  }

  return (
    <>
      <CampusDiamondGround />
      <GdgCentralMark />

      {ENV_SCATTER.map((item, i) => (
        <group
          key={`env-${i}`}
          position={item.position}
          scale={item.scale ?? 1}
          onClick={(e) => {
            if (!interactive) return
            e.stopPropagation()
            pick({
              kind: 'env',
              id: `env-${i}`,
              name: item.kind.replace('-', ' '),
              kindLabel: item.kind,
            })
          }}
        >
          {campusEnvMesh(item.kind)}
        </group>
      ))}

      {CAMPUS_STRUCTURES.map((s) => (
        <group
          key={s.id}
          position={s.position}
          onClick={(e) => {
            if (!interactive) return
            e.stopPropagation()
            if (s.type === 'shop') onShopClick?.()
            pick({ kind: 'structure', id: s.id, name: s.name, purpose: s.purpose, structureType: s.type })
          }}
        >
          <CampusStructureBuilding type={s.type} accent={s.accent} />
        </group>
      ))}

      {departments.map((dept) => {
        const slot = DEPT_SLOTS[dept.id]
        if (!slot) return null
        return (
          <group key={dept.id}>
            <IsometricCampusBuilding
              departmentId={dept.id}
              hours={dept.hours ?? hoursByDept[dept.id] ?? 0}
              celebrating={celebratingIds.includes(dept.id)}
              position={slot.position}
              onClick={() => pick({ kind: 'building', ...dept })}
            />
            <DevuCharacter
              departmentId={dept.id}
              hours={dept.hours ?? 0}
              position={slot.devu}
              scale={dept.id === highlightHomeDept ? 1.05 : 0.95}
              onClick={() => pick({ kind: 'devu', id: dept.id, hours: dept.hours, name: `${dept.name} Devu`, accent: dept.accent })}
              interactive={interactive}
            />
          </group>
        )
      })}

      {placements.map((item) => (
        <group key={item.id} position={[item.x, 0, item.z]}>
          <PlacedObject type={item.type} position={[0, 0, 0]} />
        </group>
      ))}
    </>
  )
}