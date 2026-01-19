import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function ExplosionEffect({ position, onComplete }) {
    const points = useRef()
    const count = 200

    const [positions, motion] = useMemo(() => {
        const pos = new Float32Array(count * 3)
        const mot = []

        for (let i = 0; i < count; i++) {
            // Start at center (0,0,0 relative to group)
            pos[i * 3] = 0
            pos[i * 3 + 1] = 0
            pos[i * 3 + 2] = 0

            // Explosion direction (spherical)
            const theta = Math.random() * Math.PI * 2
            const phi = Math.acos(2 * Math.random() - 1)

            const speed = 2.0 + Math.random() * 3.0 // High speed

            mot.push({
                dir: new THREE.Vector3(
                    Math.sin(phi) * Math.cos(theta),
                    Math.sin(phi) * Math.sin(theta),
                    Math.cos(phi)
                ),
                speed: speed,
                life: 1.0
            })
        }
        return [pos, mot]
    }, [])

    useFrame((state, delta) => {
        if (!points.current) return;

        const positionsAttr = points.current.geometry.attributes.position;
        const currentPositions = positionsAttr.array;
        let aliveCount = 0;

        for (let i = 0; i < count; i++) {
            const m = motion[i];

            if (m.life <= 0) continue;

            aliveCount++;
            m.life -= delta * 1.5; // Fade out fast (approx 0.6s)

            // Move
            currentPositions[i * 3] += m.dir.x * m.speed * delta;
            currentPositions[i * 3 + 1] += m.dir.y * m.speed * delta;
            currentPositions[i * 3 + 2] += m.dir.z * m.speed * delta;
        }

        positionsAttr.needsUpdate = true;

        // Update opacity/scale if possible?
        // PointsMaterial doesn't support per-vertex opacity easily without custom shader.
        // We'll just fade the whole group or rely on lifetime logic for removal.
        if (points.current.material) {
            // Fade out global opacity based on approximate life?
            // Since particles die at different rates, this is rough, but okay for an explosion.
            points.current.material.opacity = Math.max(0, points.current.material.opacity - delta * 1.0);
        }

        if (aliveCount === 0 && onComplete) {
            onComplete();
        }
    })

    return (
        <group position={position}>
            <points ref={points}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={count}
                        array={positions}
                        itemSize={3}
                    />
                </bufferGeometry>
                <pointsMaterial
                    size={0.5}
                    color="#ffaa00"
                    transparent
                    opacity={0.8}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </points>
        </group>
    )
}
