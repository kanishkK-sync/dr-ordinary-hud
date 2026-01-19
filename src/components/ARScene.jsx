import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { useHandTracking } from '../hooks/useHandTracking'
import { HandManager } from './HandManager'
import { EffectComposer, Bloom } from '@react-three/postprocessing'

export function ARScene() {
    const videoRef = useRef(null)
    const { landmarks, handedness, loading } = useHandTracking(videoRef)

    const handCount = landmarks ? landmarks.length : 0;
    const trackingActive = !loading && handCount >= 0 ? "YES" : "NO";

    return (
        <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
            {/* Webcam Background */}
            <video
                ref={videoRef}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    zIndex: 0,
                    transform: 'scaleX(-1)'
                }}
            />

            {/* Simple Debug Overlay */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                zIndex: 1000,
                background: 'rgba(0,0,0,0.5)',
                color: 'lime',
                padding: '20px',
                fontFamily: 'monospace',
                fontSize: '20px',
                pointerEvents: 'none'
            }}>
                <div>TRACKING ACTIVE: {loading ? "INITIALIZING..." : "YES"}</div>
                <div id="debug-overlay-content">WAITING FOR HANDS...</div>
            </div>

            {/* 3D Canvas */}
            <Canvas
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    zIndex: 1,
                    pointerEvents: 'none'
                }}
                gl={{ alpha: true }}
                camera={{ position: [0, 0, 5], fov: 50 }}
            >
                <ambientLight intensity={0.8} />
                <pointLight position={[10, 10, 10]} />

                <HandManager landmarks={landmarks} handedness={handedness} />

                <EffectComposer>
                    <Bloom luminanceThreshold={0.5} luminanceSmoothing={0.9} height={300} intensity={2.0} />
                </EffectComposer>
            </Canvas>
        </div>
    )
}
