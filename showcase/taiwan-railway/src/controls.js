// The HUD and guide use the same bindings as the keyboard handler.
export const keys={
  up:'W',down:'S',brake:'B',coast:'N',emergency:'X',direction:'R',door:'D',
  light:'L',wiper:'V',horn:'Space',view:'C',pause:'Esc',hud:'H',guide:'F1'
}
const aliases={up:'↑',brake:'↓',confirm:'Enter'}
export const shortcut=action=>aliases[action]||keys[action]
export const keyMap=Object.fromEntries(Object.entries(keys).map(([action,key])=>
  [key.length===1?'Key'+key:key,action]))
Object.assign(keyMap,{ArrowUp:'up',ArrowDown:'brake',Escape:'pause',Enter:'confirm',
  NumpadEnter:'confirm',ArrowLeft:'left',ArrowRight:'right',Home:'center'})

export const quickControls=[
  ['up','throttle'],['brake','slow'],['coast','coast'],['confirm','doors'],
  ['horn','horn'],['view','camera'],['pause','pause'],['guide','guide']
]
export const touchLabels={more:'tools',horn:'horn',door:'doors',down:'less',coast:'coast',up:'morePower'}
export const touchIcons={door:'door',confirm:'door',up:'plus',brake:'minus',direction:'tools'}

// Enter can queue an assisted departure. The touch door button, like D,
// only operates the doors and waits for a separate power command.
export function departureHint(t,touch) {
  const launch=!touch && t.assist && t.notch===0 && t.direction===1
  return {key:touch?'door':'confirm',message:launch?'launch':'ready'}
}
