export function useSharedMaterials(manager: {
  setURLModifier(modifier: (url: string) => string): unknown;
}): void;
export function sharedAsset(url: string): string;
