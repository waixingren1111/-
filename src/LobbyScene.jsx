import { Canvas } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'

function RoomInterior({ accent }) {
  return (
    <>
      <color attach="background" args={['#071a30']} />
      <fog attach="fog" args={['#071a30', 9, 19]} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={['#c8e7ff', '#18243a', 1.1]} />
      <spotLight position={[0, 7, 3]} angle={0.62} penumbra={0.55} intensity={95} color={accent} castShadow />
      <pointLight position={[0, 3, -2]} intensity={22} distance={10} color={accent} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 9]} />
        <meshStandardMaterial color="#173654" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.25, -4.35]} receiveShadow>
        <boxGeometry args={[10, 4.5, 0.25]} />
        <meshStandardMaterial color="#102d49" metalness={0.35} roughness={0.58} />
      </mesh>
      <mesh position={[-4.85, 2.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[8.7, 4.4, 0.25]} />
        <meshStandardMaterial color="#0c2944" metalness={0.3} roughness={0.62} />
      </mesh>
      <mesh position={[4.85, 2.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[8.7, 4.4, 0.25]} />
        <meshStandardMaterial color="#0c2944" metalness={0.3} roughness={0.62} />
      </mesh>
      {[-3.7, 3.7].map((x) => (
        <group key={x} position={[x, 0, -3.95]}>
          <mesh position={[0, 1.7, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.24, 3.4, 20]} />
            <meshStandardMaterial color="#d9b66f" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 3.45, 0]}>
            <cylinderGeometry args={[0.48, 0.48, 0.16, 24]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} metalness={0.5} />
          </mesh>
        </group>
      ))}
      <group position={[0, 0, -3.75]}>
        <mesh position={[0, 2.35, 0]}>
          <boxGeometry args={[5.8, 0.16, 0.25]} />
          <meshStandardMaterial color="#e2bd70" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.35, 0.04]}>
          <planeGeometry args={[4.8, 2.2]} />
          <meshBasicMaterial color={accent} transparent opacity={0.18} />
        </mesh>
        <mesh position={[0, 1.35, 0.12]}>
          <torusGeometry args={[1.05, 0.09, 14, 48]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} metalness={0.65} />
        </mesh>
      </group>
      <group position={[0, 0.12, 1.15]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[1.35, 1.5, 0.35, 48]} />
          <meshStandardMaterial color="#d8ad5e" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <cylinderGeometry args={[1.08, 1.18, 0.1, 48]} />
          <meshStandardMaterial color="#173d5c" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow>
          <dodecahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.55} metalness={0.35} roughness={0.16} />
        </mesh>
      </group>
      <Float speed={1.2} floatIntensity={0.25} rotationIntensity={0.18}>
        <mesh position={[2.6, 2.4, -1.8]}>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color="#ffdb86" emissive="#ffbd55" emissiveIntensity={0.8} />
        </mesh>
      </Float>
      <Sparkles count={28} scale={[8, 4, 7]} size={1.7} speed={0.2} color={accent} />
    </>
  )
}

export default function LobbyScene({ rooms, onEnter }) {
  return (
    <div className="vault-room-grid">
      {rooms.map((room) => (
        <article className={`vault-room-card ${room.tone}`} key={room.id}>
          <div className="vault-room-3d">
            <Canvas shadows dpr={[1, 1.5]} camera={{ position: [6.8, 4.6, 8.8], fov: 43 }}>
              <RoomInterior accent={room.accent} />
            </Canvas>
            <span className="vault-room-scene-label">3D 实景空间</span>
          </div>
          <div className="vault-room-info">
            <span className="vault-room-kicker">TREASURE ROOM</span>
            <h3>{room.label}</h3>
            <p>{room.desc}</p>
            <div className="vault-room-base"><span>底分起押</span><b>{room.base}</b><span>积分</span></div>
            <button onClick={() => onEnter(room)}>进入房间 <span>↗</span></button>
          </div>
        </article>
      ))}
    </div>
  )
}
