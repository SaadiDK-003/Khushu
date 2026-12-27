// Only a positive Android restriction signal warrants a warning.
// Battery Saver, a missing native bridge or a failed query are not evidence.
export function batteryWarning(enabled: boolean, restricted: boolean | null) {
  return enabled && restricted === true;
}

export async function readRestriction(
  bridge: { isBackgroundRestricted?: () => Promise<boolean> } | null,
): Promise<boolean | null> {
  try {
    const result = await bridge?.isBackgroundRestricted?.();
    return typeof result === "boolean" ? result : null;
  } catch {
    return null;
  }
}
