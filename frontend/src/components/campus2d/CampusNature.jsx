import { Fountain2D } from './CampusDecorations2D'
import { Garden2D } from './Garden2D'
import { Tree2D } from './Tree2D'
import { DEPARTMENT_FLOWER_BEDS, DEPARTMENT_GROVES } from './campus2dLayout'
import { scenerySelection, treeScenery } from '../../data/worldScenery'
import { campusObjectButton } from './campusObjectButton'

const clouds = [
  { x: 245, y: 198, scale: 1.13 },
  { x: 1330, y: 208, scale: 1 },
  { x: 116, y: 328, scale: .72 },
  { x: 1480, y: 321, scale: .76 },
]

export function CampusClouds({ select }) {
  return <g className="campus-clouds">
    {clouds.map(({ x, y, scale }) => {
      const open = select(scenerySelection('cloud', `cloud-${x}`, { name: 'Cloud', description: 'A cloud drifting over the campus.' }))
      return <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}
        aria-hidden={open ? undefined : true} {...campusObjectButton('Cloud', open)}>
        <g className="campus-cloud-drift">
          <path d="M-67 5q4-13 19-15 9-23 33-24 18-2 31 16 19-5 32 12Q66-8 72 8L65 16H-55Q-71 16-67 5Z"
            fill="var(--campus-cloud-shadow, #d9e6ee)" />
          <path d="M-67 5q4-13 20-14 8-22 33-22 17 0 29 16 19-5 31 11Q65-5 70 7q-35 4-77 4T-67 5Z"
            fill="var(--campus-cloud-light, #fff)" />
        </g>
      </g>
    })}
  </g>
}

const rocks = [[322, 630], [1208, 681], [543, 773], [1070, 769], [725, 128], [875, 128]]

export function CampusNature({ select }) {
  return <>
    {DEPARTMENT_GROVES.map(tree => {
      const target = treeScenery(tree, `grove-${tree.x}`)
      return <Tree2D key={tree.x} {...tree} name={target.name} onClick={select(target)} />
    })}
    {DEPARTMENT_FLOWER_BEDS.map(garden => <Garden2D key={garden.x} {...garden}
      onClick={select(scenerySelection('garden', `garden-${garden.x}`))} />)}
    {[[408, 548, 'West garden fountain'], [1192, 548, 'East garden fountain']].map(([x, y, name]) => (
      <Fountain2D key={x} x={x} y={y} scale={.82} onClick={select(scenerySelection('fountain', `garden-fountain-${x}`, { name }))} />
    ))}
    {rocks.map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`} className="campus-env"
      {...campusObjectButton('Garden rocks', select(scenerySelection('rock', `rock-${x}-${y}`, { name: 'Garden rocks' })))}>
      <ellipse cy="4" rx="17" ry="6" fill="#3e7046" opacity=".25" />
      <path d="M-14 4l4-8 10-2 6 7-5 5Z" fill="#9daba3" />
      <path d="M-10-4 0-6l6 7-8 1Z" fill="#d0d5c3" />
      <path d="m3 4 6-7 8 2 2 6-9 3Z" fill="#b0bcab" />
      <path d="M-16 1l-4-7m4 7 1-8m27 8 5-8m-5 8 1-10" stroke="#65974f" fill="none" strokeWidth="1.7" strokeLinecap="round" />
    </g>)}
  </>
}
