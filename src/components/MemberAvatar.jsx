import { departmentById } from '../data/config'
import { DevuArt } from './campus2d/DevuCharacter2D'

export function MemberAvatar({ member }) {
  const outfit = { 'avatar-focus': 'tech', 'avatar-night': 'media', 'avatar-builder': 'pr' }[member.avatarId] ?? member.departmentId
  return <span className={`avatar explore-avatar dept-${member.departmentId}`} aria-hidden="true">
    <svg width="34" height="40" viewBox="-34 -103 68 111"><DevuArt deptId={outfit} accent={departmentById(outfit)?.accent} accessory={member.accessory}/></svg>
  </span>
}
