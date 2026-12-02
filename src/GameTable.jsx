import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { supabase } from './lib/supabase'

const SIDE_ANGLE={front:0,right:Math.PI/2,back:Math.PI,left:-Math.PI/2}
const SKIN='#b77d61', COAT='#f0eee8'

// 用户确认的服务端硬币组合映射：0=正面，1=反面。
// 仅用于开奖画面的名称/灯光/音效，不参与或改写 Supabase 的通/淦结算。
export const COIN_RESULT_LABELS = Object.freeze({
 '00': '红口',
 '01': '黑棒',
 '10': '加光',
 '11': '拐子',
})
export const getCoinResultLabel = (round) => {
 if (![0,1].includes(round?.coin_one) || ![0,1].includes(round?.coin_two)) return null
 return COIN_RESULT_LABELS[`${round.coin_one}${round.coin_two}`]
}

function playWoodCue(kind='tap', comboKey='') {
 if(typeof window==='undefined')return
 const AudioCtx=window.AudioContext||window.webkitAudioContext
 if(!AudioCtx)return
 try {
  const ctx=playWoodCue.ctx||(playWoodCue.ctx=new AudioCtx())
  if(ctx.state==='suspended')ctx.resume()
  const now=ctx.currentTime
  const osc=ctx.createOscillator(), gain=ctx.createGain()
  osc.type=kind==='reveal'?'triangle':'sine'
  const resultTone={'00':760,'01':245,'10':540,'11':620}[comboKey]
  osc.frequency.setValueAtTime(kind==='result'?(resultTone||520):kind==='reveal'?155:kind==='place'?105:kind==='shake'?230:180,now)
  osc.frequency.exponentialRampToValueAtTime(kind==='result'?(resultTone||520)*.72:kind==='reveal'?68:75,now+.16)
  gain.gain.setValueAtTime(kind==='reveal'?.0001:.0001,now)
  gain.gain.exponentialRampToValueAtTime(kind==='reveal'?.16:.075,now+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,now+(kind==='reveal'?.42:.19))
  osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+(kind==='reveal'?.44:.2))
  if(kind==='reveal'){
   const bell=ctx.createOscillator(), bellGain=ctx.createGain()
   bell.type='sine';bell.frequency.setValueAtTime(660,now+.06)
   bellGain.gain.setValueAtTime(.0001,now+.06)
   bellGain.gain.exponentialRampToValueAtTime(.045,now+.09)
   bellGain.gain.exponentialRampToValueAtTime(.0001,now+.72)
   bell.connect(bellGain);bellGain.connect(ctx.destination);bell.start(now+.06);bell.stop(now+.74)
  }
 } catch {}
}

function Coin({position,delay,active,roundKey,result,startElapsed=0,seed=1,visible=true}) {
 const body=useRef(), elapsed=useRef(0), launched=useRef(false)
 useEffect(()=>{
  elapsed.current=Math.max(0,startElapsed);launched.current=false
  if(body.current){
   body.current.setBodyType(2,true)
   body.current.setTranslation({x:position[0],y:position[1],z:position[2]},true)
   body.current.setRotation({x:0,y:0,z:0,w:1},true)
   body.current.setLinvel({x:0,y:0,z:0},true);body.current.setAngvel({x:0,y:0,z:0},true)
  }
  if(result!==undefined&&result!==null&&body.current){
   const faceAngle=result===1?Math.PI:0
   body.current.setRotation({x:Math.sin(faceAngle/2),y:0,z:0,w:Math.cos(faceAngle/2)},true)
   body.current.setAngvel({x:0,y:0,z:0},true);body.current.setLinvel({x:0,y:0,z:0},true)
  }
 },[roundKey,result])
 useFrame((_,dt)=>{
  if(!active||!body.current)return
  elapsed.current+=dt
  if(elapsed.current<delay)return
  const t=elapsed.current-delay
  const speed=t<2.5?30:Math.max(1.1,30*Math.exp(-(t-2.5)*.24))
  if(!launched.current){
   launched.current=true
   body.current.setBodyType(0,true)
   if(t<.45){
    body.current.setLinvel({x:Math.sin(seed*12.9898)*.09,y:1.25,z:Math.cos(seed*78.233)*.09},true)
   }else{
    const angle=t<=2.5?30*t:30*2.5+30*(1-Math.exp(-.24*(t-2.5)))/.24
    body.current.setTranslation({x:position[0],y:.045,z:position[2]},true)
    body.current.setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)},true)
    body.current.setLinvel({x:0,y:0,z:0},true)
   }
  }
  body.current.setAngvel({x:0,y:speed,z:0},true)
 })
 return <RigidBody ref={body} type="dynamic" colliders="cuboid" position={position} friction={0.82} restitution={0.16} linearDamping={0.16} angularDamping={0.04} visible={visible}>
  <mesh castShadow receiveShadow><cylinderGeometry args={[0.34,0.34,0.065,64]}/><meshStandardMaterial color="#b66b35" metalness={0.78} roughness={0.34}/></mesh>
  <mesh rotation={[Math.PI/2,0,0]} position={[0,0.034,0]}><torusGeometry args={[0.285,0.018,10,64]}/><meshStandardMaterial color="#e2a15a" metalness={0.88} roughness={0.26}/></mesh>
  <mesh position={[0,0.036,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.235,48]}/><meshStandardMaterial color="#c9874c" metalness={0.82} roughness={0.32}/></mesh>
  <mesh position={[0,0.039,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[0.155,0.012,8,48]}/><meshStandardMaterial color="#8f4d29" metalness={0.72} roughness={0.38}/></mesh>
  <mesh position={[0,0.041,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.075,32]}/><meshStandardMaterial color="#d99b5c" metalness={0.7} roughness={0.36}/></mesh>
 </RigidBody>
}

