import { useMemo } from 'react'
import * as THREE from 'three'

export function CampusPlatform3D() {
  const diamondShape = useMemo(() => {
    const s = new THREE.Shape()
    const r = 10.5
    s.moveTo(0, r)
    s.lineTo(r, 0)
    s.lineTo(0, -r)
    s.lineTo(-r, 0)
    s.closePath()
    return s
  }, [])

  const plazaShape = useMemo(() => {
    const s = new THREE.Shape()
    s.absellipse(0, 0, 4.2, 3.2, 0, Math.PI * 2, false, 0)
    return s
  }, [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <extrudeGeometry args={[diamondShape, { depth: 0.35, bevelEnabled: false }]} />
        <meshStandardMaterial color="#d0d4d8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <shapeGeometry args={[diamondShape]} />
        <meshStandardMaterial color="#7ec96f" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <shapeGeometry args={[plazaShape]} />
        <meshStandardMaterial color="#e8dfcf" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}>
        <ringGeometry args={[1.4, 3.8, 32]} />
        <meshStandardMaterial color="#d9cdbb" />
      </mesh>
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((a, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, a]} position={[0, 0.029, 0]}>
          <planeGeometry args={[1.6, 14]} />
          <meshStandardMaterial color="#f0e6d6" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  )
}

export function GdgLogoPlaza3D() {
  return (
    <group position={[0, 0.15, 0]}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.35, 1.5, 0.2, 24]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {[
        [-0.4, '#4285F4'],
        [0.4, '#EA4335'],
        [-0.15, '#34A853'],
        [0.15, '#FBBC04'],
      ].map(([x, c], i) => (
        <mesh key={i} position={[x, 0.28, 0.35]} rotation={[0, i * 0.6, 0]} castShadow>
          <boxGeometry args={[0.45, 0.12, 0.08]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
    </group>
  )
}