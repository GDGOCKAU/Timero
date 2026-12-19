import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { departmentById } from '../../data/config'
import { buildingFloorsFromHours } from '../../state/worldLogic'

const FLOOR_H = 0.58
const BASE_H = 1.15

function WindowRow({ y, color, lit }) {
  return (
    <group position={[0, y, 0.66]}>
      {[-0.45, 0, 0.45].map((x) => (
        <mesh key={x} position={[x, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.28, 0.05]} />
          <meshStandardMaterial color={lit ? '#dff0ff' : '#c8cdd2'} emissive={lit ? (typeof color === 'string' ? color : '#4285F4') : '#000000'} emissiveIntensity={lit ? 0.12 : 0} />
        </mesh>
      ))}
    </group>
  )
}

function ExtraFloor({ index, color, lit, celebrating }) {
  const ref = useRef()
  const y = BASE_H + index * FLOOR_H

  useFrame(() => {
    if (!ref.current || !celebrating) return
    ref.current.scale.y = THREE.MathUtils.lerp(ref.current.scale.y, 1, 0.09)
  })

  return (
    <group ref={ref} scale={celebrating ? [1, 0.12, 1] : [1, 1, 1]}>
      <mesh position={[0, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, FLOOR_H * 0.92, 1.45]} />
        <meshStandardMaterial color="#fefefe" />
      </mesh>
      <mesh position={[-0.5, y, 0.12]}>
        <boxGeometry args={[0.55, FLOOR_H * 0.88, 0.08]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.45 : 0.15} />
      </mesh>
      <mesh position={[0.5, y, -0.1]}>
        <boxGeometry args={[0.55, FLOOR_H * 0.88, 0.1]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.35 : 0.12} />
      </mesh>
      <WindowRow y={y - 0.05} color={color} lit={lit} />
      <mesh position={[0, y + FLOOR_H * 0.48, 0]}>
        <boxGeometry args={[1.9, 0.08, 1.5]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.5 : 0.2} />
      </mesh>
    </group>
  )
}

export function DepartmentBuilding3D({
  departmentId,
  hours,
  targetHours,
  celebrating,
  onClick,
  position,
}) {
  const ref = useRef()
  const dept = departmentById(departmentId)
  const unlocked = hours >= targetHours
  const unlockMix = Math.min(1, hours / Math.max(1, targetHours))
  const floors = buildingFloorsFromHours(hours)
  const extra = Math.max(0, floors - 1)

  const { wall, trim, roof } = useMemo(() => {
    const grey = new THREE.Color('#b4b8be')
    const accent = new THREE.Color(dept?.accent ?? '#4285F4')
    const wallColor = grey.clone().lerp(accent, unlocked ? 0.85 + unlockMix * 0.15 : unlockMix * 0.25)
    return {
      wall: wallColor,
      trim: unlocked ? accent : grey,
      roof: unlocked ? accent.clone().multiplyScalar(0.85) : grey.clone().multiplyScalar(0.9),
    }
  }, [dept?.accent, hours, targetHours, unlockMix, unlocked])

  useFrame((state) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.01
  })

  const lit = unlocked

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(departmentId)
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[1.45, 24]} />
        <meshStandardMaterial color="#e2ebe2" />
      </mesh>
      <mesh position={[0, BASE_H * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, BASE_H, 1.5]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      <mesh position={[-0.52, BASE_H * 0.52, 0.14]}>
        <boxGeometry args={[0.58, BASE_H * 0.9, 0.1]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[0.52, BASE_H * 0.52, -0.12]}>
        <boxGeometry args={[0.58, BASE_H * 0.9, 0.12]} />
        <meshStandardMaterial color={wall} transparent opacity={0.9} />
      </mesh>
      <WindowRow y={0.35} color={dept?.accent} lit={lit} />
      <WindowRow y={0.75} color={dept?.accent} lit={lit} />
      <mesh position={[0, 0.22, 0.68]} castShadow>
        <boxGeometry args={[0.55, 0.65, 0.08]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, BASE_H + 0.12, 0.1]} castShadow>
        <boxGeometry args={[1.35, 0.22, 1.05]} />
        <meshStandardMaterial color={roof} />
      </mesh>
      {Array.from({ length: extra }).map((_, i) => (
        <ExtraFloor key={i} index={i} color={dept?.accent ?? '#4285F4'} lit={lit} celebrating={celebrating && i === extra - 1} />
      ))}
      <Text position={[0, BASE_H + extra * FLOOR_H + 0.55, 0.75]} fontSize={0.22} color={unlocked ? '#ffffff' : '#9aa0a6'} anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#00000040">
        {dept?.name?.split(' ')[0] ?? departmentId}
      </Text>
    </group>
  )
}