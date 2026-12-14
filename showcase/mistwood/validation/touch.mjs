import {writeFile} from 'node:fs/promises'
export default async({page,wait,shot})=>{
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 async function send(type,...touchPoints){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})}
 const get=()=>page.evaluate(()=>({...mist.player.state,sound:document.querySelector('#audio').getAttribute('aria-pressed')}))
 const initial=await get()
 const a={x:80,y:540,id:1},b={x:290,y:400,id:2}
 await send('touchStart',a,b)
 await send('touchMove',{...a,y:488},{...b,x:369,y:418})
 await wait(1370);await shot('joystick')
 await send('touchEnd');await wait(510)
 const dual=await get()
 await page.tap('#crouch');await wait(513)
 const crouch=await get()
 await page.tap('#tuneBtn')
 await wait(420)
 await shot('portrait')
 await page.setViewportSize({width:844,height:390})
 await wait(640);await shot('landscape')
 await page.tap('#close');await page.tap('#places');await page.locator('#menu button').last().tap()
 await wait(2260);await shot('ridge')
 await writeFile('touch-results.json',JSON.stringify({initial,dual,crouch,last:await get()},null,2))
 if(dual.z>initial.z-1||dual.yaw<=initial.yaw+.1||!crouch.crouch)throw Error('touch input')
}
