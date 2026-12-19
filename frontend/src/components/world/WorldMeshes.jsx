import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export function AnimatedTree({ position = [0, 0, 0], scale = 1, variant = 'md' }) {
  const ref = useRef()
  const heights = { sm: 0.75, md: 1, lg: 1.35 }
  const h = heights[variant] ?? 1

  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * 0.04
  })

  return (
    <group ref={ref} position={position} scale={scale * h}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 0.7, 8]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
      <mesh position={[0, 1.1, 0]} castShadow>
        <coneGeometry args={[0.45, 1.1, 10]} />
        <meshStandardMaterial color="#45a85a" />
      </mesh>
      <mesh position={[0.28, 1.35, 0.12]} castShadow>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshStandardMaterial color="#65bd68" />
      </mesh>
    </group>
  )
}

export function BushMesh({ scale = 1 }) {
  return (
    <group scale={scale}>
      <mesh position={[-0.12, 0.1, 0]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial color="#57b768" />
      </mesh>
      <mesh position={[0.1, 0.12, 0]}>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial color="#3d9f55" />
      </mesh>
    </group>
  )
}

export function Fountain({ position = [0, 0, 0] }) {
  const water = useRef()
  useFrame((state) => {
    if (water.current) water.current.position.y = 0.55 + Math.sin(state.clock.elapsedTime * 3) * 0.06
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.1, 1.25, 0.4, 16]} />
        <meshStandardMaterial color="#d8dce0" />
      </mesh>
      <mesh ref={water} position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.35, 12, 12]} />
        <meshStandardMaterial color="#8ab4f8" transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[0.2, 0.25, 0.55, 8]} />
        <meshStandardMaterial color="#9aa0a6" />
      </mesh>
    </group>
  )
}

export function Bench({ position = [0, 0, 0] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[1.4, 0.12, 0.45]} />
        <meshStandardMaterial color="#c6a27a" />
      </mesh>
      <mesh position={[-0.55, 0.15, 0]}>
        <boxGeometry args={[0.12, 0.35, 0.4]} />
        <meshStandardMaterial color="#9aa0a6" />
      </mesh>
      <mesh position={[0.55, 0.15, 0]}>
        <boxGeometry args={[0.12, 0.35, 0.4]} />
        <meshStandardMaterial color="#9aa0a6" />
      </mesh>
    </group>
  )
}

export function StreetLamp({ position = [0, 0, 0] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 2.4, 8]} />
        <meshStandardMaterial color="#5f6368" />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#fff8e1" emissive="#f9ab00" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

export function FlowerGardenMesh() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[0.55, 16]} />
        <meshStandardMaterial color="#7bc66b" />
      </mesh>
      {['#ea4335', '#fbbc04', '#34a853', '#4285f4'].map((c, i) => (
        <mesh key={i} position={[-0.3 + i * 0.22, 0.12, (i % 2) * 0.1]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
    </group>
  )
}

export function PondMesh() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[0.85, 24]} />
        <meshStandardMaterial color="#7ab8f5" transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.85, 1.05, 24]} />
        <meshStandardMaterial color="#9aa0a6" />
      </mesh>
    </group>
  )
}

export function RockCluster() {
  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#9aa0a6" />
      </mesh>
      <mesh position={[0.25, 0.08, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#bdc1c6" />
      </mesh>
    </group>
  )
}

export function OutdoorSeating() {
  return (
    <group>
      <Bench position={[0, 0, 0]} />
      <Bench position={[1.2, 0, 0.35]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.55, 0.01, 0.2]} receiveShadow>
        <circleGeometry args={[1.1, 16]} />
        <meshStandardMaterial color="#e8dfcf" />
      </mesh>
    </group>
  )
}

export function campusEnvMesh(kind) {
  switch (kind) {
    case 'tree-lg':
      return <AnimatedTree variant="lg" />
    case 'tree-md':
      return <AnimatedTree variant="md" />
    case 'tree-sm':
      return <AnimatedTree variant="sm" />
    case 'bush':
      return <BushMesh />
    case 'garden':
      return <FlowerGardenMesh />
    case 'fountain':
      return <Fountain />
    case 'bench':
      return <Bench />
    case 'lamp':
      return <StreetLamp />
    case 'pond':
      return <PondMesh />
    case 'rocks':
      return <RockCluster />
    case 'seating':
      return <OutdoorSeating />
    default:
      return <BushMesh />
  }
}

