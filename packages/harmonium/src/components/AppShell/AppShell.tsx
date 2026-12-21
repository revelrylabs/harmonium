import * as React from 'react'
import {Dialog as BaseDialog} from '@base-ui/react/dialog'
import {clsx} from 'clsx'
import {breakpoints} from '../../tokens/breakpoints'
import {BannerContext} from '../../utils/landmark'
import {MobileSidebarContext} from '../../utils/mobileSidebar'
import styles from './AppShell.module.css'

/** Below the md breakpoint; matches the `767.98px` media query in the CSS. */
const MOBILE_QUERY = `(max-width: ${breakpoints.md - 0.02}px)`

function getMediaQueryList(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(MOBILE_QUERY)
    : null
}

function subscribeToMobile(onChange: () => void) {
  const list = getMediaQueryList()
  list?.addEventListener('change', onChange)
  return () => list?.removeEventListener('change', onChange)
}

const CloseIcon = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

/** Whether the viewport is below md. False on the server and in the first hydration pass. */
function useIsMobile() {
  return React.useSyncExternalStore(
    subscribeToMobile,
    () => getMediaQueryList()?.matches ?? false,
    () => false,
  )
}

interface AppShellContextValue {
  mobile: boolean
  /** Whether the mobile drawer is open */
  open: boolean
  setSidebarOpen: (open: boolean) => void
  /** Links AppShellMenuButton to the drawer's Dialog.Root in AppShellSidebar */
  handle: BaseDialog.Handle<unknown>
}

const AppShellContext = React.createContext<AppShellContextValue | null>(null)

export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Whether the sidebar is collapsed */
  sidebarCollapsed?: boolean
  /**
   * Whether the sidebar drawer is open below the md breakpoint (768px)
   * (controlled). Ignored at wider screens, where the sidebar is always shown.
   */
  sidebarOpen?: boolean
  /**
   * Whether the sidebar drawer starts open below the md breakpoint
   * (uncontrolled).
   */
  defaultSidebarOpen?: boolean
  /**
   * Called when the sidebar drawer asks to open or close: the
   * `AppShellMenuButton`, Escape, a backdrop click, activating a
   * `SidebarItem` in the drawer, or the screen growing past md.
   */
  onSidebarOpenChange?: (open: boolean) => void
}

/**
 * Page layout grid with header, sidebar, main and footer areas.
 * `sidebarCollapsed` narrows the sidebar column to 60px. Below 768px the
 * areas stack and the sidebar becomes a modal drawer from the left, opened
 * by an `AppShellMenuButton`. Activating a `SidebarItem` in the drawer closes
 * it; with `sidebarOpen` + `onSidebarOpenChange` you control it, e.g. to
 * close it on navigation.
 *
 * @category Layout
 * @example
 * <AppShell sidebarCollapsed={collapsed}>
 *   <AppShellHeader>
 *     <TopBar>
 *       <TopBarSection><AppShellMenuButton /><strong>Acme</strong></TopBarSection>
 *     </TopBar>
 *   </AppShellHeader>
 *   <AppShellSidebar><Sidebar collapsed={collapsed}>…</Sidebar></AppShellSidebar>
 *   <AppShellMain>{children}</AppShellMain>
 *   <AppShellFooter>© 2026</AppShellFooter>
 * </AppShell>
 */
