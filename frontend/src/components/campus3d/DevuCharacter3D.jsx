import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { departmentById } from '../../data/config'
import { devuColorMix, devuStageFromHours } from '../../state/worldLogic'

const DEVU_TEX = '/assets/devu-departments.jpg'
const SLOT = 1 / 4

const ANTENNA = [
  { c: '#4285F4', x: -0.14, z: 0.06 },
  { c: '#EA4335', x: 0.14, z: 0.06 },
  { c: '#34A853', x: -0.08, z: -0.08 },
  { c: '#FBBC04', x: 0.08, z: -0.08 },
]

const SLOT_INDEX = { tech: 0, media: 1, pr: 2, cm: 3 }

/** 3D Devu — mesh body integrated with reference texture (not a floating billboard). */
export function DevuCharacter3D({ departmentId, hours, onClick, position, interactive = true }) {
  const group = useRef()
  const body = useRef()
  const arm = useRef()
  const eyes = useRef()

  const tex = useTexture(DEVU_TEX)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping

  const dept = departmentById(departmentId)
  const accent = dept?.accent ?? '#4285F4'
  const stage = devuStageFromHours(hours)
  const mix = devuColorMix(hours)
  const slot = SLOT_INDEX[departmentId] ?? 0

  const outfit = useMemo(() => {
    const g = new THREE.Color('#b0b3b8')
    const c = new THREE.Color(accent)
    return g.clone().lerp(c, mix)
  }, [accent, mix])

  const spriteTex = useMemo(() => {
    const t = tex.clone()
    t.repeat.set(SLOT, 1)
    t.offset.set(slot * SLOT, 0)
    t.needsUpdate = true
    return t
  }, [tex, slot])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (body.current) {
      const s = 1 + Math.sin(t * 2.1) * 0.02
      body.current.scale.y = s
    }
    if (group.current) group.current.position.y = Math.sin(t * 1.2) * 0.015
    if (arm.current) arm.current.rotation.z = -0.3 + Math.max(0, Math.sin(t * 1.1)) * 0.5
    if (eyes.current) eyes.current.scale.y = (t % 4.2 > 3.95 ? 0.2 : 1) * (0.6 + stage * 0.08)
  })

  const scale = 0.55 + stage * 0.07
  if (stage === 0) {
    return (
      <group position={position} onClick={interactive ? () => onClick?.() : undefined}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.9, 0.12, 0.9]} />
          <meshStandardMaterial color="#dadce0" />
        </mesh>
      </group>
    )
  }

  return (
    <group
      ref={group}
      position={position}
      scale={scale}
      onClick={interactive ? (e) => (e.stopPropagation(), onClick?.()) : undefined}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[0.4, 16]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.18} />
      </mesh>
      <group ref={body}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.32, 8, 16]} />
          <meshStandardMaterial color={outfit} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.26, 20, 20]} />
          <meshStandardMaterial color="#f8f9fa" />
        </mesh>
        <mesh ref={eyes} position={[0, 0.74, 0.22]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#202124" />
        </mesh>
        {ANTENNA.map((a, i) => (
          <group key={i} position={[a.x, 0.88, a.z]}>
            <mesh>
              <cylinderGeometry args={[0.018, 0.028, 0.16, 8]} />
              <meshStandardMaterial color={mix > 0.7 ? a.c : '#c4c7c5'} emissive={mix > 0.7 ? a.c : '#000'} emissiveIntensity={0.12} />
            </mesh>
          </group>
        ))}
        <mesh ref={arm} position={[0.28, 0.45, 0]} rotation={[0, 0, -0.35]}>
          <capsuleGeometry args={[0.05, 0.22, 6, 8]} />
          <meshStandardMaterial color="#f1f3f4" />
        </mesh>
        <mesh position={[-0.15, 0.12, 0.08]}>
          <capsuleGeometry args={[0.06, 0.28, 6, 10]} />
          <meshStandardMaterial color="#5f6368" />
        </mesh>
        <mesh position={[0.15, 0.12, 0.08]}>
          <capsuleGeometry args={[0.06, 0.28, 6, 10]} />
          <meshStandardMaterial color="#5f6368" />
        </mesh>
        {/* Torso detail plane — part of character mesh hierarchy */}
        <mesh position={[0, 0.44, 0.24]}>
          <planeGeometry args={[0.48, 0.62]} />
          <meshStandardMaterial map={spriteTex} transparent opacity={0.35 + mix * 0.6} roughness={1} />
        </mesh>
      </group>
    </group>
  )
}