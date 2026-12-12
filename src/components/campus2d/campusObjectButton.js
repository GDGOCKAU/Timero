export function campusObjectButton(name, onClick) {
  if (!onClick) return undefined
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': name,
    onClick,
    onKeyDown: event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onClick()
      }
    },
  }
}
