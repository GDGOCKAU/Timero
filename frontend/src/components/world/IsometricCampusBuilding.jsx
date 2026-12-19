import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { departmentById } from '../../data/config'
import { buildingFloorsFromHours } from '../../state/worldLogic'

const SYMBOLS = { tech: 0, media: 1, pr: 2, cm: 3 }
const FLOOR_HEIGHT = 0.52
const BASE_HEIGHT = 1.05

function WindowBand({ y, color, width, depth }) {
  return (
    <group position={[0, y, depth * 0.38]}>
      <mesh castShadow>
        <boxGeometry args={[width * 0.82, 0.1, 0.06]} />
        <meshStandardMaterial color="#dff0ff" emissive={color} emissiveIntensity={0.08} />
      </mesh>
      <mesh position={[-width * 0.28, 0, 0]}>
        <boxGeometry args={[width * 0.2, 0.14, 0.04]} />
        <meshStandardMaterial color="#e8f4ff" />
      </mesh>
      <mesh position={[width * 0.28, 0, 0]}>
        <boxGeometry args={[width * 0.2, 0.14, 0.04]} />
        <meshStandardMaterial color="#e8f4ff" />
      </mesh>
    </group>
  )
}

function ExtraStory({ index, color, pale, celebrating }) {
  const ref = useRef()
  const y = BASE_HEIGHT + index * FLOOR_HEIGHT

  useFrame(() => {
    if (!ref.current || !celebrating) return
    ref.current.scale.y = THREE.MathUtils.lerp(ref.current.scale.y, 1, 0.1)
  })

  return (
    <group ref={ref} scale={celebrating ? [1, 0.15, 1] : [1, 1, 1]}>
      <mesh position={[0, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, FLOOR_HEIGHT * 0.9, 1.35]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.35, y, 0.2]} castShadow>
        <boxGeometry args={[0.5, FLOOR_HEIGHT * 0.85, 0.08]} />
        <meshStandardMaterial color={color} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0.4, y, -0.15]} castShadow>
        <boxGeometry args={[0.55, FLOOR_HEIGHT * 0.85, 0.1]} />
        <meshStandardMaterial color={color} transparent opacity={0.28} />
      </mesh>
      <WindowBand y={y - 0.05} color={color} width={1.5} depth={1.2} />
      <mesh position={[0, y + FLOOR_HEIGHT * 0.48, 0]} castShadow>
        <boxGeometry args={[1.72, 0.08, 1.38]} />
        <meshStandardMaterial color={pale} />
      </mesh>
    </group>
  )
}

export function IsometricCampusBuilding({ departmentId, hours, celebrating, onClick, position }) {
  const dept = departmentById(departmentId)
  const floors = buildingFloorsFromHours(hours)
  const extra = Math.max(0, floors - 1)
  const color = dept?.accent ?? '#4285F4'
  const pale = new THREE.Color(color).clone().multiplyScalar(0.55)

  return (
    <group position={position} onClick={(e) => (e.stopPropagation(), onClick?.(departmentId))}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <circleGeometry args={[1.85, 32]} />
        <meshStandardMaterial color="#e8f0e8" />
      </mesh>
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.05, 0.14, 1.62]} />
        <meshStandardMaterial color="#f8f7ed" />
      </mesh>
      <mesh position={[0, BASE_HEIGHT * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, BASE_HEIGHT, 1.38]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.38, BASE_HEIGHT * 0.52, 0.15]}>
        <boxGeometry args={[0.55, BASE_HEIGHT * 0.92, 0.1]} />
        <meshStandardMaterial color={color} transparent opacity={0.32} />
      </mesh>
      <mesh position={[0.42, BASE_HEIGHT * 0.52, -0.12]}>
        <boxGeometry args={[0.58, BASE_HEIGHT * 0.92, 0.12]} />
        <meshStandardMaterial color={color} transparent opacity={0.4} />
      </mesh>
      {[0.25, 0.55, 0.85].map((ratio) => (
        <WindowBand key={ratio} y={BASE_HEIGHT * ratio} color={color} width={1.5} depth={1.2} />
      ))}
      <mesh position={[0, BASE_HEIGHT + 0.08, 0]} castShadow>
        <boxGeometry args={[1.15, 0.18, 0.92]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, BASE_HEIGHT + 0.22, 0.42]}>
        <boxGeometry args={[0.45, 0.45, 0.06]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {Array.from({ length: extra }).map((_, i) => (
        <ExtraStory key={i} index={i} color={color} pale={pale} celebrating={celebrating && i === extra - 1} />
      ))}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, SYMBOLS[departmentId] ?? 0]}>
        <ringGeometry args={[1.7, 1.95, 4]} />
        <meshStandardMaterial color={color} transparent opacity={0.12} />
      </mesh>
    </group>
  )
}