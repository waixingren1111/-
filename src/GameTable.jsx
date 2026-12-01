import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import * as THREE from 'three'

const SIDE_ANGLE={front:0,right:Math.PI/2,back:Math.PI,left:-Math.PI/2}
const SKIN='#c98f6b', COAT='#852c32'

function Coin({position,delay,active,roundKey}) {
 const body=useRef(), elapsed=useRef(0), launched=useRef(false)
 useEffect(()=>{
  elapsed.current=0;launched.current=false
  if(body.current){body.current.setBodyType(2,true);body.current.setTranslation({x:position[0],y:position[1],z:position[2]},true);body.current.setRotation({x:0,y:0,z:0,w:1},true);body.current.setLinvel({x:0,y:0,z:0},true);body.current.setAngvel({x:0,y:0,z:0},true)}
 },[roundKey,active,position])
 useFrame((_,dt)=>{
  if(!active||!body.current)return
  elapsed.current+=dt
  if(elapsed.current<delay)return
  if(!launched.current){launched.current=true;body.current.setBodyType(0,true);body.current.setLinvel({x:(Math.random()-.5)*.18,y:1.25,z:(Math.random()-.5)*.18},true);body.current.setAngvel({x:0,y:30,z:0},true)}
  const t=elapsed.current-delay
  const speed=t<2.5?30:Math.max(1.1,30*Math.exp(-(t-2.5)*.24))
  body.current.setAngvel({x:0,y:speed,z:0},true)
 })
 return <RigidBody ref={body} type="dynamic" colliders="cuboid" position={position} friction={0.82} restitution={0.16} linearDamping={0.16} angularDamping={0.04}>
  <mesh castShadow receiveShadow><cylinderGeometry args={[0.34,0.34,0.055,64]}/><meshStandardMaterial color="#e7e8e3" metalness={0.78} roughness={0.28}/></mesh>
  <mesh rotation={[Math.PI/2,0,0]} position={[0,0.029,0]}><torusGeometry args={[0.27,0.012,8,64]}/><meshStandardMaterial color="#aeb5b6" metalness={0.9} roughness={0.25}/></mesh>
  <mesh position={[0,0.031,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.19,48]}/><meshStandardMaterial color="#d2d6d3" metalness={0.8} roughness={0.3}/></mesh>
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
 const ref=useRef(), progress=useRef(0)
 useEffect(()=>{progress.current=0},[phase])
 useFrame((_,dt)=>{
  if(!ref.current)return
  const held=phase==='reach'||phase==='lift'||phase==='cover'
  const target=phase==='ready'||phase==='spin'?0:phase==='reach'?0.18:phase==='lift'?0.75:phase==='cover'?1:1
  progress.current=THREE.MathUtils.damp(progress.current,target,phase==='cover'?1.7:3.2,dt)
  // Local bowl coordinates travel from the operator's right hand to the exact table centre.
  const start=new THREE.Vector3(handSide*1.05,1.04,-1.72)
  const end=new THREE.Vector3(0,0.04,0)
  const lift=new THREE.Vector3(handSide*.42,1.65,-.85)
  const p=progress.current
  let pos
  if(p<.18)pos=start.clone().lerp(lift,p/.18)
  else pos=lift.clone().lerp(end,(p-.18)/.82)
  ref.current.position.lerp(pos,1-Math.exp(-dt*5))
  const tilt=p>.18?Math.sin(Math.min(1,(p-.18)/.82)*Math.PI)*.08:0
  ref.current.rotation.z=THREE.MathUtils.damp(ref.current.rotation.z,tilt,4,dt)
 })
 return <group ref={ref} position={[handSide*1.05,1.04,-1.72]}>
  <mesh castShadow receiveShadow><sphereGeometry args={[0.72,64,40,0,Math.PI*2,0,Math.PI*.5]}/><meshStandardMaterial color="#eee8d9" roughness={0.2} metalness={0.08} side={THREE.DoubleSide}/></mesh>
  <mesh position={[0,0.012,0]}><torusGeometry args={[0.715,0.045,16,72]}/><meshStandardMaterial color="#c69a55" metalness={0.76} roughness={0.18}/></mesh>
  <mesh position={[0,0.31,0]}><torusGeometry args={[0.34,0.012,8,48]}/><meshStandardMaterial color="#d6b36f" metalness={0.7}/></mesh>
 </group>
}

