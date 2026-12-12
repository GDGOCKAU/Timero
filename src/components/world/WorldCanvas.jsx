import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei'
import { Suspense } from 'react'
import { useTheme } from '../../state/ThemeProvider'

export function WorldCanvas({ children, className = '' }) {
  const { isDark } = useTheme()
  return (
    <div className={`world-canvas-wrap card ${className}`}>
      <Canvas shadows dpr={[1, 1.8]}>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[11.5, 13.5, 11.5]} fov={38} />
          <ambientLight intensity={isDark ? 0.35 : 0.55} />
          <directionalLight castShadow position={[8, 14, 6]} intensity={isDark ? 0.85 : 1.15} shadow-mapSize={[1024, 1024]} />
          <hemisphereLight args={['#c8e6ff', '#355c2a', 0.35]} />
          {isDark ? <Stars radius={80} depth={40} count={400} factor={4} fade speed={0.4} /> : null}
          {children}
          <OrbitControls
            enablePan
            enableZoom
            maxPolarAngle={Math.PI / 2.2}
            minDistance={6}
            maxDistance={28}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}