import { Box, Stage, bands, stone } from './geometry'

const glass = { left: '#137333', right: '#34A853', top: '#CEEAD6' }

export function CMBuilding({ locked, celebrating }) {
  return (
    <Stage locked={locked} celebrating={celebrating} accent="#34A853" label="CM Experience building, a welcoming hall with a heart and open wings">
      <Box x={-78} y={-8} z={0} w={42} d={48} h={46} {...stone} />
      <Box x={46} y={-8} z={0} w={42} d={48} h={46} {...stone} />
      <Box x={-28} y={-18} z={0} w={64} d={64} h={86} {...glass} />
      {bands({ x: -28, y: -18, z: 18, w: 64, h: 52, rows: 3, color: 'rgba(255,255,255,0.7)' })}
      <Box x={-36} y={-26} z={86} w={80} d={78} h={12} left="#188038" right="#34A853" top="#E6F4EA" />
      <polygon
        points="168,196 184,196 184,214 176,206 168,214"
        fill="#FCE8E6"
      />
      <path
        d="M196 118c0 0 8-10 16-4 8 6 8 16 0 24l-16 14-16-14c-8-8-8-18 0-24 8-6 16 4 16 4z"
        fill="#EA4335"
      />
      <polygon points="232,168 248,168 240,188" fill="#FFF4D2" className="glow" />
      <Box x={-8} y={-20} z={0} w={22} d={6} h={28} left="#0D652D" right="#FFF8E8" top="#FFF4D2" />
    </Stage>
  )
}
