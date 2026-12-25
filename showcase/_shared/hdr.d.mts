export function loadHDR<T>(loader: { loadAsync(url: string): Promise<T> }, url: string): Promise<T>;
export function unpackHDR(buffer: ArrayBuffer): Uint8Array;
