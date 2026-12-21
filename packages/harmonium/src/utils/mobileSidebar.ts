import * as React from 'react'

/**
 * Set inside AppShell's mobile sidebar drawer to a function that closes it.
 * `Sidebar` ignores `collapsed` there, and `SidebarItem` calls it when
 * activated. Kept out of AppShell.tsx so Sidebar doesn't bundle Base UI
 * Dialog.
 */
export const MobileSidebarContext = React.createContext<(() => void) | null>(
  null,
)
