import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls, Text } from '@react-three/drei'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import * as THREE from 'three'

const GOLD = '#d9a441'

function Coin({ position, delay = 0, active }) {
  const body = useRef()
  const mesh = useRef()
  const elapsed = useRef(0)
  const [started, setStarted] = useState(false)
  useFrame((_, dt) => {
    if (!active || !body.current) return
    elapsed.current += dt
    const t = elapsed.current - delay
    if (t < 0) return
    if (!started) {
      setStarted(true)
      body.current.setBodyType(0, true)
      body.current.setLinvel({x: 0.08, y: 2.1, z: 0.03}, true)
      body.current.setAngvel({x: 0.2, y: 0.3, z: 35}, true)
    }
    if (t > 3.8) body.current.setAngvel({x: 0, y: 0, z: Math.max(0.3, 7 * Math.exp(-(t-3.8)*1.5))}, true)
  })
  useEffect(() => { elapsed.current = 0; setStarted(false); if(body.current){body.current.setBodyType(2,true);body.current.setTranslation({x:position[0],y:position[1],z:position[2]},true);body.current.setRotation({x:0,y:0,z:0,w:1},true)} }, [active, position])
  return <RigidBody ref={body} type="kinematicPosition" colliders="hull" position={position} friction={0.8} restitution={0.22} linearDamping={0.25} angularDamping={0.35}>
    <mesh ref={mesh} castShadow receiveShadow>
      <cylinderGeometry args={[0.34,0.34,0.055,64]}/>
      <meshStandardMaterial color="#e8e8e2" metalness={0.82} roughness={0.27}/>
    </mesh>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,0.029,0]}>
      <torusGeometry args={[0.27,0.012,8,64]}/>
      <meshStandardMaterial color="#aeb5b6" metalness={0.9} roughness={0.25}/>
    </mesh>
    <mesh position={[0,0.031,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[0.19,48]}/>
      <meshStandardMaterial color="#d2d6d3" metalness={0.8} roughness={0.3}/>
    </mesh>
  </RigidBody>
}

