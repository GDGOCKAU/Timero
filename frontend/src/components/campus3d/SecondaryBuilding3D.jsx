import { Text } from '@react-three/drei'

export function SecondaryBuilding3D({ type, position, onClick }) {
  const isShop = type === 'shop'

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(type)
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      {type === 'library' && (
        <>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 1.1, 1.6]} />
            <meshStandardMaterial color="#f5efe6" />
          </mesh>
          <mesh position={[0, 1.25, 0]} castShadow>
            <sphereGeometry args={[0.75, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#8ab4f8" transparent opacity={0.85} />
          </mesh>
          <Text position={[0, 0.35, 0.85]} fontSize={0.2} color="#5f6368" anchorX="center">
            Library
          </Text>
        </>
      )}
      {type === 'shop' && (
        <>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[2, 1, 1.5]} />
            <meshStandardMaterial color="#fff8f0" />
          </mesh>
          <mesh position={[0, 1.05, 0.2]} castShadow>
            <boxGeometry args={[2.2, 0.15, 1.7]} />
            <meshStandardMaterial color="#ea4335" />
          </mesh>
          {[-0.8, -0.4, 0, 0.4, 0.8].map((x) => (
            <mesh key={x} position={[x, 1.05, 0.95]}>
              <boxGeometry args={[0.35, 0.12, 0.04]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          ))}
          <Text position={[0, 0.4, 0.82]} fontSize={0.22} color="#202124" anchorX="center">
            Shop
          </Text>
        </>
      )}
      {type === 'cafe' && (
        <>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[1.6, 0.85, 1.2]} />
            <meshStandardMaterial color="#fef7e0" />
          </mesh>
          <mesh position={[0, 0.98, 0.35]} castShadow>
            <boxGeometry args={[1.8, 0.1, 1.4]} />
            <meshStandardMaterial color="#ea4335" />
          </mesh>
          <mesh position={[0.9, 0.2, 0.8]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.06, 12]} />
            <meshStandardMaterial color="#c6a27a" />
          </mesh>
        </>
      )}
      {type === 'lounge' && (
        <>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[1.9, 1.1, 1.4]} />
            <meshStandardMaterial color="#e8f0fe" />
          </mesh>
          <mesh position={[0, 0.35, 0.58]}>
            <boxGeometry args={[1.5, 0.5, 0.06]} />
            <meshStandardMaterial color="#aecbfa" transparent opacity={0.75} />
          </mesh>
          <Text position={[0, 1.15, 0.75]} fontSize={0.16} color="#1a73e8" anchorX="center">
            Lounge
          </Text>
        </>
      )}
      {isShop ? null : null}
    </group>
  )
}