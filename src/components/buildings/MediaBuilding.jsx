import { Box, Stage, bands, leftBands, stone } from './geometry'

const glass = { left: '#C5221F', right: '#EA4335', top: '#F6AEA9' }

export function MediaBuilding({ locked, celebrating }) {
  return (
    <Stage locked={locked} celebrating={celebrating} accent="#EA4335" label="Media and Marketing building, a studio with a screen and camera">
      <Box x={-62} y={-24} z={0} w={150} d={78} h={16} {...stone} />
      <Box x={-48} y={-10} z={16} w={108} d={52} h={58} {...glass} />
      {bands({ x: -48, y: -10, z: 16, w: 108, h: 58, rows: 3, color: 'rgba(255,255,255,0.62)' })}
      {leftBands({ x: -48, y: -10, z: 16, d: 52, h: 58, rows: 3, color: 'rgba(255,255,255,0.25)' })}
      <Box x={-20} y={-34} z={46} w={62} d={8} h={46} left="#7A1C18" right="#FCE8E6" top="#FFFFFF" />
      <polygon points="176,118 196,128 176,138" fill="#EA4335" />
      <Box x={62} y={-4} z={74} w={30} d={22} h={16} left="#3C4043" right="#5F6368" top="#202124" />
      <Box x={84} y={2} z={77} w={16} d={14} h={10} left="#174EA6" right="#8AB4F8" top="#D2E3FC" />
      <ellipse cx="292" cy="150" rx="9" ry="9" fill="#202124" />
      <ellipse cx="292" cy="150" rx="5" ry="5" fill="#4285F4" className="glow" />
    </Stage>
  )
}
