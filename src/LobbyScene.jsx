import { Canvas } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'

function Portal({ position, color, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[1.18, 1.35, 0.28, 48]} />
        <meshStandardMaterial color="#173a66" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[1.02, 1.12, 0.08, 48]} />
        <meshStandardMaterial color="#d9a94d" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[0, 1.72, -0.12]}>
        <torusGeometry args={[0.9, 0.13, 18, 64]} />
        <meshStandardMaterial color="#f6d27c" metalness={0.85} roughness={0.18} emissive="#8c6424" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 1.72, -0.2]}>
        <circleGeometry args={[0.78, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.23} />
      </mesh>
      <mesh position={[-0.98, 1.18, -0.12]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 2.15, 16]} />
        <meshStandardMaterial color="#d9b36b" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0.98, 1.18, -0.12]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 2.15, 16]} />
        <meshStandardMaterial color="#d9b36b" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 2.7, -0.12]} castShadow>
        <boxGeometry args={[2.35, 0.2, 0.34]} />
        <meshStandardMaterial color="#e6c276" metalness={0.85} roughness={0.2} />
      </mesh>
      <Float speed={1.7} rotationIntensity={0.45} floatIntensity={0.55}>
        <mesh position={[0, 1.72, 0.15]} castShadow>
          <octahedronGeometry args={[0.36, 0]} />
          <meshStandardMaterial color={color} metalness={0.28} roughness={0.12} emissive={color} emissiveIntensity={0.5} />
        </mesh>
      </Float>
      <mesh position={[-1.18, 0.42, 0.1]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color="#ffd86e" metalness={1} roughness={0.18} />
      </mesh>
      <mesh position={[1.18, 0.42, 0.1]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color="#ffd86e" metalness={1} roughness={0.18} />
      </mesh>
    </group>
  )
}

function TreasureChest() {
  return (
    <group position={[0, 0.05, 2.35]} scale={0.82}>
      <mesh castShadow position={[0, 0.38, 0]}>
        <boxGeometry args={[1.35, 0.72, 0.82]} />
        <meshStandardMaterial color="#07518a" metalness={0.68} roughness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[1.42, 0.12, 0.9]} />
        <meshStandardMaterial color="#e5b64d" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 0.9, 0]}>
        <sphereGeometry args={[0.67, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#12639a" metalness={0.65} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.55, 0.43]}>
        <boxGeometry args={[0.22, 0.32, 0.06]} />
        <meshStandardMaterial color="#ffdc75" metalness={0.9} roughness={0.18} />
      </mesh>
    </group>
  )
}

function VaultWorld() {
  return (
    <>
      <color attach="background" args={['#061a35']} />
      <fog attach="fog" args={['#061a35', 10, 24]} />
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 9, 7]} intensity={2.1} castShadow />
      <pointLight position={[0, 4, -1]} color="#68c8ff" intensity={32} distance={14} />
      <pointLight position={[-5, 2, 2]} color="#ffd47c" intensity={18} distance={10} />
      <pointLight position={[5, 2, 2]} color="#ffd47c" intensity={18} distance={10} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[24, 18]} />
        <meshStandardMaterial color="#0a2b4e" metalness={0.62} roughness={0.3} />
      </mesh>
      <gridHelper args={[22, 22, '#9b783e', '#17466c']} position={[0, -0.07, 0]} />
      <Portal position={[-4.1, 0, -0.7]} color="#55e0b0" scale={0.82} />
      <Portal position={[0, 0, -1.2]} color="#55bfff" scale={1.03} />
      <Portal position={[4.1, 0, -0.7]} color="#b48aff" scale={0.82} />
      <TreasureChest />
      <Sparkles count={95} scale={[13, 5, 9]} size={2.2} speed={0.28} color="#ffdc8b" />
      <Sparkles count={35} scale={[9, 3, 5]} size={3} speed={0.18} color="#79d5ff" />
    </>
  )
}

export default function LobbyScene({ rooms, onEnter }) {
  return (
    <div className="vault-scene-wrap">
      <div className="vault-scene-canvas">
        <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 6.2, 13.5], fov: 43 }}>
          <VaultWorld />
        </Canvas>
      </div>
      <div className="vault-room-actions">
        {rooms.map((room) => (
          <article className={`vault-room-action ${room.tone}`} key={room.id}>
            <span>{room.label}</span>
            <small>{room.desc}</small>
            <b>底分起押 {room.base} 分</b>
            <button onClick={() => onEnter(room)}>进入宝库 <span>↗</span></button>
          </article>
        ))}
      </div>
    </div>
  )
}