export function CampusStructureBuilding({ type, accent }) {
  const shop = type === 'shop'
  const h = shop ? 1.35 : 1.05
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[shop ? 1.85 : 1.55, 0.12, shop ? 1.45 : 1.25]} />
        <meshStandardMaterial color="#f8f7ed" />
      </mesh>
      <mesh position={[0, h * 0.5 + 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[shop ? 1.7 : 1.4, h, shop ? 1.35 : 1.15]} />
        <meshStandardMaterial color={shop ? '#e8f0fe' : '#ffffff'} />
      </mesh>
      <mesh position={[0, h + 0.22, 0]} castShadow>
        <coneGeometry args={[shop ? 1.15 : 0.95, 0.35, 4]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      {shop ? (
        <mesh position={[0, h * 0.55 + 0.12, 0.62]}>
          <boxGeometry args={[1.1, 0.35, 0.06]} />
          <meshStandardMaterial color="#4285F4" emissive="#174ea6" emissiveIntensity={0.25} />
        </mesh>
      ) : null}
    </group>
  )
}

export function PlacedObject({ type, position }) {
  switch (type) {
    case 'tree':
      return <AnimatedTree position={position} />
    case 'fountain':
      return <Fountain position={position} />
    case 'bench':
      return <Bench position={position} />
    case 'lamp':
    case 'streetlight':
      return <StreetLamp position={position} />
    case 'garden':
      return (
        <group position={position}>
          <FlowerGardenMesh />
        </group>
      )
    case 'house':
      return <CampusStructureBuilding type="lounge" accent="#4285F4" />
    case 'library':
      return <CampusStructureBuilding type="library" accent="#9aa0a6" />
    case 'tower':
    case 'landmark':
      return <CampusStructureBuilding type="innovation" accent="#34a853" />
    default:
      return <Bench position={position} />
  }
}

export function CampusDiamondGround() {
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 9.2)
    s.lineTo(9.2, 0)
    s.lineTo(0, -9.2)
    s.lineTo(-9.2, 0)
    s.closePath()
    return s
  }, [])

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#bfc3c3" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#8ed16f" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.2, 5.2, 4]} />
        <meshStandardMaterial color="#e8dfcf" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]}>
        <planeGeometry args={[1.8, 9]} />
        <meshStandardMaterial color="#f5efe2" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.032, 0]}>
        <planeGeometry args={[1.8, 9]} />
        <meshStandardMaterial color="#f5efe2" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.033, 0]}>
        <planeGeometry args={[1.4, 10.5]} />
        <meshStandardMaterial color="#efe6d6" transparent opacity={0.65} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 4]} position={[0, 0.033, 0]}>
        <planeGeometry args={[1.4, 10.5]} />
        <meshStandardMaterial color="#efe6d6" transparent opacity={0.65} />
      </mesh>
    </>
  )
}

export function GdgCentralMark() {
  return (
    <group position={[0, 0.2, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.4, 0.25, 20]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.35, 0.75, 0.35]} rotation={[0, 0.5, 0]}>
        <boxGeometry args={[0.5, 0.2, 0.12]} />
        <meshStandardMaterial color="#4285F4" />
      </mesh>
      <mesh position={[0.35, 0.75, 0.35]} rotation={[0, -0.5, 0]}>
        <boxGeometry args={[0.5, 0.2, 0.12]} />
        <meshStandardMaterial color="#EA4335" />
      </mesh>
      <mesh position={[-0.35, 0.75, -0.35]}>
        <boxGeometry args={[0.5, 0.2, 0.12]} />
        <meshStandardMaterial color="#34A853" />
      </mesh>
      <mesh position={[0.35, 0.75, -0.35]}>
        <boxGeometry args={[0.5, 0.2, 0.12]} />
        <meshStandardMaterial color="#FBBC04" />
      </mesh>
    </group>
  )
}

/** @deprecated use CampusDiamondGround */
export function CampusGround() {
  return <CampusDiamondGround />
}