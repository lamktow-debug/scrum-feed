/** Phím bổ trợ theo nền tảng: ⌘ trên macOS, Ctrl trên Windows/Linux. */
export const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = IS_MAC ? '⌘' : 'Ctrl+'
export const isMod = (e: KeyboardEvent): boolean => (IS_MAC ? e.metaKey : e.ctrlKey)
