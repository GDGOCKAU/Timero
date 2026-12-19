import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

export function Tree3D({ position, scale = 1, large = false }) {
  const ref = useRef()
  useFrame((s) => {
    if (ref.current) ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.7 + position[0]) * 0.03
  })
  const h = large ? 1.35 : 1
  return (
    <group position={position} scale={scale * h} ref={ref}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 0.55, 8]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial color="#45a85a" />
      </mesh>
      <mesh position={[0.2, 1.1, 0.15]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshStandardMaterial color="#65bd68" />
      </mesh>
    </group>
  )
}

export function Fountain3D({ position }) {
  const water = useRef()
  useFrame((s) => {
    if (water.current) water.current.position.y = 0.5 + Math.sin(s.clock.elapsedTime * 2.5) * 0.05
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.9, 1.05, 0.35, 16]} />
        <meshStandardMaterial color="#d8dce0" />
      </mesh>
      <mesh ref={water} position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshStandardMaterial color="#8ab4f8" transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

export function Playground3D({ position }) {
  return (
    <group position={position}>
      <mesh position={[-0.35, 0.35, 0]}>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#5f6368" />
      </mesh>
      <mesh position={[0.35, 0.35, 0]}>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#5f6368" />
      </mesh>
      <mesh position={[0, 0.55, 0.25]}>
        <boxGeometry args={[0.9, 0.06, 0.15]} />
        <meshStandardMaterial color="#4285F4" />
      </mesh>
      <mesh position={[0.55, 0.2, 0.4]} rotation={[0, 0, -0.45]}>
        <boxGeometry args={[1.1, 0.12, 0.5]} />
        <meshStandardMaterial color="#EA4335" />
      </mesh>
    </group>
  )
}

export function PondBridge3D({ position }) {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[1.2, 24]} />
        <meshStandardMaterial color="#7ab8f5" transparent opacity={0.88} />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[2, 0.12, 0.55]} />
        <meshStandardMaterial color="#c6a27a" />
      </mesh>
      <mesh position={[-0.75, 0.28, 0]}>
        <torusGeometry args={[0.35, 0.04, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
      <mesh position={[0.75, 0.28, 0]} rotation={[0, Math.PI, 0]}>
        <torusGeometry args={[0.35, 0.04, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#8B5A2B" />
      </mesh>
    </group>
  )
}

export function Pergola3D({ position }) {
  return (
    <group position={position}>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.55, -0.4]}>
          <boxGeometry args={[0.1, 1.1, 0.1]} />
          <meshStandardMaterial color="#8B5A2B" />
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[1.4, 0.08, 1]} />
        <meshStandardMaterial color="#c6a27a" />
      </mesh>
    </group>
  )
}

export function Bench3D({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[1.1, 0.08, 0.35]} />
        <meshStandardMaterial color="#c6a27a" />
      </mesh>
    </group>
  )
}

export function Streetlight3D({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 1.8, 8]} />
        <meshStandardMaterial color="#3c4043" />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#fff8e1" emissive="#f9ab00" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

export function FlowerBed3D({ position }) {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.55, 12]} />
        <meshStandardMaterial color="#7bc66b" />
      </mesh>
      {['#ea4335', '#fbbc04', '#a142f4'].map((c, i) => (
        <mesh key={i} position={[-0.25 + i * 0.25, 0.1, 0]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
    </group>
  )
}