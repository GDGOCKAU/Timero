import { useId } from 'react'

export function DevuHorns() {
  const id = useId()
  const paint = name => `url(#${id}-${name})`
  return <g aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-red`} x1="12%" y1="10%" x2="91%" y2="79%">
        <stop offset="0" stopColor="#ff8170" />
        <stop offset=".5" stopColor="#f44a3e" />
        <stop offset="1" stopColor="#c72e2c" />
      </linearGradient>
      <linearGradient id={`${id}-blue`} x1="85%" y1="15%" x2="19%" y2="86%">
        <stop offset="0" stopColor="#4ea7fc" />
        <stop offset=".5" stopColor="#1678e9" />
        <stop offset="1" stopColor="#1451ad" />
      </linearGradient>
      <linearGradient id={`${id}-green`} x1="75%" y1="13%" x2="28%" y2="89%">
        <stop offset="0" stopColor="#5fc77a" />
        <stop offset=".52" stopColor="#2fa551" />
        <stop offset="1" stopColor="#14763b" />
      </linearGradient>
      <linearGradient id={`${id}-yellow`} x1="4%" y1="25%" x2="91%" y2="68%">
        <stop offset="0" stopColor="#ffdd68" />
        <stop offset=".6" stopColor="#ffc522" />
        <stop offset="1" stopColor="#d79008" />
      </linearGradient>
    </defs>
    <path d="M-28-88l10.2-10.6c2.2-2.2 5.5-2.2 7.6-.2 2.3 2.1 2.2 5.4.1 7.5l-9.8 10.1Z" fill={paint('red')} />
    <path d="M-27.3-88.1c3 1.2 5.5 3.5 8 5.9l8 7.4-7.6 7.2-10-9.3c-4.3-4-4.3-8.5 1.6-11.2Z" fill={paint('blue')} />
    <path d="M16.8-88.5 26-80.7 15.7-69l-8-7.7Z" fill={paint('yellow')} />
    <path d="M10.1-99.2c2-1.7 4.8-1.5 7 .3l12 10.4c2.5 2.2 2.6 5.3.6 7.8-1.8 2.2-5 2.5-7.3.5L9.9-90.8c-2.7-2.2-2.5-6.1.2-8.4Z" fill={paint('green')} />
  </g>
}
