import L from "leaflet";

/**
 * Geoman reads the global `L` binding. Leaflet's ESM build does not assign it,
 * and Vite 8 can bundle that ESM entry, so publish the imported namespace first.
 */
const globalScope = globalThis as typeof globalThis & { L?: typeof L };
globalScope.L = L;

export default L;
