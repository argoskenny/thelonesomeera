import {writeFile} from 'node:fs/promises'
export default async({page,wait,shot})=>{
 const logs=[]
 const state=async name=>{
   const info=await page.evaluate(()=>{
     const {ctx,player,stats,height}=mist
     const {x,z}=player.state
     return {x,z,eye:ctx.camera.position.y-height(x,z),yaw:player.state.yaw,pitch:player.state.pitch,speed:player.state.speed,locked:!!document.pointerLockElement,sound:document.querySelector('#audio').getAttribute('aria-pressed'),fps:stats.framerate,clearance:ctx.colliders.reduce((d,c)=>c.top<height(x,z)+.305?d:Math.min(d,Math.hypot(c.x-x,c.z-z)-c.r),1000)}
   })
   console.log(name,info)
   logs.push([name,info])
 }
 await state('start')
 await page.mouse.click(602,390)
 await page.keyboard.down('w');await wait(1200);await state('walk')
 await page.keyboard.down('Shift');await wait(850);await state('run')
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 await page.keyboard.press('c');await wait(560);await state('crouch')
 await page.mouse.move(710,360);await page.mouse.down();await page.mouse.move(1090,507,{steps:11});await page.mouse.up()
 await wait(450);await state('look');await shot('ford')
 await page.mouse.dblclick(648,300);await wait(350)
 await state('lock');await page.mouse.move(855,355,{steps:4});await wait(240);await state('turn')
 await page.evaluate(()=>document.exitPointerLock());await wait(310)
 await page.keyboard.press('m');await page.keyboard.press('r');await wait(490);await state('reset')
 await page.getByRole('button',{name:'設定'}).click()
 await page.getByText('電影級',{exact:true}).click()
 await wait(400);await shot('panel')
 await page.locator('#dusk').focus();await page.keyboard.press('End')
 await page.keyboard.press('Escape');await page.keyboard.press('h')
 await wait(1900);await shot('blue')
 await page.keyboard.press('3');await wait(250)
 await page.keyboard.down('a');await wait(1900);await state('trunk');await page.keyboard.up('a')
 await page.keyboard.press('r');await page.keyboard.press('g');await wait(3200);await state('autowalk');await page.keyboard.press('g')
 await writeFile('input.json',JSON.stringify(logs,null,2))
}