function Finger({x,thumb=false,grip}) {
 const proximal=useRef(),distal=useRef()
 useFrame((_,dt)=>{const curl=grip?0.75:0.08;if(proximal.current)proximal.current.rotation.z=THREE.MathUtils.damp(proximal.current.rotation.z,curl,5,dt);if(distal.current)distal.current.rotation.z=THREE.MathUtils.damp(distal.current.rotation.z,curl*.7,5,dt)})
 return <group position={[x,-0.035,thumb?0.015:0.075]} rotation={[0,0,thumb?-0.65:0]}>
  <group ref={proximal}><mesh position={[0,-0.055,0]} castShadow><capsuleGeometry args={[0.026,0.095,6,10]}/><meshStandardMaterial color={SKIN}/></mesh><group ref={distal} position={[0,-0.105,0]}><mesh position={[0,-0.038,0]} castShadow><capsuleGeometry args={[0.023,0.065,6,10]}/><meshStandardMaterial color={SKIN}/></mesh></group></group>
 </group>
}

function Bowl({phase,handSide}) {
 const ref=useRef(), uncoverElapsed=useRef(0)
 useEffect(()=>{uncoverElapsed.current=0},[phase])
 useFrame((_,dt)=>{
  if(!ref.current)return
  if(phase==='uncover')uncoverElapsed.current+=dt
  const hand=new THREE.Vector3(handSide*.70,.66,-2.01)
  const lifted=new THREE.Vector3(handSide*.72,1.75,-1.42)
  const centre=new THREE.Vector3(0,.04,0)
  let target=hand
  if(phase==='lift')target=lifted
  if(['cover','done','betting'].includes(phase))target=centre
  // Keep the bowl closed over the coins for a deliberate 1.8-second suspense pause.
  if(phase==='uncover')target=uncoverElapsed.current<1.8?centre:lifted
  if(phase==='revealed')target=lifted
  ref.current.position.lerp(target,1-Math.exp(-dt*(phase==='cover'?10:phase==='uncover'?2.8:4.2)))
  const tilt=phase==='uncover'&&uncoverElapsed.current>=1.8?.10:0
  ref.current.rotation.z=THREE.MathUtils.damp(ref.current.rotation.z,tilt,3,dt)
 })
 return <group ref={ref} position={[.70,.66,-2.01]}>
  {/* Inverted ivory porcelain bowl: rounded wall, thick foot ring and glazed rim. */}
  <mesh castShadow receiveShadow><sphereGeometry args={[0.72,64,40,0,Math.PI*2,0,Math.PI*.5]}/><meshStandardMaterial color="#f0eadc" roughness={0.16} metalness={0.035} side={THREE.DoubleSide}/></mesh>
  <mesh position={[0,0.012,0]}><torusGeometry args={[0.715,0.052,16,72]}/><meshStandardMaterial color="#d8c9aa" metalness={0.22} roughness={0.22}/></mesh>
  <mesh position={[0,0.31,0]}><torusGeometry args={[0.34,0.014,8,48]}/><meshStandardMaterial color="#c8b58f" metalness={0.34} roughness={0.24}/></mesh>
  <mesh position={[0,0.315,0]}><cylinderGeometry args={[0.31,0.34,0.035,48]}/><meshStandardMaterial color="#e9dfca" roughness={0.2}/></mesh>
 </group>
}

