import { Box, Stage, stone } from './geometry'

export function PRBuilding({ locked, celebrating }) {
  return (
    <Stage locked={locked} celebrating={celebrating} accent="#F9AB00" label="PR and Activities building, an event pavilion with a megaphone and flags">
      <Box x={-58} y={-30} z={0} w={146} d={96} h={12} {...stone} />
      <Box x={-22} y={-8} z={12} w={74} d={52} h={14} left="#F9E2A0" right="#FFF4D2" top="#FFFBF2" />
      <Box x={-16} y={-2} z={26} w={8} d={8} h={52} left="#E37400" right="#F9AB00" top="#FDE293" />
      <Box x={40} y={-2} z={26} w={8} d={8} h={52} left="#E37400" right="#F9AB00" top="#FDE293" />
      <Box x={-16} y={36} z={26} w={8} d={8} h={52} left="#E37400" right="#F9AB00" top="#FDE293" />
      <Box x={40} y={36} z={26} w={8} d={8} h={52} left="#E37400" right="#F9AB00" top="#FDE293" />
      <Box x={-28} y={-14} z={78} w={96} d={70} h={10} left="#F2C14D" right="#F9AB00" top="#FFE7A3" />
      <Box x={-70} y={8} z={12} w={6} d={6} h={70} left="#9AA0A6" right="#BDC1C6" top="#E8EAED" />
      <Box x={-78} y={6} z={58} w={22} d={4} h={16} left="#D93025" right="#EA4335" top="#F6AEA9" />
      <Box x={78} y={18} z={12} w={6} d={6} h={78} left="#9AA0A6" right="#BDC1C6" top="#E8EAED" />
      <Box x={76} y={16} z={64} w={20} d={4} h={18} left="#1A73E8" right="#4285F4" top="#D2E3FC" />
      <g transform="translate(118 168) rotate(-18)">
        <path d="M0 16 L28 4 L28 28 Z" fill="#F9AB00" />
        <rect x="28" y="10" width="16" height="12" rx="3" fill="#E37400" />
        <path d="M44 6 Q58 16 44 26" fill="none" stroke="#F9AB00" strokeWidth="3" className="glow" />
      </g>
    </Stage>
  )
}
