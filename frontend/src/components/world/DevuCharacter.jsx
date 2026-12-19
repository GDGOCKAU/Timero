import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { departmentById } from '../../data/config'
import { DEVU_COMPLETE_HOURS } from '../../data/worldObjects'
import { devuColorMix, devuStageFromHours } from '../../state/worldLogic'

const ANTENNA = [
  { color: '#4285F4', offset: [-0.18, 0.32, 0.08], rot: 0.25 },
  { color: '#EA4335', offset: [0.18, 0.32, 0.08], rot: -0.25 },
  { color: '#34A853', offset: [-0.1, 0.34, -0.12], rot: 0.1 },
  { color: '#FBBC04', offset: [0.1, 0.34, -0.12], rot: -0.1 },
]

export function DevuCharacter({
  departmentId,
  hours = 0,
  position = [0, 0, 0],
  scale = 1,
  onClick,
  interactive = true,
  wave = true,
}) {
  const group = useRef()
  const body = useRef()
  const leftArm = useRef()
  const rightArm = useRef()
  const leftEye = useRef()
  const rightEye = useRef()
  const blinkRef = useRef(0)

  const dept = departmentById(departmentId)
  const accent = dept?.accent ?? '#4285F4'
  const stage = devuStageFromHours(hours)
  const colorMix = devuColorMix(hours)
  const complete = hours >= DEVU_COMPLETE_HOURS

  const outfitColor = useMemo(() => {
    const grey = new THREE.Color('#b0b3b8')
    const color = new THREE.Color(accent)
    return grey.clone().lerp(color, colorMix)
  }, [accent, colorMix])

  const bodyVisible = stage > 0
  const heightScale = 0.55 + stage * 0.09

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (body.current && bodyVisible) {
      const breath = 1 + Math.sin(t * 2.2) * 0.025
      body.current.scale.y = THREE.MathUtils.lerp(body.current.scale.y, breath * heightScale, 0.12)
    }
    if (group.current && bodyVisible) {
      group.current.position.y = Math.sin(t * 1.35) * 0.02
    }
    if (wave && leftArm.current && stage >= 2) {
      leftArm.current.rotation.z = 0.25 + Math.sin(t * 1.8) * 0.12
    }
    if (wave && rightArm.current && complete) {
      rightArm.current.rotation.z = -0.35 + Math.max(0, Math.sin(t * 0.9)) * 0.55
    }
    blinkRef.current += state.clock.getDelta()
    const blink = blinkRef.current % 4.2 > 3.95 ? 0.15 : 1
    if (leftEye.current) leftEye.current.scale.y = blink
    if (rightEye.current) rightEye.current.scale.y = blink
  })

  if (stage === 0) {
    return (
      <group position={position} onClick={interactive ? (e) => (e.stopPropagation(), onClick?.()) : undefined}>
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <boxGeometry args={[1.4, 0.22, 1.4]} />
          <meshStandardMaterial color="#dadce0" />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 0.08, 10]} />
          <meshStandardMaterial color="#9aa0a6" />
        </mesh>
      </group>
    )
  }

  const alpha = 0.35 + colorMix * 0.65

  return (
    <group
      ref={group}
      position={position}
      scale={scale}
      onClick={interactive ? (e) => (e.stopPropagation(), onClick?.()) : undefined}
    >
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.55, 20]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.2} />
      </mesh>

      <group ref={body} scale={[1, heightScale, 1]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.24, 0.38, 8, 16]} />
          <meshStandardMaterial color={outfitColor} transparent opacity={alpha} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <sphereGeometry args={[0.3, 24, 24]} />
          <meshStandardMaterial color="#f8f9fa" />
        </mesh>
        <mesh ref={leftEye} position={[-0.1, 0.82, 0.24]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#202124" />
        </mesh>
        <mesh ref={rightEye} position={[0.1, 0.82, 0.24]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#202124" />
        </mesh>
        <mesh position={[0, 0.74, 0.26]}>
          <boxGeometry args={[0.1, 0.02, 0.02]} />
          <meshStandardMaterial color="#5f6368" />
        </mesh>

        {ANTENNA.map((a, i) => (
          <group key={i} position={a.offset} rotation={[a.rot, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.025, 0.04, 0.22, 8]} />
              <meshStandardMaterial color={complete ? a.color : '#c4c7c5'} emissive={complete ? a.color : '#000'} emissiveIntensity={complete ? 0.15 : 0} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial color={complete ? a.color : '#d2d5d7'} />
            </mesh>
          </group>
        ))}

        <mesh ref={leftArm} position={[-0.34, 0.5, 0]} rotation={[0, 0, 0.25]}>
          <capsuleGeometry args={[0.07, 0.28, 6, 10]} />
          <meshStandardMaterial color="#f1f3f4" />
        </mesh>
        <mesh ref={rightArm} position={[0.34, 0.5, 0]} rotation={[0, 0, -0.25]}>
          <capsuleGeometry args={[0.07, 0.28, 6, 10]} />
          <meshStandardMaterial color="#f1f3f4" />
        </mesh>
        <mesh position={[-0.18, 0.12, 0.08]}>
          <capsuleGeometry args={[0.08, 0.35, 6, 10]} />
          <meshStandardMaterial color="#5f6368" />
        </mesh>
        <mesh position={[0.18, 0.12, 0.08]}>
          <capsuleGeometry args={[0.08, 0.35, 6, 10]} />
          <meshStandardMaterial color="#5f6368" />
        </mesh>
        <mesh position={[-0.18, 0.02, 0.14]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.22, 0.08, 0.34]} />
          <meshStandardMaterial color="#3c4043" />
        </mesh>
        <mesh position={[0.18, 0.02, 0.14]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.22, 0.08, 0.34]} />
          <meshStandardMaterial color="#3c4043" />
        </mesh>
      </group>
    </group>
  )
}