function Operator({phase,side}) {
 const torso=useRef(),head=useRef(),rightUpper=useRef(),rightLower=useRef(),rightHand=useRef(),leftUpper=useRef(),body=useRef()
 const grip=phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'||phase==='betting'
 useFrame((state,dt)=>{
  const t=state.clock.elapsedTime
  if(torso.current){torso.current.position.y=1.18+Math.sin(t*1.4)*.018;torso.current.rotation.x=THREE.MathUtils.damp(torso.current.rotation.x,phase==='cover'||phase==='betting'?-.09:0,3,dt)}
  if(head.current){head.current.rotation.y=Math.sin(t*.48)*.08;head.current.rotation.x=THREE.MathUtils.damp(head.current.rotation.x,phase==='cover'||phase==='betting'?.12:0,2,dt)}
  if(rightUpper.current){const shake=phase==='spin'?Math.sin(t*23)*.28:0;const target=grip?-.95:phase==='spin'?-.48+shake:-.08;rightUpper.current.rotation.z=THREE.MathUtils.damp(rightUpper.current.rotation.z,target,phase==='spin'?14:3,dt);rightUpper.current.rotation.x=THREE.MathUtils.damp(rightUpper.current.rotation.x,grip?-.35:phase==='spin'?Math.sin(t*19)*.12:0,phase==='spin'?12:3,dt)}
  if(rightLower.current){const shake=phase==='spin'?Math.sin(t*25+.7)*.24:0;rightLower.current.rotation.z=THREE.MathUtils.damp(rightLower.current.rotation.z,grip?-.48:phase==='spin'?-.18+shake:0,phase==='spin'?16:4,dt);rightLower.current.rotation.x=THREE.MathUtils.damp(rightLower.current.rotation.x,grip?-.4:phase==='spin'?Math.cos(t*21)*.14:0,phase==='spin'?14:4,dt)}
  if(rightHand.current){rightHand.current.rotation.x=THREE.MathUtils.damp(rightHand.current.rotation.x,grip?-Math.PI/2:0,4,dt)}
  if(leftUpper.current)leftUpper.current.rotation.z=THREE.MathUtils.damp(leftUpper.current.rotation.z,phase==='spin'?.42:.08,3,dt)
 })
 return <group ref={body} position={[0,0,-2.15]} rotation={[0,0,0]}>
  <mesh ref={torso} position={[0,1.18,0]} castShadow><capsuleGeometry args={[.43,.86,10,24]}/><meshStandardMaterial color={COAT} roughness={.78}/></mesh>
  <group ref={head} position={[0,2.02,0]}><mesh castShadow><sphereGeometry args={[.32,40,32]}/><meshStandardMaterial color={SKIN} roughness={.78}/></mesh><mesh position={[0,.18,-.015]}><sphereGeometry args={[.31,32,20,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#211b18"/></mesh><mesh position={[0,-.02,.29]}><sphereGeometry args={[.105,24,24]}/><meshStandardMaterial color="#8d5d4b"/></mesh><mesh position={[-.12,.01,.29]}><sphereGeometry args={[.025,12,12]}/><meshStandardMaterial color="#211b1a"/></mesh><mesh position={[.12,.01,.29]}><sphereGeometry args={[.025,12,12]}/><meshStandardMaterial color="#211b1a"/></mesh></group>
  <mesh position={[-.205,.12,.245]} rotation={[0,0,-.025]} castShadow><boxGeometry args={[.22,.82,.12]}/><meshStandardMaterial color="#17191d" roughness={.82}/></mesh><mesh position={[.205,.12,.245]} rotation={[0,0,.025]} castShadow><boxGeometry args={[.22,.82,.12]}/><meshStandardMaterial color="#17191d" roughness={.82}/></mesh><mesh position={[0,.57,.285]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.13,.22,4]}/><meshStandardMaterial color="#e8e2d7" roughness={.9}/></mesh><mesh position={[0,.23,.315]}><boxGeometry args={[.065,.43,.035]}/><meshStandardMaterial color="#27282b" roughness={.8}/></mesh>
  <group position={[-.39,1.58,0]} ref={leftUpper}><mesh position={[-.13,-.28,.12]} rotation={[0,0,-.22]} castShadow><capsuleGeometry args={[.13,.5,8,16]}/><meshStandardMaterial color={COAT}/></mesh><mesh position={[-.26,-.58,.2]} castShadow><sphereGeometry args={[.105,24,24]}/><meshStandardMaterial color={SKIN}/></mesh><mesh position={[-.26,-.68,.22]}><capsuleGeometry args={[.07,.12,6,10]}/><meshStandardMaterial color={SKIN}/></mesh></group>
  <group position={[.39,1.58,0]} ref={rightUpper}><mesh position={[.14,-.25,.1]} rotation={[0,0,.18]} castShadow><capsuleGeometry args={[.14,.48,8,16]}/><meshStandardMaterial color={COAT}/></mesh><group position={[.27,-.48,.14]} ref={rightLower}><mesh position={[.02,-.22,0]} castShadow><capsuleGeometry args={[.095,.42,8,16]}/><meshStandardMaterial color={SKIN}/></mesh><group position={[.04,-.46,.02]} ref={rightHand}><mesh castShadow><boxGeometry args={[.22,.075,.2]}/><meshStandardMaterial color={SKIN}/></mesh>{[-.075,-.025,.025,.075].map(x=><Finger key={x} x={x} grip={grip}/>)}<Finger x={.13} thumb grip={grip}/></group></group></group>
  <mesh position={[-.3,1.52,.02]}><sphereGeometry args={[.1,20,20]}/><meshStandardMaterial color={SKIN}/></mesh>
 </group>
}


function MythicGuardian({position,scale=1,variant=0}) {
 const palette=[
  {armor:'#252b31',cloth:'#6e2927',metal:'#b58a4b',skin:'#9a7058'},
  {armor:'#34302b',cloth:'#253b3a',metal:'#8c9a9a',skin:'#b18a6d'},
  {armor:'#24202d',cloth:'#4a3159',metal:'#c09b62',skin:'#87634f'}
 ][variant%3]
 return <group position={position} scale={scale}>
  <mesh position={[0,1.15,0]} castShadow><capsuleGeometry args={[.34,.72,8,16]}/><meshStandardMaterial color={palette.cloth} roughness={.9}/></mesh>
  <mesh position={[0,1.25,.19]} castShadow><boxGeometry args={[.58,.48,.16]}/><meshStandardMaterial color={palette.armor} metalness={.58} roughness={.38}/></mesh>
  <mesh position={[0,1.28,.285]}><torusGeometry args={[.19,.018,8,32]}/><meshStandardMaterial color={palette.metal} metalness={.82}/></mesh>
  <mesh position={[0,1.82,0]} castShadow><sphereGeometry args={[.245,28,24]}/><meshStandardMaterial color={palette.skin} roughness={.82}/></mesh>
  <mesh position={[0,1.98,-.025]} castShadow><sphereGeometry args={[.27,24,16,0,Math.PI*2,0,Math.PI*.52]}/><meshStandardMaterial color={palette.armor} metalness={.45}/></mesh>
  <mesh position={[0,1.68,.2]}><boxGeometry args={[.32,.075,.12]}/><meshStandardMaterial color={palette.armor}/></mesh>
  <mesh position={[-.39,1.45,0]} rotation={[0,0,-.15]} castShadow><sphereGeometry args={[.2,20,16]}/><meshStandardMaterial color={palette.metal} metalness={.75}/></mesh>
  <mesh position={[.39,1.45,0]} rotation={[0,0,.15]} castShadow><sphereGeometry args={[.2,20,16]}/><meshStandardMaterial color={palette.metal} metalness={.75}/></mesh>
  {[-.19,.19].map(x=><mesh key={x} position={[x,.43,0]} castShadow><capsuleGeometry args={[.13,.62,6,12]}/><meshStandardMaterial color={palette.armor} roughness={.7}/></mesh>)}
  <mesh position={[0,.91,.12]}><boxGeometry args={[.62,.16,.28]}/><meshStandardMaterial color={palette.metal} metalness={.7}/></mesh>
  <mesh position={[0,2.13,0]} rotation={[0,0,Math.PI/2]}><coneGeometry args={[.09,.42,8]}/><meshStandardMaterial color={palette.metal} metalness={.7}/></mesh>
 </group>
}

function MythicSanctuary() {
 return <group>
  {/* Traditional private Chinese tea-house: aged timber, carved panels and lanterns. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.2,-2]} receiveShadow>
   <planeGeometry args={[80,80]}/><meshStandardMaterial color="#24170f" roughness={.94}/>
  </mesh>
  <mesh position={[0,2.25,-7.4]}><boxGeometry args={[16,6.5,.5]}/><meshStandardMaterial color="#3a2115" roughness={.88}/></mesh>
  {[-6.2,-3.1,0,3.1,6.2].map((x,i)=><group key={i} position={[x,2.2,-7.12]}>
   <mesh><boxGeometry args={[2.9,5.9,.1]}/><meshStandardMaterial color={i%2?"#603a24":"#4a2c1b"} roughness={.86}/></mesh>
   <mesh position={[0,0,.07]}><boxGeometry args={[2.58,5.55,.025]}/><meshStandardMaterial color="#28170f" roughness={.92}/></mesh>
   <mesh position={[0,0,.095]}><boxGeometry args={[2.35,5.28,.02]}/><meshStandardMaterial color="#4b2b1b" roughness={.9}/></mesh>
   <mesh position={[0,0,.11]}><boxGeometry args={[.045,5.1,.025]}/><meshStandardMaterial color="#81502d" roughness={.78}/></mesh>
  </group>)}
  {[-5.7,5.7].map((x,i)=><group key={i} position={[x,0,-4.2]}>
   <mesh position={[0,1.75,0]} castShadow><cylinderGeometry args={[.13,.2,3.5,16]}/><meshStandardMaterial color="#4a2b19" roughness={.68}/></mesh>
   <mesh position={[0,3.55,0]}><cylinderGeometry args={[.56,.48,.18,32]}/><meshStandardMaterial color="#9b5c2e" metalness={.38} roughness={.36}/></mesh>
   <mesh position={[0,3.35,0]}><sphereGeometry args={[.17,20,16]}/><meshBasicMaterial color="#ffd28a"/></mesh>
   <pointLight position={[0,3.2,0]} color="#ffc477" intensity={11} distance={9}/>
   <mesh position={[0,3.78,0]}><cylinderGeometry args={[.035,.035,.18,12]}/><meshStandardMaterial color="#81502d"/></mesh>
  </group>)}
  <mesh position={[0,4.9,-4.8]}><boxGeometry args={[5.2,.09,.3]}/><meshStandardMaterial color="#8b552d" roughness={.72}/></mesh>
  <mesh position={[0,4.65,-4.8]}><boxGeometry args={[4.4,.05,.22]}/><meshStandardMaterial color="#f1d9a9" emissive="#8b5b24" emissiveIntensity={.25}/></mesh>
 </group>
}
function Table() {
 return <group>
  {/* Solid aged walnut table, broad wooden top and hand-worn edges. */}
  <mesh receiveShadow position={[0,-.28,0]}><boxGeometry args={[8.4,.48,3.85]}/><meshStandardMaterial color="#3a2115" roughness={.68}/></mesh>
  <mesh receiveShadow position={[0,-.035,0]}><boxGeometry args={[8.34,.09,3.8]}/><meshStandardMaterial color="#6a3c22" roughness={.48}/></mesh>
  <mesh receiveShadow position={[0,.025,0]}><boxGeometry args={[8.16,.075,3.62]}/><meshStandardMaterial color="#84512f" roughness={.43}/></mesh>
  <mesh position={[0,.067,0]}><boxGeometry args={[7.75,.012,3.2]}/><meshStandardMaterial color="#98653c" roughness={.52}/></mesh>
  {[-3.8,3.8].map(x=>[-1.55,1.55].map(z=><mesh key={x+':'+z} position={[x,-1.12,z]} castShadow><cylinderGeometry args={[.15,.2,1.72,18]}/><meshStandardMaterial color="#4a2b19" roughness={.64}/></mesh>))}
  {[-4.08,4.08].map(x=><mesh key={x} position={[x,-.02,0]}><boxGeometry args={[.055,.09,3.75]}/><meshStandardMaterial color="#4a2b19" roughness={.55}/></mesh>)}
 </group>
}
function CameraMotion({phase}) {
 const {camera}=useThree()
 useFrame((_,dt)=>{
  // Begin from the player's seat, push in for the two spinning coins,
  // then pull back to the full table before betting and the reveal.
  const close=phase==='spin'||phase==='reach'
  const target=new THREE.Vector3(0,close?.58:.92,close?-.02:0)
  const offset=camera.position.clone().sub(new THREE.Vector3(0,.9,0))
  const desired=close?(phase==='spin'?4.35:5.2):9.7
  offset.setLength(THREE.MathUtils.damp(offset.length(),desired,close?4.2:3.2,dt))
  camera.position.lerp(target.clone().add(offset),1-Math.exp(-dt*3.2))
  camera.lookAt(target)
 })
 return null
}

function Scene({phase,resetKey,side,round,startElapsed=0}) {
 const roundSeed=String(round?.round_id||'').split('').reduce((sum,ch)=>sum+ch.charCodeAt(0),0)||1
 const comboKey=round?String(round.coin_one)+String(round.coin_two):''
 const revealTint=comboKey==='00'?'#e9a34f':comboKey==='01'?'#7895bb':comboKey==='10'?'#c7a66d':'#d6b77d'
 return <Canvas shadows dpr={[1,1.6]} gl={{antialias:true, toneMapping:THREE.ACESFilmicToneMapping, toneMappingExposure:1.12}} camera={{position:[0,5.1,10.8],fov:39}}>
  <color attach="background" args={['#1b100b']}/><fog attach="fog" args={['#1b100b',13,30]}/>
  <ambientLight intensity={.55}/>
  <directionalLight position={[-4,9,5]} color="#ffe0b3" intensity={2.1} castShadow shadow-mapSize={[2048,2048]}/>
  <pointLight position={[-4,3,1]} color="#ffc47a" intensity={8} distance={15}/>
  <pointLight position={[4,3,-3]} color="#b76a32" intensity={5} distance={13}/>
  <pointLight position={[0,5,4]} color="#ffebc9" intensity={phase==='revealed'?8:6} distance={12}/>
  <pointLight position={[0,2.5,1.2]} color={revealTint} intensity={phase==='revealed'?5:phase==='uncover'?2:0} distance={7}/>
  <Environment preset="sunset"/>
  <CameraMotion phase={phase}/>
  <Physics gravity={[0,-9.81,0]}>
   <MythicSanctuary/>
   <Table/>
   <RigidBody type="fixed" colliders={false}><CuboidCollider args={[3.4,.08,2.15]} position={[0,-.02,0]}/></RigidBody>
   <Coin key={'coin1-'+resetKey} position={[-.48,.17,.05]} active={phase==='spin'||phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'} visible={!['cover','betting','uncover'].includes(phase)} delay={0} roundKey={resetKey} result={phase==='revealed'?round?.coin_one:null} startElapsed={startElapsed} seed={roundSeed+1}/>
   <Coin key={'coin2-'+resetKey} position={[.48,.17,.05]} active={phase==='spin'||phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'} visible={!['cover','betting','uncover'].includes(phase)} delay={1.05} roundKey={resetKey} result={phase==='revealed'?round?.coin_two:null} startElapsed={startElapsed} seed={roundSeed+2}/>
   <Operator phase={phase} side="front"/>
   <Bowl phase={phase} handSide={1}/>
  </Physics>
  <ContactShadows position={[0,-.035,0]} opacity={.28} scale={10} blur={2.8}/>
  <OrbitControls enablePan={false} enableRotate={false} enableZoom={false} target={[0,.8,0]}/>
 </Canvas>
}

export default function GameTable({room,onBack,onSettled,initialBalance=0}) {
 const limits={beginner:{min:10,max:1000},middle:{min:50,max:5000},advanced:{min:100,max:10000}}
 const limit=limits[room.id]||{min:room.base,max:room.base*100}
 const [phase,setPhase]=useState('ready'),[run,setRun]=useState(0),[side,setSide]=useState('front')
 const [choice,setChoice]=useState('tong'),[stake,setStake]=useState(String(limit.min))
 const [balance,setBalance]=useState(Number(initialBalance)||0),[betBusy,setBetBusy]=useState(false)
 const [round,setRound]=useState(null),[myBet,setMyBet]=useState(null),[road,setRoad]=useState([]),[betError,setBetError]=useState('')
 const [secondsLeft,setSecondsLeft]=useState(0),[serverOffsetMs,setServerOffsetMs]=useState(0)
 const settledNotified=useRef(null)
 useEffect(()=>{setBalance(Number(initialBalance)||0)},[initialBalance])

 // Procedural wooden cues: no external media dependency; reveal cue follows
 // the same 1.8-second covered pause as the bowl animation.
 useEffect(()=>{
  if(phase==='spin'){
   playWoodCue('shake')
   const timer=setInterval(()=>playWoodCue('shake'),620)
   return()=>clearInterval(timer)
  }
  if(phase==='cover')playWoodCue('place')
  if(phase==='uncover'){
   const timer=setTimeout(()=>playWoodCue('reveal'),1800)
   return()=>clearTimeout(timer)
  }
 },[phase,round?.round_id])

 // 揭宝音调按服务器硬币组合变化；只在揭宝阶段播放一次。
 const resultCueRound = useRef(null)
 useEffect(()=>{
  if(phase!=='revealed'||!round?.round_id||resultCueRound.current===round.round_id)return
  resultCueRound.current=round.round_id
  const key=`${round.coin_one}${round.coin_two}`
  if(COIN_RESULT_LABELS[key])playWoodCue('result',key)
 },[phase,round?.round_id,round?.coin_one,round?.coin_two])

 // Host dialogue: captions remain visible even if the device has no Chinese TTS voice.
 useEffect(()=>{
  if(typeof window==='undefined'||!window.speechSynthesis||typeof window.SpeechSynthesisUtterance==='undefined')return
  const line=phase==='ready'?'老板，您来了！祝您多多赢钱':phase==='spin'?'老板，哪我就开始弹宝了！您可看好哦！':null
  if(!line)return
  try{
   window.speechSynthesis.cancel()
   const utterance=new window.SpeechSynthesisUtterance(line)
   utterance.lang='zh-CN';utterance.rate=.92;utterance.pitch=.9
   window.speechSynthesis.speak(utterance)
  }catch(error){/* Text dialogue remains available when device speech is unsupported. */}
 },[phase,round?.round_id])

 // Wallet balance is shared with the lobby and administrator-approved point
 // requests. Subscribe while in a room so the room header updates immediately.
 useEffect(()=>{
  if(!supabase)return
  let channel=null, cancelled=false
  supabase.auth.getUser().then(({data,error})=>{
   if(cancelled||error||!data?.user)return
   channel=supabase.channel('room-wallet-sync-'+data.user.id)
    .on('postgres_changes',{
     event:'UPDATE',schema:'public',table:'player_wallets',
     filter:'user_id=eq.'+data.user.id,
    },payload=>{
     if(payload.new?.balance!==undefined)setBalance(Number(payload.new.balance)||0)
     onSettled?.()
    }).subscribe()
  })
  return()=>{cancelled=true;if(channel)supabase.removeChannel(channel)}
 },[room.id,onSettled])

 const syncServerClock=(data)=>{
  if(data?.server_now)setServerOffsetMs(new Date(data.server_now).getTime()-Date.now())
 }
 const loadRoad=async()=>{
  if(!supabase)return
  const {data,error}=await supabase.from('game_room_road').select('id,round_id,outcome,created_at')
   .eq('room_id',room.id).order('created_at',{ascending:false}).limit(30)
  if(!error)setRoad(data||[])
 }
 useEffect(()=>{loadRoad()},[room.id])

 // Polling is also active while waiting, so everyone in the room joins the same
 // server-created round as soon as the first player presses Start.
 useEffect(()=>{
  if(!supabase)return
  let cancelled=false,busy=false
  const poll=async()=>{
   if(busy)return
   busy=true
   try{
    const {data,error}=await supabase.rpc('get_room_round_state',{
     p_room_id:room.id,p_round_id:round?.round_id||null
    })
    if(cancelled)return
    if(error){setBetError(error.message);return}
    syncServerClock(data)
    if(data.status==='waiting'){if(!round)setPhase('ready');return}
    setRound(current=>current?.round_id===data.round_id?{...current,...data}:data)
    if(data.my_bet){
     setMyBet(data.my_bet)
     if(data.my_bet.balance_after!==undefined&&data.my_bet.balance_after!==null)
      setBalance(Number(data.my_bet.balance_after))
    }else if(data.status==='betting'||data.status==='revealing')setMyBet(null)
    if(data.status==='settled'){
     if(settledNotified.current!==data.round_id){
      settledNotified.current=data.round_id
      await loadRoad()
      onSettled?.()
     }
    }
   }finally{busy=false}
  }
  poll()
  const timer=setInterval(poll,1000)
  return()=>{cancelled=true;clearInterval(timer)}
 },[round?.round_id,room.id])

 useEffect(()=>{
  if(!round?.round_id)return
  setRun(v=>v+1)
 },[round?.round_id])

 // The entire animation and betting window are derived from server timestamps.
 // Client refreshes and late joins therefore see the same phase and countdown.
 useEffect(()=>{
  if(!round?.round_id){setPhase('ready');setSecondsLeft(0);return}
  const tick=()=>{
   const now=Date.now()+serverOffsetMs
   const start=Date.parse(round.started_at||round.created_at||0)
   const betStart=Date.parse(round.betting_starts_at||0)
   const betEnd=Date.parse(round.betting_ends_at||0)
   let next='ready'
   if(round.status==='settled')next='revealed'
   else if(round.status==='revealing')next='uncover'
   else if(round.status==='betting'){
    const elapsed=(now-start)/1000
    if(now>=betEnd)next='uncover'
    else if(now>=betStart)next='betting'
    else if(elapsed<3.4)next='spin'
    else if(elapsed<4.2)next='reach'
    else if(elapsed<5.05)next='lift'
    else next='cover'
   }
   setPhase(current=>current===next?current:next)
   setSecondsLeft(Number.isFinite(betEnd)?Math.max(0,Math.ceil((betEnd-now)/1000)):0)
  }
  tick()
  const timer=setInterval(tick,100)
  return()=>clearInterval(timer)
 },[round?.round_id,round?.status,round?.started_at,round?.betting_starts_at,round?.betting_ends_at,serverOffsetMs])

 const start=async()=>{
  if(!supabase||betBusy)return
  setBetBusy(true);setBetError('')
  try{
   const {data,error}=await supabase.rpc('start_or_join_room_round',{p_room_id:room.id})
   if(error)throw error
   syncServerClock(data)
   setRound(data);setMyBet(null)
  }catch(error){setBetError(error.message||'无法开始本房间游戏，请重试。')}
  finally{setBetBusy(false)}
 }

 // After each result has been visible for 2.6 seconds, join/create the next
 // shared round. Concurrent clients are serialized by a room advisory lock.
 useEffect(()=>{
  if(phase!=='revealed'||!round?.round_id||!supabase)return
  let cancelled=false
  const timer=setTimeout(async()=>{
   try{
    const {data,error}=await supabase.rpc('start_or_join_room_round',{p_room_id:room.id})
    if(cancelled)return
    if(error)throw error
    syncServerClock(data)
    setRound(data);setMyBet(null);setBetError('')
   }catch(error){if(!cancelled)setBetError(error.message||'正在连接下一局，请稍候。')}
  },2600)
  return()=>{cancelled=true;clearTimeout(timer)}
 },[phase,round?.round_id,room.id])

 const placeBet=async()=>{
  const amount=Number(stake)
  if(!Number.isSafeInteger(amount)||amount<limit.min||amount>limit.max){setBetError('本房间下注范围为 '+limit.min+' 至 '+limit.max+' 分。');return}
  if(amount>balance){setBetError('积分余额不足。');return}
  if(!round?.round_id||phase!=='betting'){setBetError('当前尚未开放下注或本局已经封盘。');return}
  if(!supabase){setBetError('游戏服务尚未连接。');return}
  setBetBusy(true);setBetError('')
  try{
   const {data,error}=await supabase.rpc('place_entertainment_bet',{
    p_room_id:room.id,p_round_id:round.round_id,p_choice:choice,p_stake:amount
   })
   if(error)throw error
   setMyBet({choice:data.choice,stake:data.stake,status:'accepted'})
   setBalance(Number(data.balance))
  }catch(error){setBetError(error.message||'下注失败，请重试。')}
  finally{setBetBusy(false)}
 }
 const cancelBet=async()=>{
  if(!round?.round_id||secondsLeft<=5||!supabase||betBusy)return
  setBetBusy(true);setBetError('')
  try{
   const {data,error}=await supabase.rpc('cancel_entertainment_bet',{p_round_id:round.round_id})
   if(error)throw error
   setBalance(Number(data.balance))
   setMyBet(current=>current?{...current,status:'cancelled'}:null)
  }catch(error){setBetError(error.message||'取消失败，请重试。')}
  finally{setBetBusy(false)}
 }

 const phaseText={
  ready:'等待首位玩家开始本房间',
  spin:'第一枚硬币先转，第二枚紧接着高速旋转',
  reach:'操作员伸出右手，手心向下贴近碗底',
  lift:'右手抓稳碗底，提起并移向桌面中央',
  cover:'碗口垂直落桌，扣住两枚硬币',
  uncover:'30秒倒计时结束，操作员正在揭碗',
  betting:'本房间统一开放下注',
  revealed:'本房间统一开奖结果已揭晓'
 }
 const outcomeLabel=round?.outcome==='tong'?'通':'淦'
 const coinResultLabel=getCoinResultLabel(round)
 const won=myBet&&myBet.choice===round?.outcome
 const personalNet=Number(myBet?.net_result||0)
 const isActive=['spin','reach','lift','cover','uncover'].includes(phase)
 const animationElapsed=round?.started_at?Math.max(0,(Date.now()+serverOffsetMs-Date.parse(round.started_at))/1000):0
 return <section className="game-room">
  <header className="game-room-head">
   <button onClick={onBack} className="room-back" disabled={['spin','reach','lift','cover','uncover'].includes(phase)}>‹ {['spin','reach','lift','cover','uncover'].includes(phase)?'开奖进行中':'返回大厅'}</button>
   <div><b>{room.label}</b><small>底分 {room.base} 分</small></div>
   <span className="live-dot">多人共享局次</span>
  </header>
  <div className="game-stage">
   <Scene phase={phase} resetKey={run} side={side} round={round} startElapsed={animationElapsed}/>
   <div className="host-dialogue" aria-live="polite">{phase==='ready'?'宝官已就位，请看宝。':phase==='spin'?'宝官正在摇宝，请盯紧宝壳。':phase==='betting'?'宝壳已扣稳，请确认下注。':phase==='uncover'?'宝官稍作停顿，准备揭宝。':phase==='revealed'?(coinResultLabel?`宝心已开：${coinResultLabel}`:'宝已揭开，结果以本局系统记录为准。'):'宝官正在放宝，请稍候。'}</div>
   <div className="stage-caption"><span className="stage-dot"/>{phaseText[phase]}</div>
  </div>
  <div className="game-controls">
   <div><b>押宝 · {round?.round_no?('第 '+round.round_no+' 局'):'等待开局'}</b>
    <small>全房间统一动作、倒计时和开奖结果；其他房间独立运行</small></div>
   {phase==='ready'&&!round&&<button className="start-round" onClick={start} disabled={betBusy}>{betBusy?'连接中…':'进入游戏并开始'}</button>}
   {isActive&&<button className="start-round" disabled>全房间同步进行中…</button>}
  </div>
  {(phase==='betting'||phase==='revealed')&&<section className="bet-panel">
   <div className="bet-panel-head">
    <div><b>本房间宝路</b><small>两枚相同为通 · 两枚不同为淦</small></div>
    <strong>余额 {balance.toLocaleString('zh-CN')} 分</strong>
   </div>
   <div className="round-status">
    <b>第 {round?.round_no||'—'} 局</b>
    <span>{phase==='revealed'?'已开奖':'封盘倒计时 '+secondsLeft+' 秒'}</span>
    <small>倒计时30秒；最后5秒锁定下注和取消</small>
   </div>
   <div className="road-list">
    {road.length?road.slice().reverse().map(r=><span key={r.round_id||r.id} title="本房间共同开奖结果" className={r.outcome==='tong'?'road-tong':'road-gan'}>{r.outcome==='tong'?'通':'淦'}</span>):<span className="road-empty">暂无开奖记录</span>}
   </div>
   {phase==='betting'&&(!myBet||myBet.status==='cancelled')?<>
    <label className="bet-amount-label">先输入下注积分（{limit.min}–{limit.max} 分）
     <input type="number" min={limit.min} max={limit.max} step="1" value={stake} onChange={e=>setStake(e.target.value)}/>
    </label>
    <div className="bet-options">
     <button className={choice==='tong'?'bet-choice selected':'bet-choice'} onClick={()=>setChoice('tong')}>通 <small>赔率 1:1</small></button>
     <button className={choice==='gan'?'bet-choice selected':'bet-choice'} onClick={()=>setChoice('gan')}>淦 <small>赔率 1:0.95</small></button>
    </div>
    {betError&&<p className="bet-error" role="alert">{betError}</p>}
    <button className="place-bet" onClick={placeBet} disabled={betBusy||secondsLeft<=0}>
     {betBusy?'提交中…':secondsLeft<=0?'本局封盘中…':'确认下注'}
    </button>
   </>:phase==='betting'?<div className="bet-result">
    <b>已成功参与本局</b>
    <span>你的选择：{myBet.choice==='tong'?'通':'淦'} · 下注 {Number(myBet.stake).toLocaleString('zh-CN')} 分</span>
    <small>{secondsLeft>5?'最后5秒前可取消，取消后积分立即退回。':'最后5秒锁定，不能再取消。'}</small>
    {secondsLeft>5&&<button className="room-back" onClick={cancelBet} disabled={betBusy}>取消本次下注并退回积分</button>}
   </div>:<div className="bet-result">
    <b>本房间开奖结果：{outcomeLabel}{coinResultLabel?` · ${coinResultLabel}`:''}</b>
    <span>服务器硬币组合：{round?.coin_one===0?'正面':'反面'} / {round?.coin_two===0?'正面':'反面'}</span>
    <small>本局组合编号：{String(round?.coin_one)+String(round?.coin_two)} · 仅展示服务器返回值</small>
    {myBet?<><strong className={personalNet>=0?'positive':'negative'}>{personalNet>0?'+':''}{personalNet.toLocaleString('zh-CN')} 分</strong>
     <span>{won?'本局猜中':'本局未猜中'} · 你的下注 {myBet.choice==='tong'?'通':'淦'} {Number(myBet.stake).toLocaleString('zh-CN')} 分</span>
     <small>{Number(myBet.rake||0)>0?'本局后台抽水 '+myBet.rake+' 分':'本局无抽水'}</small>
    </>:<span>你没有参与本局，本局结果仅供查看。</span>}
    <small>下一局将自动开始，无需再次点击。</small>
   </div>}
   <p className="game-disclaimer">仅限不可提现、不可转账、不可兑换奖品的娱乐积分；禁止现金交易。</p>
  </section>}
  <p className="game-disclaimer">本房间开奖结果由服务器统一生成，玩家个人下注记录独立保存。</p>
 </section>
}
