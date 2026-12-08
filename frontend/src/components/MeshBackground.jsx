import { MeshGradient } from "@paper-design/shaders-react";
import { useEffect, useState } from "react";

// Animated mesh-gradient background.
// Kept light on purpose: the gradient is soft, so it is drawn at a low
// resolution and scaled up (looks the same, far less GPU work), and the
// animation pauses when the tab is hidden or the user prefers reduced motion.
export default function MeshBackground({
    colors = ["#72b9bb", "#b5d9d9", "#ffd1bd", "#ffebe0", "#8cc5b8", "#dbf4a4"],
    distortion = 0.8,
    swirl = 0.6,
    speed = 0.25,
    offsetX = 0.08,
}) {
    const [animate, setAnimate] = useState(true);
    const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

    useEffect(() => {
        const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    useEffect(() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setAnimate(!document.hidden && !reduced.matches);
        update();
        document.addEventListener("visibilitychange", update);
        reduced.addEventListener("change", update);
        return () => {
            document.removeEventListener("visibilitychange", update);
            reduced.removeEventListener("change", update);
        };
    }, []);

    return (
        <div className="fixed inset-0 -z-10 pointer-events-none">
            <MeshGradient
                width={size.width}
                height={size.height}
                colors={colors}
                distortion={distortion}
                swirl={swirl}
                grainMixer={0}
                grainOverlay={0}
                speed={animate ? speed : 0}
                offsetX={offsetX}
                minPixelRatio={0.5}
                maxPixelCount={480 * 270}
            />
            {/* Dark tint for contrast */}
            <div className="absolute inset-0 bg-black/20" />
        </div>
    );
}
