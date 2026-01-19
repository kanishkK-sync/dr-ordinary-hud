import { useState, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function useSpellEngine(leftHandPos, rightHandPos) {
    const [spellState, setSpellState] = useState('IDLE') // 'IDLE' | 'CHARGED'
    const [explosions, setExplosions] = useState([])

    // Internal trackers
    const prevDist = useRef(0)
    const mergedScale = useRef(0)
    const velocityRef = useRef(0) // Export for debug UI

    // Constants
    const CLAP_DIST = 0.20; // Lowered from 0.15 (Easier)
    const RIP_VELOCITY = 0.8; // Lowered from 2.0 (Easier)

    useFrame((state, delta) => {
        // Only run logic if we have both hands
        if (leftHandPos.current && rightHandPos.current) {
            const dist = leftHandPos.current.distanceTo(rightHandPos.current);
            // Calculate velocity (positive = separating, negative = closing)
            // We want absolute speed of separation? 
            // Actually (dist - prev) / delta gives signed rate of change.
            // Positive = moving apart.
            const velocity = (dist - prevDist.current) / delta;
            velocityRef.current = velocity;

            // --- SERAPHIM LOGIC (Defense/Charge) ---
            if (spellState === 'IDLE') {
                if (dist < CLAP_DIST) {
                    setSpellState('CHARGED');
                    console.log("🔊 AUDIO TRIGGER: Shield Charged (Clapped)!");
                }
            }

            // --- CRIMSON BOMB LOGIC (Offense) ---
            if (spellState === 'CHARGED') {
                // Check for Rip
                // Must be moving apart fast
                if (velocity > RIP_VELOCITY) {
                    // TRIGGER EXPLOSION
                    const center = new THREE.Vector3().addVectors(leftHandPos.current, rightHandPos.current).multiplyScalar(0.5);
                    triggerExplosion(center);
                    console.log("🔊 AUDIO TRIGGER: Bomb Detonated!");
                    setSpellState('IDLE');
                } else if (dist > 0.4) {
                    // Just separate normally if slow (abort charge)
                    setSpellState('IDLE');
                }
            }

            prevDist.current = dist;
        } else {
            // Lost a hand, reset safely
            if (spellState === 'CHARGED') setSpellState('IDLE');
        }

        // --- ANIMATION LOGIC ---
        // Animate scale for Merged Shield (Charged State)
        const targetScale = spellState === 'CHARGED' ? 3.0 : 0.0;
        // Pop effect: Fast spring
        mergedScale.current = THREE.MathUtils.lerp(mergedScale.current, targetScale, 10 * delta);
    })

    const triggerExplosion = (pos) => {
        // Explosion logic...
        const id = Math.random();
        setExplosions(prev => [...prev, { id, pos }]);
    }

    const removeExplosion = (id) => {
        setExplosions(prev => prev.filter(e => e.id !== id));
    }

    return {
        spellState,
        mergedScale,
        explosions,
        removeExplosion,
        velocityRef, // Expose for UI
        distRef: prevDist // Expose for UI
    }
}
