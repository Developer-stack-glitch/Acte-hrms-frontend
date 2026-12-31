import confetti from 'canvas-confetti';

/**
 * Fires a full-screen confetti pop blast using a dedicated overlay canvas
 * mounted directly on document.body so it can never be hidden or clipped.
 */
export function fireCelebrationBlast(durationMs = 5000) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let canvas = document.getElementById('hrm-celebration-canvas');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'hrm-celebration-canvas';
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100vw';
        canvas.style.height = '100vh';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '2147483647';
        document.body.appendChild(canvas);
    }

    let shoot;
    try {
        shoot = confetti.create(canvas, { resize: true, useWorker: false });
    } catch {
        shoot = confetti;
    }

    const animationEnd = Date.now() + durationMs;
    const defaults = {
        startVelocity: 35,
        spread: 360,
        ticks: 70,
        zIndex: 2147483647,
        disableForReducedMotion: false,
    };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const fireBurst = (count) => {
        try {
            shoot({
                ...defaults,
                particleCount: count,
                origin: { x: randomInRange(0.1, 0.35), y: Math.random() * 0.4 + 0.1 },
            });
            shoot({
                ...defaults,
                particleCount: count,
                origin: { x: randomInRange(0.65, 0.9), y: Math.random() * 0.4 + 0.1 },
            });
        } catch (err) {
            console.warn('[Celebration] Confetti burst error:', err);
        }
    };

    // Immediate opening pop blast
    fireBurst(60);

    const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) {
            clearInterval(interval);
            // Clean up overlay canvas after remaining particles fade out
            setTimeout(() => {
                if (canvas && canvas.parentNode && !document.querySelector('[data-celebration-active="true"]')) {
                    try {
                        canvas.parentNode.removeChild(canvas);
                    } catch {
                        // ignore
                    }
                }
            }, 2500);
            return;
        }

        const particleCount = Math.max(12, Math.round(45 * (timeLeft / durationMs)));
        fireBurst(particleCount);
    }, 280);
}