export const AppShell =React.forwardRef<HTMLDivElement, AppShellProps>(
  (
    {
      sidebarCollapsed,
      sidebarOpen,
      defaultSidebarOpen = false,
      onSidebarOpenChange,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const mobile = useIsMobile()
    const [uncontrolledOpen, setUncontrolledOpen] =
      React.useState(defaultSidebarOpen)
    const controlled = sidebarOpen !== undefined
    const open = controlled ? sidebarOpen : uncontrolledOpen

    // Latest values, so setSidebarOpen stays stable and two close requests
    // in one event (e.g. a click that also bubbles) report once. A controlled
    // parent may refuse: `sync` re-renders to restore its value.
    const [, sync] = React.useReducer((count: number) => count + 1, 0)
    const latest = React.useRef({open, controlled, onSidebarOpenChange})
    React.useLayoutEffect(() => {
      latest.current = {open, controlled, onSidebarOpenChange}
    })

    const setSidebarOpen = React.useCallback((next: boolean) => {
      const current = latest.current
      if (next === current.open) return
      current.open = next
      if (current.controlled) sync()
      else setUncontrolledOpen(next)
      current.onSidebarOpenChange?.(next)
    }, [])

    // Close the drawer when the screen grows past md, so it isn't open the
    // next time it shrinks.
    const wasMobile = React.useRef(mobile)
    React.useEffect(() => {
      if (wasMobile.current && !mobile) setSidebarOpen(false)
      wasMobile.current = mobile
    }, [mobile, setSidebarOpen])

    const [handle] = React.useState(() => BaseDialog.createHandle())
    const drawerOpen = mobile && open
    const context = React.useMemo(
      () => ({mobile, open: drawerOpen, setSidebarOpen, handle}),
      [mobile, drawerOpen, setSidebarOpen, handle],
    )

    return (
      <AppShellContext.Provider value={context}>
        <div
          ref={ref}
          className={clsx(styles.root, className)}
          data-sidebar-collapsed={sidebarCollapsed || undefined}
          data-sidebar-open={drawerOpen || undefined}
          {...props}
        >
          {children}
        </div>
      </AppShellContext.Provider>
    )
  },
)

AppShell.displayName = 'AppShell'

export type AppShellHeaderProps = React.HTMLAttributes<HTMLElement>

/** The `AppShell` header area, a `<header>`. */
export const AppShellHeader =React.forwardRef<
  HTMLElement,
  AppShellHeaderProps
>(({className, children, ...props}, ref) => (
  <header
    ref={ref}
    className={clsx(styles.header, className)}
    {...props}
  >
    <BannerContext.Provider value>{children}</BannerContext.Provider>
  </header>
))

AppShellHeader.displayName = 'AppShellHeader'

export interface AppShellSidebarProps extends React.HTMLAttributes<HTMLElement> {
  /** Accessible name of the close button in the mobile drawer. */
  closeLabel?: string
}

/**
 * The `AppShell` sidebar column, an `<aside>`. Below 768px it renders as a
 * modal drawer instead (a `role="dialog"` with `data-open`, in a portal on
 * `document.body`) with a close button, named by your `aria-label` or
 * "Navigation". What's inside stays mounted while the drawer is closed, but
 * remounts when the screen crosses 768px, so keep state that must survive
 * that (such as expanded groups) above the `AppShell`.
 */
export const AppShellSidebar =React.forwardRef<
  HTMLElement,
  AppShellSidebarProps
>(({closeLabel = 'Close menu', className, children, ...props}, ref) => {
  const context = React.useContext(AppShellContext)
  const setSidebarOpen = context?.setSidebarOpen
  const close = React.useCallback(
    () => setSidebarOpen?.(false),
    [setSidebarOpen],
  )

  if (!context?.mobile) {
    return (
      <aside
        ref={ref}
        className={clsx(styles.sidebar, className)}
        {...props}
      >
        {children}
      </aside>
    )
  }

  // The Root lives here, not in AppShell, so it unmounts with the drawer
  // when the screen grows past md.
  return (
    <BaseDialog.Root
      handle={context.handle}
      open={context.open}
      onOpenChange={context.setSidebarOpen}
    >
      <BaseDialog.Portal keepMounted>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup
          ref={ref as React.Ref<HTMLDivElement>}
          className={clsx(styles.sidebar, className)}
          aria-label="Navigation"
          aria-modal="true"
          {...(props as React.HTMLAttributes<HTMLDivElement>)}
        >
          <BaseDialog.Close className={styles.closeButton} aria-label={closeLabel}>
            {CloseIcon}
          </BaseDialog.Close>
          <MobileSidebarContext.Provider value={close}>
            {children}
          </MobileSidebarContext.Provider>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
})

AppShellSidebar.displayName = 'AppShellSidebar'

export type AppShellMainProps = React.HTMLAttributes<HTMLElement>

/** The `AppShell` main content area, a `<main>`. */
export const AppShellMain =React.forwardRef<HTMLElement, AppShellMainProps>(
  ({className, children, ...props}, ref) => (
    <main
      ref={ref}
      className={clsx(styles.main, className)}
      {...props}
    >
      {children}
    </main>
  ),
)

AppShellMain.displayName = 'AppShellMain'

export type AppShellFooterProps = React.HTMLAttributes<HTMLElement>

/** The `AppShell` footer area, a `<footer>`. */
export const AppShellFooter =React.forwardRef<
  HTMLElement,
  AppShellFooterProps
>(({className, children, ...props}, ref) => (
  <footer
    ref={ref}
    className={clsx(styles.footer, className)}
    {...props}
  >
    {children}
  </footer>
))

AppShellFooter.displayName = 'AppShellFooter'

export interface AppShellMenuButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Accessible name of the button.
   * @default 'Menu' (when there are no children)
   */
  'aria-label'?: string
}

/** Three-line "hamburger" icon. */
const MenuIcon = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

/**
 * A button that opens the `AppShell` sidebar drawer, shown only below 768px.
 * Put it in the header, e.g. in a `TopBarSection`. It sets `aria-expanded`
 * and `aria-controls`, and focus returns to it when the drawer closes.
 * Renders a menu icon named "Menu" unless you pass children. Must be inside
 * an `AppShell`.
 */
export const AppShellMenuButton = React.forwardRef<
  HTMLButtonElement,
  AppShellMenuButtonProps
>(({className, children, 'aria-label': ariaLabel, ...props}, ref) => {
  const context = React.useContext(AppShellContext)
  if (!context) throw new Error('AppShellMenuButton must be used within <AppShell>')
  return (
    <BaseDialog.Trigger
      ref={ref}
      handle={context.handle}
      className={clsx(styles.menuButton, className)}
      aria-label={ariaLabel ?? (children == null ? 'Menu' : undefined)}
      // Also right when the drawer was opened by `sidebarOpen`, not a click
      aria-expanded={context.open}
      {...props}
    >
      {children ?? MenuIcon}
    </BaseDialog.Trigger>
  )
})

AppShellMenuButton.displayName = 'AppShellMenuButton'