function Bowl({ phase }) {
 const ref=useRef()
 useFrame((_,dt)=>{
  if(!ref.current)return
  const target=phase==='cover'||phase==='done'?0.23:2.55
  ref.current.position.y=THREE.MathUtils.damp(ref.current.position.y,target,phase==='cover'?1.9:2.6,dt)
  ref.current.position.x=THREE.MathUtils.damp(ref.current.position.x,0,2.4,dt)
  ref.current.position.z=THREE.MathUtils.damp(ref.current.position.z,0,2.4,dt)
 })
 return <group ref={ref} position={[0,2.55,0]}>
  <mesh castShadow><sphereGeometry args={[0.78,64,40,0,Math.PI*2,0,Math.PI*0.52]}/><meshStandardMaterial color="#f2eee2" roughness={0.2} metalness={0.1} side={THREE.DoubleSide}/></mesh>
  <mesh position={[0,0.015,0]}><torusGeometry args={[0.77,0.045,16,72]}/><meshStandardMaterial color="#c69a55" metalness={0.76} roughness={0.18}/></mesh>
  <mesh position={[0,0.34,0]}><torusGeometry args={[0.38,0.012,8,48]}/><meshStandardMaterial color="#d6b36f" metalness={0.7}/></mesh>
 </group>
}
function Operator({ phase }) {
 const left=useRef(),right=useRef(),torso=useRef(),forearm=useRef(),palm=useRef(),head=useRef()
 useFrame((state,dt)=>{
  const t=state.clock.elapsedTime,cover=phase==='cover'||phase==='done'
  if(torso.current)torso.current.position.y=1.28+Math.sin(t*1.25)*0.018
  if(head.current)head.current.rotation.y=Math.sin(t*0.45)*0.07
  if(left.current){left.current.rotation.z=THREE.MathUtils.damp(left.current.rotation.z,phase==='spin'?-0.32:-0.08,4,dt);left.current.rotation.x=THREE.MathUtils.damp(left.current.rotation.x,phase==='spin'?0.18:0,4,dt)}
  if(right.current){right.current.rotation.z=THREE.MathUtils.damp(right.current.rotation.z,cover?0.72:phase==='spin'?0.3:0.08,3.2,dt);right.current.rotation.x=THREE.MathUtils.damp(right.current.rotation.x,cover?-0.5:0.05,3,dt)}
  if(forearm.current){forearm.current.position.y=THREE.MathUtils.damp(forearm.current.position.y,cover?-0.55:-0.38,3,dt);forearm.current.rotation.x=THREE.MathUtils.damp(forearm.current.rotation.x,cover?-0.8:0,3,dt)}
  if(palm.current){palm.current.rotation.x=THREE.MathUtils.damp(palm.current.rotation.x,cover?-Math.PI/2:0,3,dt);palm.current.position.y=THREE.MathUtils.damp(palm.current.position.y,cover?0.1:0,3,dt)}
 })
 const skin='#d9a47d',sleeve='#8c2430'
 return <group position={[0,0,-2.25]}>
  <mesh ref={torso} position={[0,1.28,0]} castShadow><capsuleGeometry args={[0.48,0.95,8,20]}/><meshStandardMaterial color={sleeve} roughness={0.78}/></mesh>
  <group ref={head} position={[0,2.18,0]}><mesh castShadow><sphereGeometry args={[0.36,40,32]}/><meshStandardMaterial color={skin} roughness={0.8}/></mesh><mesh position={[0,0.19,-0.02]}><sphereGeometry args={[0.34,32,20,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#29232a"/></mesh><mesh position={[0,0.02,0.32]}><sphereGeometry args={[0.12,24,24]}/><meshStandardMaterial color="#30262a"/></mesh></group>
  <group ref={left} position={[-0.43,1.75,0.05]}><mesh position={[-0.2,-0.36,0.12]} rotation={[0,0,-0.22]} castShadow><capsuleGeometry args={[0.14,0.58,8,16]}/><meshStandardMaterial color={sleeve}/></mesh><mesh position={[-0.32,-0.7,0.2]} castShadow><sphereGeometry args={[0.14,24,24]}/><meshStandardMaterial color={skin}/></mesh>{[-0.4,-0.32,-0.24,-0.16].map((x,i)=><mesh key={i} position={[x,-0.8,0.22]}><capsuleGeometry args={[0.035,0.12,5,8]}/><meshStandardMaterial color={skin}/></mesh>)}</group>
  <group ref={right} position={[0.43,1.75,0.05]}><mesh position={[0.2,-0.28,0.12]} rotation={[0,0,0.2]} castShadow><capsuleGeometry args={[0.15,0.48,8,16]}/><meshStandardMaterial color={sleeve}/></mesh><group ref={forearm} position={[0.31,-0.48,0.16]}><mesh position={[0.04,-0.2,0]} rotation={[0,0,-0.15]} castShadow><capsuleGeometry args={[0.105,0.47,8,16]}/><meshStandardMaterial color={skin}/></mesh><group ref={palm} position={[0.08,-0.46,0.04]}><mesh castShadow><boxGeometry args={[0.25,0.09,0.22]}/><meshStandardMaterial color={skin}/></mesh>{[-0.105,-0.035,0.035,0.105].map((x,i)=><mesh key={i} position={[x,-0.075,0.075]}><capsuleGeometry args={[0.027,0.13,6,10]}/><meshStandardMaterial color={skin}/></mesh>)}<mesh position={[0.15,-0.015,0.01]} rotation={[0,0,-0.8]}><capsuleGeometry args={[0.035,0.12,6,10]}/><meshStandardMaterial color={skin}/></mesh></group></group></group>
  <mesh position={[-0.24,0.15,0.05]}><boxGeometry args={[0.28,0.35,0.45]}/><meshStandardMaterial color="#292a37"/></mesh><mesh position={[0.24,0.15,0.05]}><boxGeometry args={[0.28,0.35,0.45]}/><meshStandardMaterial color="#292a37"/></mesh>
 </group>
}
function Table() {
 return <group>
  <mesh receiveShadow position={[0,-0.24,0]}><boxGeometry args={[7,0.38,4.5]}/><meshStandardMaterial color="#5b3020" roughness={0.38}/></mesh>
  <mesh receiveShadow position={[0,-0.045,0]}><boxGeometry args={[6.9,0.035,4.4]}/><meshStandardMaterial color="#9a5c35" roughness={0.3}/></mesh>
  {[-2.7,2.7].map(x=>[-1.65,1.65].map(z=><mesh key={x+':'+z} position={[x,-1.15,z]} castShadow><cylinderGeometry args={[0.13,0.18,1.8,16]}/><meshStandardMaterial color="#4c271c" roughness={0.5}/></mesh>))}
 </group>
}

function Scene({ phase, resetKey, view }) {
 const cameraPositions={front:[0,5.4,10],right:[10,5.2,0],back:[0,5.4,-10],left:[-10,5.2,0]}
 const controls=useRef()
 useFrame(({camera},dt)=>{camera.position.lerp(new THREE.Vector3(...cameraPositions[view]),1-Math.exp(-dt*2.4));if(controls.current)controls.current.target.lerp(new THREE.Vector3(0,0.7,-0.25),1-Math.exp(-dt*2.4))})
 return <Canvas shadows dpr={[1,1.6]} camera={{position:[0,5.4,10],fov:38}}><color attach="background" args={['#f4e8d3']}/><ambientLight intensity={0.7}/><directionalLight position={[3,8,5]} intensity={2.1} castShadow shadow-mapSize={[1536,1536]}/><Environment preset="apartment"/><Physics gravity={[0,-9.81,0]}><Table/><RigidBody type="fixed" colliders={false}><CuboidCollider args={[3.4,0.08,2.15]} position={[0,-0.02,0]}/></RigidBody><Coin key={'a'+resetKey} position={[-0.48,0.17,0.05]} active={phase==='spin'||phase==='cover'} delay={0}/><Coin key={'b'+resetKey} position={[0.48,0.17,0.05]} active={phase==='spin'||phase==='cover'} delay={1.45}/><Bowl phase={phase}/></Physics><Operator phase={phase}/><ContactShadows position={[0,-0.035,0]} opacity={0.38} scale={9} blur={2.5}/><OrbitControls ref={controls} enablePan={false} enableRotate={false} minDistance={7} maxDistance={13} target={[0,0.7,-0.25]}/></Canvas>
}
export default function GameTable({ room, onBack }) {
 const [phase,setPhase]=useState('ready')
 const [run,setRun]=useState(0)
 const [view,setView]=useState('front')
 useEffect(()=>{
  if(phase==='spin'){const timer=setTimeout(()=>setPhase('cover'),5200);return()=>clearTimeout(timer)}
  if(phase==='cover'){const timer=setTimeout(()=>setPhase('done'),3000);return()=>clearTimeout(timer)}
 },[phase,run])
 const start=()=>{setRun(v=>v+1);setPhase('spin')}
 const phaseText={ready:'操作员准备就绪',spin:'先后旋转两枚五分硬币',cover:'正在将碗扣到桌面中央',done:'本轮动作完成'}
 return <section className="game-room">
  <header className="game-room-head"><button onClick={onBack} className="room-back">‹ 返回大厅</button><div><b>{room.label}</b><small>底分 {room.base} 分</small></div><span className="live-dot">3D 实景</span></header>
  <div className="game-stage"><Scene phase={phase} resetKey={run} view={view}/><div className="view-switch" aria-label="切换观看方位">{[["front","正面"],["right","右侧"],["back","背面"],["left","左侧"]].map(([id,label])=><button key={id} className={view===id?"chosen":""} onClick={()=>setView(id)}>{label}</button>)}</div><div className="stage-caption"><span className="stage-dot"/>{phaseText[phase]}</div></div>
  <div className="game-controls"><div><b>押宝 · 实景演示</b><small>双枚白色五分硬币 · 碗扣桌心</small></div><button className="start-round" onClick={start}>{phase==='ready'||phase==='done'?'开始演示':'动作进行中…'}</button></div>
  <p className="game-disclaimer">当前为动作与场景开发预览，尚未接入下注、结果判定或积分结算。</p>
 </section>
}
