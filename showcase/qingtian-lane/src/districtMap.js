import {lanes} from './layout.js'

// Project the same centre lines used by the road meshes and collision tests.
const X=x=>170+(x-22)*2.86,Y=z=>183+(z+27.5)*2.86
const destinations=[
  [8,'松風福德祠',170,81],
  [7,'五弄',54,158],
  [0,'十六巷',286,268],
  [1,'十二巷',54,264],
  [9,'青田雜貨店',170,281]
]
export function districtMap(poses,visit){
  const dialog=document.querySelector('#district')
  const button=document.querySelector('#map')
  const map=dialog.querySelector('.plan')
  const paths=lanes.map(({axis,cross,lo,hi})=>{
    let d=''
    for(let i=0;i<=70;i++){
      const u=lo+(hi-lo)*i/70
      const x=axis?axis(u):u,z=axis?-u:-cross
      d+=(i?'L':'M')+X(x).toFixed(1)+','+Y(z).toFixed(1)
    }
    return d
  }).join(' ')
  const marks=destinations.map(([n,,x,y])=>{
    const [a,,b]=poses[(n||10)-1]
    return '<path d="M'+x+' '+y+' L'+X(a)+' '+Y(b)+'"/><circle cx="'+X(a)+'" cy="'+Y(b)+'" r="3.7"/>'
  }).join('')
  map.innerHTML=`
    <svg viewBox="0 0 340 366" aria-hidden="true">
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6L6 0" stroke="#ffffff14" stroke-width="1"/>
        </pattern>
      </defs>
      <path d="M109 31h122v304H109z" fill="url(#hatch)" stroke="none"/>
      <path d="${paths}" stroke="#353942" stroke-width="19" stroke-linecap="round"/>
      <path d="${paths}" stroke="#75797b" stroke-width="1.2" stroke-dasharray="3 4"/>
      <g fill="#b9b5aa" stroke="none" font-size="12" text-anchor="middle">
        <text x="171" y="113">松 風 巷</text>
        <text x="171" y="250">青 田 街</text>
      </g>
      <path d="M292 46l6 -20 6 20 -6 -4z" fill="#eeeae1" stroke="none"/>
      <text x="298" y="16" text-anchor="middle" font-size="11" fill="#eeeae1" stroke="none">N</text>
      <g stroke="#f9ce94" stroke-width="1" fill="#f9ce94">${marks}</g>
      <g id="here" stroke="#faf9f8" fill="#57d2d7" stroke-linejoin="round">
        <path d="M0 -16L11 9 0 5 -11 9z" opacity=".27" stroke="none"/>
        <path d="M0 -10L6 6 0 3 -6 6z" stroke-width="1.6"/>
      </g>
    </svg>`
  for(const [n,label,x,y] of destinations){
    const b=document.createElement('button')
    b.style.left=x/3.4+'%';b.style.top=y/3.66+'%'
    b.innerHTML='<kbd>'+n+'</kbd>'+label
    b.onclick=()=>{dialog.close();visit((n||10)-1)}
    map.append(b)
  }
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  return {
    get open(){return dialog.open},
    toggle(x,z,yaw){
      if(dialog.open){dialog.close();return}
      button.blur()
      map.querySelector('#here').setAttribute('transform','translate('+X(x)+' '+Y(z)+') rotate('+(-yaw*180/Math.PI)+')')
      dialog.showModal()
    }
  }
}
