import { useThree, useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { MagicShield } from './MagicShield'
import React from 'react'

// --- Configuration ---
const CAMERA_FOV = 50;

// Helper to project 2D to 3D
const projectTo3D = (normalizedX, normalizedY, depth, viewport) => {
    const visibleHeight = 2 * depth * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
    const visibleWidth = visibleHeight * viewport.aspect;
    const x = (normalizedX - 0.5) * visibleWidth;
    const y = -(normalizedY - 0.5) * visibleHeight;
    return new THREE.Vector3(-x, y, 0);
}

// --- Gesture Detection ---
const isFist = (landmarks) => {
    // Simple Heuristic: Average distance from wrist (0) to finger tips (8, 12, 16, 20)
    // If tips are close to wrist, it's a fist.
    const wrist = landmarks[0];
    const tips = [8, 12, 16, 20];

    let avgDist = 0;
    tips.forEach(idx => {
        const tip = landmarks[idx];
        const d = Math.sqrt(
            Math.pow(tip.x - wrist.x, 2) +
            Math.pow(tip.y - wrist.y, 2)
        );
        avgDist += d;
    });
    avgDist /= tips.length;

    // Threshold for Fist
    return avgDist < 0.15;
}

// RE-WRITING HandManager export
export function HandManager({ landmarks, handedness }) {
    // --- Global Logic (Double Fist Bomb) ---
    const { isExploding, fistMap } = useMemo(() => {
        let detectedExplosion = false;
        const currentFists = [];

        // 1. Detect Fists individually
        landmarks.forEach((lms, i) => {
            if (isFist(lms)) {
                currentFists.push(i); // Store index of hand that is a fist
            }
        });

        // 2. Check Double Fist Bomb Condition
        if (currentFists.length >= 2) {
            // We have at least 2 fists. Check distance between them.
            // (Assuming index 0 and 1 are the two hands)
            const handA = landmarks[currentFists[0]][0]; // Wrist A
            const handB = landmarks[currentFists[1]][0]; // Wrist B

            // Simple 2D distance check (normalized coords)
            const dist = Math.sqrt(Math.pow(handA.x - handB.x, 2) + Math.pow(handA.y - handB.y, 2));

            if (dist < 0.2) {
                detectedExplosion = true;
            }
        }

        return {
            isExploding: detectedExplosion,
            fistMap: currentFists // indices of hands that are fists
        };
    }, [landmarks]);

    // Side Effect: Audio Trigger
    React.useEffect(() => {
        if (isExploding) {
            console.log('BOOM');
        }
    }, [isExploding]);

    // We map detected hands to components
    return (
        <>
            {landmarks.map((lms, i) => {
                const label = handedness[i][0].categoryName;
                const isHandFist = fistMap.includes(i);

                return (
                    <TrackedHand
                        key={i}
                        landmarks={lms}
                        label={label}
                        isFist={isHandFist}
                        isExploding={isExploding && isHandFist} // Only explode if part of the gesture? Or global?
                        // Actually, if exploding, BOTH should explode visuals.
                        // But we can pass global isExploding
                        globalExploding={isExploding}
                    />
                )
            })}
        </>
    )
}

function TrackedHand({ landmarks, isFist, globalExploding }) {
    const { viewport, camera } = useThree()
    const group = useRef()

    useFrame((state) => {
        if (!group.current || !landmarks) return;

        const depth = camera.position.z;
        const wrist = landmarks[0];
        const pos = projectTo3D(wrist.x, wrist.y, depth, viewport);
        // Smoothing: Lower factor = smoother, heavier feel (0.5 -> 0.15)
        group.current.position.lerp(pos, 0.15);
    })

    return (
        <group ref={group}>
            <MagicShield
                isPinching={false} // Deprecated or derived? Keeping false for now to focus on Fist/Bomb
                isFist={isFist}
                isExploding={globalExploding}
            />
        </group>
    )
}
