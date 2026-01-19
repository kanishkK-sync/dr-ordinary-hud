import { useFrame, extend } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { shaderMaterial } from '@react-three/drei'

// --- Configuration ---
const FIRE_COLOR = new THREE.Color('#ff5500');
const GOLD_COLOR = new THREE.Color('#ffaa00');
const EXPLOSION_COLOR = new THREE.Color('#ffffff');

// --- Custom Shader Material for Runes (Enhanced) ---
const RuneMaterial = shaderMaterial(
    { color: new THREE.Color('#ffaa00'), time: 0, opacity: 1, distortion: 0.0 },
    // Vertex Shader
    `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
    // Fragment Shader
    `
    uniform vec3 color;
    uniform float time;
    uniform float opacity;
    uniform float distortion;
    varying vec2 vUv;
    
    // Pseudo-random
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    void main() {
      // Mandala Pattern
      vec2 center = vec2(0.5);
      vec2 pos = vUv - center;
      float r = length(pos) * 2.0;
      float a = atan(pos.y, pos.x);
      
      // Dynamic rings
      float ring = sin(r * 20.0 - time * 2.0);
      float rays = sin(a * 10.0 + time);
      
      float pattern = ring * rays;
      float intensity = smoothstep(0.2, 0.8, pattern);
      
      // Edge glow
      float edge = 1.0 - smoothstep(0.8, 1.0, r);
      
      vec3 finalColor = color + vec3(intensity * 0.5);
      
      // Distortion (Fist Shake)
      float noise = random(vUv * time) * distortion;
      
      gl_FragColor = vec4(finalColor, (intensity + noise) * edge * opacity);
    }
  `
)

extend({ RuneMaterial })

// --- Rune Ring Component ---
function RuneRing({ radius, rotationSpeed, color, isFist, isExploding }) {
    const ref = useRef()

    useFrame((state, delta) => {
        if (ref.current) {
            // 1. Rotation Logic
            let speed = rotationSpeed;
            if (isFist) speed *= 5.0; // Fast spin on fist
            ref.current.rotation.z += speed * delta;

            // 2. Scale Jitter (Vibration)
            if (isFist && !isExploding) {
                const jitter = 1.0 + Math.random() * 0.1; // 1.0 - 1.1
                ref.current.scale.setScalar(jitter);
            } else {
                ref.current.scale.setScalar(1.0);
            }

            // 3. Shader Uniforms
            ref.current.material.uniforms.time.value = state.clock.elapsedTime;
            ref.current.material.uniforms.distortion.value = isFist ? 0.5 : 0.0;
        }
    })

    return (
        <mesh ref={ref}>
            <ringGeometry args={[radius, radius + 0.15, 64]} />
            {/* @ts-ignore */}
            <runeMaterial transparent side={THREE.DoubleSide} color={color} opacity={0.8} />
        </mesh>
    )
}

// --- SparkleSystem (Orbiting) ---
function SparkleSystem({ count = 50, colors = ['orange', 'yellow'], isFist }) {
    const particles = useMemo(() => {
        return new Array(count).fill(0).map((_, i) => {
            const angle = (i / count) * Math.PI * 2;
            const radius = 1.0 + Math.random() * 0.5;
            return {
                angle,
                radius,
                speed: Math.random() * 0.5 + 0.2,
                yOffset: (Math.random() - 0.5) * 0.5
            };
        });
    }, [count]);

    const meshRefs = useRef([])

    useFrame((state, delta) => {
        particles.forEach((p, i) => {
            const mesh = meshRefs.current[i];
            if (mesh) {
                // Orbit Logic
                let speed = p.speed;
                if (isFist) speed *= 3.0; // Fast orbit

                p.angle += speed * delta;

                const x = Math.cos(p.angle) * p.radius;
                const y = Math.sin(p.angle) * p.radius + p.yOffset;

                mesh.position.set(x, y, 0);
            }
        });
    });

    return (
        <group>
            {particles.map((p, i) => (
                <mesh key={i} ref={el => meshRefs.current[i] = el}>
                    <sphereGeometry args={[0.03, 8, 8]} />
                    <meshBasicMaterial color={colors[i % colors.length]} />
                </mesh>
            ))}
        </group>
    );
}

// --- Main MagicShield Component ---
export function MagicShield({ color = "#ffaa00", isFist = false, isExploding = false }) {
    const groupRef = useRef()

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        // --- EXPLOSION ANIMATION ---
        if (isExploding) {
            // Rapid Expansion (Heavy Feel: 3.0)
            groupRef.current.scale.lerp(new THREE.Vector3(50, 50, 50), 3.0 * delta);
        } else {
            // Reset / Normal (Heavy Feel: 3.0)
            groupRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 3.0 * delta);
        }
    })

    const activeColor = isFist ? FIRE_COLOR : GOLD_COLOR;
    const finalColor = isExploding ? EXPLOSION_COLOR : activeColor;

    return (
        <group ref={groupRef}>
            <RuneRing
                radius={0.5}
                rotationSpeed={-0.5}
                color={finalColor}
                isFist={isFist}
                isExploding={isExploding}
            />
            <RuneRing
                radius={0.8}
                rotationSpeed={1.0}
                color={finalColor}
                isFist={isFist}
                isExploding={isExploding}
            />
            <SparkleSystem
                isFist={isFist}
                colors={isExploding ? ['white', 'red'] : ['orange', 'gold']}
            />
        </group>
    )
}
