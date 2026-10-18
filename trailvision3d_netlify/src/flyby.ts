import * as Cesium from 'cesium';
import { makeFlightPath, liftFlightPath, flightPose, easeFlight } from './flybyPath.mjs';
type Pose = {
    camera: number[];
    target: number[];
};
type State = 'idle' | 'preparing' | 'playing' | 'paused';
export function createFlyby(options: {
    viewer: () => Cesium.Viewer;
    terrain: () => boolean;
    progress: (fraction: number, seconds: number) => void;
    state: (state: State, message: string) => void;
}) {
    let generation = 0, state: State = 'idle', poses: Pose[] = [], elapsed = 0, duration = 0;
    let smoothCamera: Cesium.Cartesian3 | undefined, smoothTarget: Cesium.Cartesian3 | undefined;
    const cameraWorld = new Cesium.Cartesian3(), targetWorld = new Cesium.Cartesian3(), direction = new Cesium.Cartesian3(), up = new Cesium.Cartesian3();
    function notify(message: string) { options.state(state, message); }
    function cancel(message = 'Przelot zakończony. Możesz dalej zwiedzać mapę.') {
        if (state === 'idle')
            return;
        ++generation;
        state = 'idle';
        poses = [];
        smoothCamera = undefined;
        smoothTarget = undefined;
        options.viewer().camera.cancelFlight();
        options.viewer().camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
        notify(message);
    }
    function render(fraction: number, dt: number) {
        const viewer = options.viewer(), pose = flightPose(poses, fraction) as Pose;
        Cesium.Cartesian3.fromDegrees(pose.camera[0], pose.camera[1], pose.camera[2], undefined, cameraWorld);
        Cesium.Cartesian3.fromDegrees(pose.target[0], pose.target[1], pose.target[2], undefined, targetWorld);
        const alpha = 1 - Math.exp(-5 * dt);
        if (!smoothCamera || !smoothTarget) {
            smoothCamera = Cesium.Cartesian3.clone(cameraWorld);
            smoothTarget = Cesium.Cartesian3.clone(targetWorld);
        }
        else {
            Cesium.Cartesian3.lerp(smoothCamera, cameraWorld, alpha, smoothCamera);
            Cesium.Cartesian3.lerp(smoothTarget, targetWorld, alpha, smoothTarget);
        }
        const cartographic = Cesium.Cartographic.fromCartesian(smoothCamera), ground = viewer.scene.globe.getHeight(cartographic);
        if (ground !== undefined && cartographic.height < ground + 200) {
            cartographic.height = ground + 200;
            Cesium.Cartographic.toCartesian(cartographic, undefined, smoothCamera);
        }
        Cesium.Cartesian3.subtract(smoothTarget, smoothCamera, direction);
        Cesium.Cartesian3.normalize(direction, direction);
        Cesium.Ellipsoid.WGS84.geodeticSurfaceNormal(smoothCamera, up);
        viewer.camera.setView({ destination: smoothCamera, orientation: { direction, up } });
    }
    async function start(points: number[][]) {
        cancel('');
        if (!options.terrain()) {
            notify('Poczekaj na wczytanie terenu 3D i ponów przelot.');
            return;
        }
        const ticket = ++generation;
        state = 'preparing';
        notify('Przygotowywanie przelotu i wysokości terenu…');
        let timeout: ReturnType<typeof setTimeout> | undefined;
        try {
            const path = makeFlightPath(points);
            duration = path.duration;
            elapsed = 0;
            const viewer = options.viewer(), provider = viewer.terrainProvider;
            const positions = path.poses.flatMap(p => [Cesium.Cartographic.fromDegrees(p.camera[0], p.camera[1]), Cesium.Cartographic.fromDegrees(p.target[0], p.target[1])]);
            const prepare = async () => { const heights: number[] = []; for (let offset = 0; offset < positions.length; offset += 128) {
                if (ticket !== generation)
                    return;
                const result = await Cesium.sampleTerrainMostDetailed(provider, positions.slice(offset, offset + 128));
                if (ticket !== generation)
                    return;
                heights.push(...result.map(p => p.height));
            } return liftFlightPath(path.poses, heights) as Pose[]; };
            const prepared = await Promise.race([prepare(), new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('Przygotowanie trwa zbyt długo. Sprawdź połączenie i spróbuj ponownie.')), 25000); })]);
            if (ticket !== generation || !prepared)
                return;
            clearTimeout(timeout);
            poses = prepared;
            viewer.camera.cancelFlight();
            viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
            // Warm only the first visible view, never request the whole imagery corridor.
            const first = Cesium.Cartesian3.fromDegrees(...poses[0].camera as [
                number,
                number,
                number
            ]);
            const aim = Cesium.Cartesian3.fromDegrees(...poses[0].target as [
                number,
                number,
                number
            ]);
            const firstDirection = Cesium.Cartesian3.normalize(Cesium.Cartesian3.subtract(aim, first, new Cesium.Cartesian3()), new Cesium.Cartesian3());
            await new Promise<void>(resolve => viewer.camera.flyTo({ destination: first, orientation: { direction: firstDirection, up: Cesium.Ellipsoid.WGS84.geodeticSurfaceNormal(first, new Cesium.Cartesian3()) }, duration: 1.5, complete: resolve, cancel: resolve }));
            if (ticket !== generation)
                return;
            render(0, 0);
            const started = performance.now();
            await new Promise<void>(resolve => { const check = () => { if (ticket !== generation || viewer.scene.globe.tilesLoaded || performance.now() - started > 4000)
                resolve();
            else
                setTimeout(check, 100); }; check(); });
            if (ticket !== generation)
                return;
            state = 'playing';
            notify('Przelot filmowy · pauza przyciskiem, ruch mapy kończy przelot.');
            options.progress(0, duration);
        }
        catch (error) {
            if (ticket === generation)
                cancel(error instanceof Error ? error.message : 'Nie udało się przygotować przelotu. Spróbuj ponownie.');
        }
        finally {
            clearTimeout(timeout);
        }
    }
    function tick(dt: number) { if (state !== 'playing')
        return; elapsed = Math.min(duration, elapsed + Math.max(0, Math.min(.1, dt))); const f = easeFlight(elapsed / duration); render(f, dt); options.progress(f, duration - elapsed); if (elapsed >= duration) {
        render(1, 1);
        cancel('Koniec przelotu. Odtwórz ponownie lub zwiedzaj mapę.');
    } }
    function pause() { if (state === 'playing') {
        state = 'paused';
        notify('Przelot wstrzymany. Wybierz „Wznów przelot”.');
    } }
    function toggle() { if (state === 'playing')
        pause();
    else if (state === 'paused') {
        state = 'playing';
        notify('Przelot filmowy wznowiony.');
    } }
    return { start, cancel, tick, pause, toggle, active: () => state !== 'idle', state: () => state };
}
