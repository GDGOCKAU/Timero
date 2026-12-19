import { Box, Stage, bands, leftBands, stone } from './geometry'

const glass = { left: '#1A56C4', right: '#4285F4', top: '#D2E3FC' }

export function TechBuilding({ locked, celebrating }) {
  return (
    <Stage locked={locked} celebrating={celebrating} accent="#4285F4" label="Tech building, a stepped glass tower with a code mark">
      <Box x={-36} y={-28} z={0} w={104} d={86} h={16} {...stone} />
      <Box x={-18} y={-12} z={16} w={70} d={58} h={108} {...glass} />
      {bands({ x: -18, y: -12, z: 16, w: 70, h: 108, rows: 6, color: 'rgba(255,255,255,0.72)' })}
      {leftBands({ x: -18, y: -12, z: 16, d: 58, h: 108, rows: 6, color: 'rgba(255,255,255,0.28)' })}
      <Box x={-4} y={2} z={124} w={42} d={34} h={34} left="#174EA6" right="#1A73E8" top="#8AB4F8" />
      {bands({ x: -4, y: 2, z: 124, w: 42, h: 34, rows: 2, color: 'rgba(255,255,255,0.8)' })}
      <Box x={12} y={14} z={158} w={6} d={6} h={30} left="#5F6368" right="#9AA0A6" top="#E8EAED" />
      <polygon points="218,52 222,44 226,52" fill="#EA4335" className="beacon" />
      <text className="facade-icon" x="168" y="168" fill="#ffffff" fontSize="20">{'</>'}</text>
    </Stage>
  )
}
