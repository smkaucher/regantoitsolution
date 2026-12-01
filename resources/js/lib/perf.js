/* One rule for "this visitor is on a slow network or a weak device", exactly the rule the 3D laptop always used: Data Saver
   or a 2G connection, under 4 GB memory, or under 4 CPU cores. For those visitors the heavy 3D (Three.js) is skipped and
   a light version is shown; everyone else gets the full 3D laptop and robot as before. */
/* Only Data Saver or a 2G connection: the robot stays a plain button there (no Three.js download at all).
   Weak devices on a normal connection still get the robot, in its lighter 3D (see robot3d.js). */
export function slowNet() {
    try {
        const c = navigator.connection || {};
        return !!(c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
    } catch (e) {
        return false;
    }
}

export function lowEnd() {
    try {
        const c = navigator.connection || {};
        if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return true;
        return !!((navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4));
    } catch (e) {
        return false;
    }
}
