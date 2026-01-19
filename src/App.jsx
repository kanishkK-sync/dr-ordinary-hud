import React, { useRef, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { useHandTracking } from './hooks/useHandTracking'
import { HandManager } from './components/HandManager'

// Sanity Check Cube
function SanityCube() {
  const meshRef = useRef()
  // Simple rotation
  React.useEffect(() => {
    let frameId
    const animate = () => {
      if (meshRef.current) {
        meshRef.current.rotation.x += 0.01
        meshRef.current.rotation.y += 0.01
      }
      frameId = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(frameId)
  }, [])

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshBasicMaterial color="red" wireframe />
    </mesh>
  )
}

function App() {
  const videoRef = useRef(null)
  const { landmarks, handedness, loading } = useHandTracking(videoRef)

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      {/* Layer 1: Webcam */}
      <video ref={videoRef} autoPlay playsInline muted style={{ transform: 'scaleX(-1)' }} />

      {/* Debug Overlay */}
      <div id="debug-overlay">
        <div>STATUS: {loading ? "INITIALIZING..." : "ACTIVE"}</div>
        <div>HANDS: {landmarks.length}</div>
      </div>

      {/* Layer 2: 3D Scene */}
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ alpha: true }}
        style={{ position: 'absolute', top: 0, left: 0, zIndex: 2 }}
      >
        <ambientLight intensity={1} />
        <pointLight position={[10, 10, 10]} />

        {/* LOGIC: If Hands -> Show Magic. If No Hands -> Show Cube */}
        {landmarks.length > 0 ? (
          <HandManager landmarks={landmarks} handedness={handedness} />
        ) : (
          <SanityCube />
        )}
      </Canvas>
    </div>
  )
}

export default App
