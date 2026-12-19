import { FlowerBed3D, Bench3D, Fountain3D, Tree3D } from './CampusEnvironment3D'

export function PlacedProp3D({ type, position }) {
  switch (type) {
    case 'tree':
      return <Tree3D position={position} />
    case 'garden':
      return <FlowerBed3D position={position} />
    case 'fountain':
      return <Fountain3D position={position} />
    case 'bench':
      return <Bench3D position={position} />
    default:
      return (
        <mesh position={[position[0], 0.25, position[2]]}>
          <boxGeometry args={[0.8, 0.5, 0.8]} />
          <meshStandardMaterial color="#e8f0fe" />
        </mesh>
      )
  }
}