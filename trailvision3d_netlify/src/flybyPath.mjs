const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const easeFlight = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function makeFlightPath(points) {
    if (points.length < 2 || points.some(p => !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[1]) >= 85 || Math.abs(p[0]) > 180))
        throw new Error('Nieprawidłowa trasa');
    const distances = [0];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], h = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2;
        distances.push(distances[i - 1] + 12742000 * Math.asin(Math.sqrt(clamp(h, 0, 1))));
    }
    const length = distances.at(-1);
    if (length < 20)
        throw new Error('Przelot wymaga trasy dłuższej niż 20 m');
    function sample(d) { d = clamp(d, 0, length); let lo = 1, hi = points.length - 1; while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (distances[mid] < d)
            lo = mid + 1;
        else
            hi = mid;
    } const a = points[lo - 1], b = points[lo], t = (d - distances[lo - 1]) / (distances[lo] - distances[lo - 1] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    function smooth(d) { const s = [-160, -80, 0, 80, 160].map(offset => sample(d + offset)); return [0, 1].map(axis => s.reduce((sum, p, i) => sum + p[axis] * [1, 2, 3, 2, 1][i], 0) / 9); }
    const count = clamp(Math.ceil(length / 100) + 1, 32, 320), poses = [];
    for (let i = 0; i < count; i++) {
        const d = length * i / (count - 1), p = smooth(d), before = smooth(d - 220), after = smooth(d + 220), cos = Math.cos(p[1] * RAD), east = (after[0] - before[0]) * cos, north = after[1] - before[1], norm = Math.hypot(east, north) || 1;
        poses.push({ camera: [p[0] - east / norm * 650 / (111320 * cos), p[1] - north / norm * 650 / 111320], target: smooth(d + 300) });
    }
    return { poses, length, duration: clamp(length / 180, 25, 100) };
}
export function liftFlightPath(poses, heights) {
    if (heights.length !== poses.length * 2 || heights.some(h => !Number.isFinite(h)))
        throw new Error('Niepełne dane wysokości terenu');
    return poses.map((pose, i) => { let roof = -Infinity; for (let j = Math.max(0, i - 3); j <= Math.min(poses.length - 1, i + 3); j++)
        roof = Math.max(roof, heights[2 * j], heights[2 * j + 1]); return { camera: [...pose.camera, roof + 450], target: [...pose.target, heights[2 * i + 1] + 35] }; });
}
export function flightPose(poses, fraction) { const position = clamp(fraction, 0, 1) * (poses.length - 1), i = Math.min(poses.length - 2, Math.floor(position)), t = position - i; return Object.fromEntries(['camera', 'target'].map(key => [key, poses[i][key].map((value, axis) => value + (poses[i + 1][key][axis] - value) * t)])); }
