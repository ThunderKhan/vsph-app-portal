import { useId } from 'react'

// Original architectural illustration adapted to the user's centered empty-state
// composition, using VSPH blue, white and subtle connected decorative nodes.
export default function AdminEmptyIllustration({kind}: {kind:'organization'|'application'|'user'}) {
  const dots=useId(),shadow=useId()
  return <svg className="admin-empty-illustration" viewBox="0 0 560 240" width="560" height="240" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={dots} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#50C0E8" opacity=".45"/></pattern>
      <filter id={shadow} x="-12%" y="-12%" width="124%" height="135%"><feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#00255A" floodOpacity=".10"/></filter>
    </defs>
    <rect x="76" y="16" width="408" height="208" rx="68" fill={`url(#${dots})`}/>
    <g fill="none" stroke="#0069C8" strokeWidth="1.8" strokeDasharray="5 4">
      <path d="M111 120h33c16 0 15 23 31 23h14M371 143h14c16 0 15-23 31-23h33"/>
    </g>
    <g fill="white" stroke="#0069C8" strokeWidth="1.8">
      {[111,189,371,449].map((x,i)=><circle key={x} cx={x} cy={i===1||i===2?143:120} r="3.5"/>)}
    </g>
    <rect x="16" y="79" width="97" height="88" rx="16" fill="white" stroke="#D9E4F0" filter={`url(#${shadow})`}/>
    <rect x="189" y="22" width="182" height="194" rx="20" fill="white" stroke="#D9E4F0" filter={`url(#${shadow})`}/>
    <rect x="447" y="79" width="97" height="88" rx="16" fill="white" stroke="#D9E4F0" filter={`url(#${shadow})`}/>
    {kind==='organization'?<>
      {/* Parthenon-inspired temple: pediment, blue limestone columns, steps. */}
      <path d="M208 103 280 59l72 44v8H208z" fill="#E5F0FA" stroke="#00255A" strokeWidth="2.2" strokeLinejoin="round"/>
      <path d="m220 102 60-35 60 35H220Z" fill="#50C0E8" fillOpacity=".48" stroke="#0069C8" strokeWidth="1.5" strokeLinejoin="round"/>
      <circle cx="280" cy="92" r="5" fill="#0069C8"/>
      <path d="M214 111h132v8H214zM214 164h132v8H214zM207 172h146v7H207zM200 179h160v7H200z" fill="#E5F0FA" stroke="#00255A" strokeWidth="1.8" strokeLinejoin="round"/>
      {[226,253,280,307,334].map(x=><g key={x}><rect x={x-7} y="119" width="14" height="45" fill="white" stroke="#0069C8" strokeWidth="1.8"/><path d={`M${x-2} 125v33M${x+2} 125v33`} stroke="#50C0E8" strokeWidth="1.4"/><path d={`M${x-9} 119h18M${x-9} 164h18`} stroke="#00255A" strokeWidth="2" strokeLinecap="round"/></g>)}
      <g><circle cx="49" cy="118" r="23" fill="#E5F0FA"/><circle cx="80" cy="118" r="23" fill="#D1EBFB"/><circle cx="49" cy="111" r="9" fill="#0069C8"/><path d="M35 133c0-12 6-17 14-17s14 5 14 17" fill="#0069C8"/><circle cx="80" cy="111" r="9" fill="#00255A"/><path d="M66 133c0-12 6-17 14-17s14 5 14 17" fill="#00255A"/></g>
      {[0,1,2,3].map(i=><rect key={i} x={474+(i%2)*23} y={104+Math.floor(i/2)*23} width="18" height="18" rx="4" fill={i===0||i===3?'#0069C8':'#50C0E8'}/>)}
    </>:kind==='application'?<>
      <rect x="214" y="62" width="119" height="99" rx="9" fill="#E5F0FA" stroke="#0069C8" strokeWidth="2"/>
      <rect x="225" y="75" width="125" height="115" rx="10" fill="white" stroke="#00255A" strokeWidth="2"/>
      <path d="M225 99h125" stroke="#00255A" strokeWidth="2"/>{[238,247,256].map(x=><circle key={x} cx={x} cy="87" r="2.6" fill="#0069C8"/>)}
      {[0,1,2,3,4,5].map(i=><rect key={i} x={244+i%3*31} y={111+Math.floor(i/3)*31} width="23" height="23" rx="5" fill={i===1||i===4?'#0069C8':'#E5F0FA'} stroke="#0069C8" strokeWidth="1.5"/>)}
      <path d="M36 135h58M40 129h50M44 108h42v20H44zM39 108l26-14 26 14H39Z" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.8" strokeLinejoin="round"/>
      <path d="M52 113v13M65 113v13M78 113v13" stroke="#00255A" strokeWidth="2"/>
      <circle cx="496" cy="117" r="20" fill="#E5F0FA"/><circle cx="496" cy="111" r="8" fill="#00255A"/><path d="M484 132c0-10 5-15 12-15s12 5 12 15" fill="#0069C8"/>
    </>:<>
      <rect x="213" y="73" width="109" height="110" rx="10" fill="#E5F0FA" stroke="#0069C8" strokeWidth="2"/>
      <rect x="238" y="52" width="110" height="133" rx="11" fill="white" stroke="#00255A" strokeWidth="2"/>
      <circle cx="293" cy="97" r="27" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.5"/>
      <circle cx="293" cy="89" r="11" fill="#00255A"/>
      <path d="M275 113c1-14 7-19 18-19s17 5 18 19" fill="#0069C8"/>
      <path d="M264 143h58M275 157h36" stroke="#50C0E8" strokeWidth="4" strokeLinecap="round"/>
      <path d="M34 137h62M39 130h52M44 110h42v20H44zM39 110l26-14 26 14H39Z" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.8" strokeLinejoin="round"/>
      <path d="M52 115v12M65 115v12M78 115v12" stroke="#00255A" strokeWidth="2"/>
      {[0,1,2,3].map(i=><rect key={i} x={474+(i%2)*23} y={104+Math.floor(i/2)*23} width="18" height="18" rx="4" fill={i===0||i===3?'#0069C8':'#50C0E8'}/>)}
    </>}
  </svg>
}