function Operator({phase,side}) {
 const torso=useRef(),head=useRef(),rightUpper=useRef(),rightLower=useRef(),rightHand=useRef(),leftUpper=useRef(),body=useRef()
 const grip=phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'
 useFrame((state,dt)=>{
  const t=state.clock.elapsedTime
  if(torso.current){torso.current.position.y=1.18+Math.sin(t*1.4)*.018;torso.current.rotation.x=THREE.MathUtils.damp(torso.current.rotation.x,phase==='cover'?-.09:0,3,dt)}
  if(head.current){head.current.rotation.y=Math.sin(t*.48)*.08;head.current.rotation.x=THREE.MathUtils.damp(head.current.rotation.x,phase==='cover'?.12:0,2,dt)}
  if(rightUpper.current){rightUpper.current.rotation.z=THREE.MathUtils.damp(rightUpper.current.rotation.z,grip?-.95:phase==='spin'?-.25:-.08,3,dt);rightUpper.current.rotation.x=THREE.MathUtils.damp(rightUpper.current.rotation.x,grip?-.35:0,3,dt)}
  if(rightLower.current){rightLower.current.rotation.z=THREE.MathUtils.damp(rightLower.current.rotation.z,grip?-.48:0,4,dt);rightLower.current.rotation.x=THREE.MathUtils.damp(rightLower.current.rotation.x,grip?-.4:0,4,dt)}
  if(rightHand.current){rightHand.current.rotation.x=THREE.MathUtils.damp(rightHand.current.rotation.x,grip?-Math.PI/2:0,4,dt)}
  if(leftUpper.current)leftUpper.current.rotation.z=THREE.MathUtils.damp(leftUpper.current.rotation.z,phase==='spin'?.42:.08,3,dt)
 })
 return <group ref={body} position={[0,0,-2.15]} rotation={[0,0,0]}>
  <mesh ref={torso} position={[0,1.18,0]} castShadow><capsuleGeometry args={[.43,.86,10,24]}/><meshStandardMaterial color={COAT} roughness={.78}/></mesh>
  <group ref={head} position={[0,2.02,0]}><mesh castShadow><sphereGeometry args={[.32,40,32]}/><meshStandardMaterial color={SKIN} roughness={.78}/></mesh><mesh position={[0,.18,-.015]}><sphereGeometry args={[.31,32,20,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#28232a"/></mesh><mesh position={[0,-.02,.29]}><sphereGeometry args={[.105,24,24]}/><meshStandardMaterial color="#30262a"/></mesh><mesh position={[-.12,.01,.29]}><sphereGeometry args={[.025,12,12]}/><meshStandardMaterial color="#211b1a"/></mesh><mesh position={[.12,.01,.29]}><sphereGeometry args={[.025,12,12]}/><meshStandardMaterial color="#211b1a"/></mesh></group>
  <mesh position={[-.22,.08,.02]}><capsuleGeometry args={[.17,.7,8,16]}/><meshStandardMaterial color="#292a37"/></mesh><mesh position={[.22,.08,.02]}><capsuleGeometry args={[.17,.7,8,16]}/><meshStandardMaterial color="#292a37"/></mesh>
  <group position={[-.39,1.58,0]} ref={leftUpper}><mesh position={[-.13,-.28,.12]} rotation={[0,0,-.22]} castShadow><capsuleGeometry args={[.13,.5,8,16]}/><meshStandardMaterial color={COAT}/></mesh><mesh position={[-.26,-.58,.2]} castShadow><sphereGeometry args={[.105,24,24]}/><meshStandardMaterial color={SKIN}/></mesh><mesh position={[-.26,-.68,.22]}><capsuleGeometry args={[.07,.12,6,10]}/><meshStandardMaterial color={SKIN}/></mesh></group>
  <group position={[.39,1.58,0]} ref={rightUpper}><mesh position={[.14,-.25,.1]} rotation={[0,0,.18]} castShadow><capsuleGeometry args={[.14,.48,8,16]}/><meshStandardMaterial color={COAT}/></mesh><group position={[.27,-.48,.14]} ref={rightLower}><mesh position={[.02,-.22,0]} castShadow><capsuleGeometry args={[.095,.42,8,16]}/><meshStandardMaterial color={SKIN}/></mesh><group position={[.04,-.46,.02]} ref={rightHand}><mesh castShadow><boxGeometry args={[.22,.075,.2]}/><meshStandardMaterial color={SKIN}/></mesh>{[-.075,-.025,.025,.075].map(x=><Finger key={x} x={x} grip={grip}/>)}<Finger x={.13} thumb grip={grip}/></group></group></group>
  <mesh position={[-.3,1.52,.02]}><sphereGeometry args={[.1,20,20]}/><meshStandardMaterial color={SKIN}/></mesh>
 </group>
}

function Table() {
 return <group>
  <mesh receiveShadow position={[0,-.24,0]}><boxGeometry args={[7,.38,4.5]}/><meshStandardMaterial color="#5b3020" roughness={.38}/></mesh>
  <mesh receiveShadow position={[0,-.045,0]}><boxGeometry args={[6.9,.035,4.4]}/><meshStandardMaterial color="#9a5c35" roughness={.3}/></mesh>
  {[-2.7,2.7].map(x=>[-1.65,1.65].map(z=><mesh key={x+':'+z} position={[x,-1.15,z]} castShadow><cylinderGeometry args={[.13,.18,1.8,16]}/><meshStandardMaterial color="#4c271c" roughness={.5}/></mesh>))}
 </group>
}

function Scene({phase,resetKey,side}) {
 const angles=SIDE_ANGLE, angle=angles[side]
 return <Canvas shadows dpr={[1,1.6]} camera={{position:[0,5.4,10],fov:38}}>
  <color attach="background" args={['#f4e8d3']}/><ambientLight intensity={.72}/><directionalLight position={[3,8,5]} intensity={2.1} castShadow shadow-mapSize={[1536,1536]}/><Environment preset="apartment"/>
  <Physics gravity={[0,-9.81,0]}>
   <Table/>
   <RigidBody type="fixed" colliders={false}><CuboidCollider args={[3.4,.08,2.15]} position={[0,-.02,0]}/></RigidBody>
   <Coin key={'coin1-'+resetKey} position={[-.48,.17,.05]} active={phase==='spin'||phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'} delay={0} roundKey={resetKey}/>
   <Coin key={'coin2-'+resetKey} position={[.48,.17,.05]} active={phase==='spin'||phase==='reach'||phase==='lift'||phase==='cover'||phase==='done'} delay={1.05} roundKey={resetKey}/>
   <group rotation={[0,angle,0]}>
    <Operator phase={phase} side={side}/>
    <Bowl phase={phase} handSide={side==='left'?-1:1}/>
   </group>
  </Physics>
  <ContactShadows position={[0,-.035,0]} opacity={.38} scale={9} blur={2.5}/>
  <OrbitControls enablePan={false} minDistance={7} maxDistance={13} target={[0,.7,0]}/>
 </Canvas>
}

export default function GameTable({room,onBack}) {
 const [phase,setPhase]=useState('ready'),[run,setRun]=useState(0),[side,setSide]=useState('front')
 useEffect(()=>{
  const durations={spin:3400,reach:650,lift:650,cover:2100}
  const next={spin:'reach',reach:'lift',lift:'cover',cover:'done'}
  if(!durations[phase])return
  const timer=setTimeout(()=>setPhase(next[phase]),durations[phase])
  return()=>clearTimeout(timer)
 },[phase,run])
 const start=()=>{setRun(v=>v+1);setPhase('spin')}
 const phaseText={ready:'操作员准备就绪',spin:'第一枚先转，第二枚紧接着高速旋转',reach:'右手手心向下，贴近碗底',lift:'右手抓稳碗底，提起并移向桌心',cover:'垂直扣碗，碗沿平稳落在桌面中央',done:'碗已扣在桌面中央'}
 return <section className="game-room">
  <header className="game-room-head"><button onClick={onBack} className="room-back">‹ 返回大厅</button><div><b>{room.label}</b><small>底分 {room.base} 分</small></div><span className="live-dot">3D 实景</span></header>
  <div className="game-stage"><Scene phase={phase} resetKey={run} side={side}/><div className="view-switch" aria-label="选择操作员方位">{[['front','正面'],['right','右侧'],['back','背面'],['left','左侧']].map(([id,label])=><button key={id} className={side===id?'chosen':''} onClick={()=>setSide(id)}>{label}</button>)}</div><div className="stage-caption"><span className="stage-dot"/>{phaseText[phase]}</div></div>
  <div className="game-controls"><div><b>押宝 · 连续动作演示</b><small>双枚五分白色硬币 · 右手掌心向下取碗 · 中央扣碗</small></div><button className="start-round" onClick={start} disabled={['spin','reach','lift','cover'].includes(phase)}>{phase==='ready'||phase==='done'?'开始演示':'动作进行中…'}</button></div>
  <p className="game-disclaimer">当前为程序化动作与物理预览；真人级面部、皮肤与动作捕捉资产仍需专用角色资源。</p>
 </section>
}
