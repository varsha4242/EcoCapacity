import { useId } from 'react'
export function Scene({category,variant=0}) {
  const id = useId()
  const gradient = (name,a,b) => <linearGradient id={id+name} x2="0" y2="1"><stop stopColor={a}/><stop offset="1" stopColor={b}/></linearGradient>
  const palm = (pose) => <g transform={pose} fill="#103f36">
    <path d="M0 0Q-70 90 -50 300L-26 300Q-62 105 4 0"/>
    {[0,42,87,135,177,225,275,323].map(n=><path key={n} transform={'rotate('+n+')'} d="M0 0Q46 -70 124 -20Q90 -26 76 -14L79 -23L54 -8L57 -16L31 -3L36 -11Z"/>)}
  </g>
  const warm = variant % 2
  return <svg className="scene" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of the Goa coastline">
    <defs>{gradient('sky',warm?'#edb48c':'#6ccdd3','#fff2ca')}{gradient('bay','#078598','#74dcc2')}</defs>
    <rect width="800" height="500" fill={'url(#'+id+'sky)'}/>
    <circle cx={warm?310:495} cy="155" r="74" fill="#fff3c2"/>
    <path fill="#fff9de" opacity=".72" d="M63 140q18-18 60-15q35-43 75-6q52 1 64 21M532 88q40-25 62-18q40-36 66 4l63 14"/>
    <path d="M0 175Q107 158 220 234T476 216T800 172V300H0" fill="#689d8d"/>
    <path d="M0 176Q85 139 181 223L350 270H0M800 153Q704 127 633 218L500 264H800" fill="#23685c"/>
    {category === 'Heritage' ? <path d="M145 220V123H163V142H182V123H202V142H219V123H239V230H202V186Q184 159 173 186V230" fill="#a15032"/> :
    <g transform="translate(626 110)"><path fill="ivory" d="M0 120L14 14H38L53 120Z"/><path fill="#cb5836" d="M6 64H45L49 91H3ZM5 22V10L27 -6L46 10V22Z"/></g>}
    <path fill={'url(#'+id+'bay)'} d="M0 260H800V500H0Z"/>
    <path d="M0 290Q300 304 388 281M220 342Q440 321 648 345M434 306h80M335 372h95" fill="none" stroke="white" strokeWidth="3" opacity=".65"/>
    <path fill="#fff9eb" d="M365 327V239L311 325ZM370 325V267L406 326Z"/><path fill="#803f2d" d="M299 330H416L397 342H312Z"/>
    <path fill="#fff8d9" d="M800 291Q535 326 590 376T0 435V500H800"/>
    <path fill="#f4ce95" d="M800 302Q560 335 621 382T0 458V500H800"/>
    {palm('translate(75 109) scale(1.52)')}{palm('translate(736 190) scale(-1.2 1.2)')}
    <path fill="#14532d" d="M0 500V351L43 418L34 356L99 449L161 410L130 460L255 500M800 500V385L743 460L687 426L718 471L601 500"/>
    <path stroke="#123f40" fill="none" strokeWidth="4" d="M320 92q13 -4 21 9q8 -12 22 -10M371 69q9 1 13 8q7 -10 17 -9"/>
  </svg>
}
