import {afterEach, describe, it, expect, vi} from 'vitest'
import * as React from 'react'
import {act, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {axe} from 'vitest-axe'
import {
  AppShell,
  AppShellHeader,
  AppShellSidebar,
  AppShellMain,
  AppShellFooter,
  AppShellMenuButton,
} from './AppShell'
import type {AppShellProps} from './AppShell'
import {Sidebar, SidebarItem, SidebarSection} from '../Sidebar'

/** A `matchMedia` that answers `max-width` queries for a fake viewport width. */
function mockViewport(width: number) {
  let current = width
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (query: string) => {
    const max = /max-width:\s*([\d.]+)px/.exec(query)
    return {
      media: query,
      get matches() {
        return max ? current <= Number(max[1]) : false
      },
      onchange: null,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
      addListener: (listener: () => void) => listeners.add(listener),
      removeListener: (listener: () => void) => listeners.delete(listener),
      dispatchEvent: () => false,
    }
  })
  return {
    resize(next: number) {
      current = next
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function Shell(props: AppShellProps) {
  return (
    <AppShell {...props}>
      <AppShellHeader>
        <AppShellMenuButton />
      </AppShellHeader>
      <AppShellSidebar data-testid="sidebar">
        <Sidebar aria-label="Main" collapsed>
          <SidebarSection label="Admin">
            <SidebarItem href="#users" active>
              Users
            </SidebarItem>
            <SidebarItem>Flight list</SidebarItem>
            <SidebarItem disabled>Billing</SidebarItem>
          </SidebarSection>
        </Sidebar>
      </AppShellSidebar>
      <AppShellMain>Main</AppShellMain>
    </AppShell>
  )
}

/** Wait for Base UI's open transition to finish */
async function openDrawer() {
  const dialog = await screen.findByRole('dialog')
  await waitFor(() => expect(dialog).not.toHaveAttribute('data-starting-style'))
  return dialog
}

describe('AppShell', () => {
  it('renders children', () => {
    render(<AppShell data-testid="shell">Content</AppShell>)
    expect(screen.getByTestId('shell')).toHaveTextContent('Content')
  })

  it('applies sidebarCollapsed data attribute', () => {
    render(<AppShell data-testid="shell" sidebarCollapsed>Content</AppShell>)
    expect(screen.getByTestId('shell')).toHaveAttribute(
      'data-sidebar-collapsed',
    )
  })

  it('does not set data-sidebar-collapsed when false', () => {
    render(<AppShell data-testid="shell">Content</AppShell>)
    expect(screen.getByTestId('shell')).not.toHaveAttribute(
      'data-sidebar-collapsed',
    )
  })

  it('merges custom className', () => {
    render(
      <AppShell data-testid="shell" className="custom">
        Content
      </AppShell>,
    )
    expect(screen.getByTestId('shell')).toHaveClass('custom')
  })

  it('forwards ref', () => {
    const ref = vi.fn<(el: HTMLDivElement | null) => void>()
    render(<AppShell ref={ref}>Content</AppShell>)
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement))
  })
})

describe('AppShellMenuButton', () => {
  it('throws a clear error outside an AppShell', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<AppShellMenuButton />)).toThrow(
      'AppShellMenuButton must be used within <AppShell>',
    )
    spy.mockRestore()
  })
})

describe('AppShell sections', () => {
  it('renders all sections with correct semantic elements', () => {
    render(
      <AppShell>
        <AppShellHeader data-testid="header">Header</AppShellHeader>
        <AppShellSidebar data-testid="sidebar">Sidebar</AppShellSidebar>
        <AppShellMain data-testid="main">Main</AppShellMain>
        <AppShellFooter data-testid="footer">Footer</AppShellFooter>
      </AppShell>,
    )
    expect(screen.getByTestId('header').tagName).toBe('HEADER')
    expect(screen.getByTestId('sidebar').tagName).toBe('ASIDE')
    expect(screen.getByTestId('main').tagName).toBe('MAIN')
    expect(screen.getByTestId('footer').tagName).toBe('FOOTER')
  })

  it('renders content within sections', () => {
    render(
      <AppShell>
        <AppShellHeader>My Header</AppShellHeader>
        <AppShellMain>My Content</AppShellMain>
      </AppShell>,
    )
    expect(screen.getByText('My Header')).toBeInTheDocument()
    expect(screen.getByText('My Content')).toBeInTheDocument()
  })
})

describe('AppShell accessibility', () => {
  it('has no axe violations', async () => {
    const {container} = render(
      <AppShell sidebarCollapsed>
        <AppShellHeader>Header</AppShellHeader>
        <AppShellSidebar aria-label="Sections">Sidebar</AppShellSidebar>
        <AppShellMain>Main</AppShellMain>
        <AppShellFooter>Footer</AppShellFooter>
      </AppShell>,
    )
    expect(
      await axe(container, {rules: {'color-contrast': {enabled: false}}}),
    ).toHaveNoViolations()
  })
})

describe('AppShell on desktop', () => {
  it('renders the sidebar inline as an <aside>, whatever sidebarOpen says', () => {
    mockViewport(1280)
    render(<Shell sidebarOpen sidebarCollapsed data-testid="shell" />)
    expect(screen.getByTestId('sidebar').tagName).toBe('ASIDE')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('shell')).not.toHaveAttribute('data-sidebar-open')
    // Sidebar keeps its collapsed rail on desktop
    expect(screen.getByRole('navigation', {name: 'Main'})).toHaveAttribute(
      'data-collapsed',
    )
  })

  it('renders inline when matchMedia is unavailable (SSR, old jsdom)', () => {
    render(<Shell defaultSidebarOpen />)
    expect(screen.getByTestId('sidebar').tagName).toBe('ASIDE')
  })
})

describe('AppShell mobile sidebar', () => {
  it('is closed by default and the menu button opens it', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onSidebarOpenChange = vi.fn()
    render(<Shell data-testid="shell" onSidebarOpenChange={onSidebarOpenChange} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const button = screen.getByRole('button', {name: 'Menu'})
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')

    await user.click(button)
    const dialog = await openDrawer()
    expect(dialog).toHaveAccessibleName('Navigation')
    expect(dialog).toHaveAttribute('data-open')
    expect(dialog).toHaveAttribute('data-testid', 'sidebar')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAttribute('aria-controls', dialog.id)
    expect(screen.getByTestId('shell')).toHaveAttribute('data-sidebar-open')
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(true)
    // The drawer always shows labels, even for a collapsed Sidebar
    expect(screen.getByRole('navigation', {name: 'Main'})).not.toHaveAttribute(
      'data-collapsed',
    )
  })

  it('closes on Escape and returns focus to the menu button', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onSidebarOpenChange = vi.fn()
    render(<Shell onSidebarOpenChange={onSidebarOpenChange} />)
    const button = screen.getByRole('button', {name: 'Menu'})
    await user.click(button)
    await openDrawer()

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false)
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes when a SidebarItem link or button is activated', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onSidebarOpenChange = vi.fn()
    render(<Shell defaultSidebarOpen onSidebarOpenChange={onSidebarOpenChange} />)
    const dialog = await openDrawer()
    const menuButton = screen.getByRole('button', {name: 'Menu', hidden: true})
    expect(menuButton).toHaveAttribute('aria-expanded', 'true')
    expect(menuButton).toHaveAttribute('aria-controls', dialog.id)
    await user.click(screen.getByRole('button', {name: 'Flight list'}))
    expect(onSidebarOpenChange).toHaveBeenCalledTimes(1)
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    await user.click(screen.getByRole('button', {name: 'Menu'}))
    await openDrawer()
    await user.click(screen.getByRole('link', {name: 'Users'}))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('stays open for a disabled item or a prevented click', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    render(
      <AppShell defaultSidebarOpen>
        <AppShellSidebar>
          <Sidebar>
            <SidebarItem onClick={(event) => event.preventDefault()}>
              Expand
            </SidebarItem>
            <SidebarItem href="#billing" disabled>
              Billing
            </SidebarItem>
          </Sidebar>
        </AppShellSidebar>
      </AppShell>,
    )
    await openDrawer()
    await user.click(screen.getByRole('button', {name: 'Expand'}))
    await user.click(screen.getByText('Billing'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('is controlled by sidebarOpen', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onSidebarOpenChange = vi.fn()
    const {rerender} = render(
      <Shell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange} />,
    )
    // Asking to open doesn't open it until the parent says so
    await user.click(screen.getByRole('button', {name: 'Menu'}))
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(<Shell sidebarOpen onSidebarOpenChange={onSidebarOpenChange} />)
    await openDrawer()

    // Closing on item activation is a request the parent can ignore
    await user.click(screen.getByRole('button', {name: 'Flight list'}))
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // e.g. a router closing it on navigation
    rerender(<Shell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange} />)
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('asks again after a controlled parent refused', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onSidebarOpenChange = vi.fn()
    render(<Shell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange} />)
    await user.click(screen.getByRole('button', {name: 'Menu'}))
    await user.click(screen.getByRole('button', {name: 'Menu'}))
    expect(onSidebarOpenChange.mock.calls).toEqual([[true], [true]])
  })

  it('closes from its close button', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    render(
      <AppShell defaultSidebarOpen>
        <AppShellSidebar closeLabel="Cerrar">Sidebar</AppShellSidebar>
      </AppShell>,
    )
    await openDrawer()
    await user.click(screen.getByRole('button', {name: 'Cerrar'}))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('keeps the state of what is in it while closed', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    render(
      <AppShell>
        <AppShellMenuButton />
        <AppShellSidebar>
          <input aria-label="Filter" />
        </AppShellSidebar>
      </AppShell>,
    )
    await user.click(screen.getByRole('button', {name: 'Menu'}))
    await openDrawer()
    await user.type(screen.getByRole('textbox', {name: 'Filter'}), 'crew')
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', {name: 'Menu'}))
    await openDrawer()
    expect(screen.getByRole('textbox', {name: 'Filter'})).toHaveValue('crew')
  })

  it('closes when the screen grows past md and goes back inline', async () => {
    const viewport = mockViewport(375)
    const onSidebarOpenChange = vi.fn()
    render(<Shell defaultSidebarOpen onSidebarOpenChange={onSidebarOpenChange} />)
    await openDrawer()

    viewport.resize(1024)
    expect(onSidebarOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByTestId('sidebar').tagName).toBe('ASIDE')

    viewport.resize(375)
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('button', {name: 'Menu'})).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('takes a consumer aria-label and merges consumer props', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    const onMenuClick = vi.fn()
    const onItemClick = vi.fn()
    const ref = React.createRef<HTMLButtonElement>()
    render(
      <AppShell>
        <AppShellMenuButton
          ref={ref}
          className="custom"
          aria-label="Open navigation"
          onClick={onMenuClick}
        />
        <AppShellSidebar aria-label="Sections" className="drawer">
          <Sidebar>
            <SidebarItem onClick={onItemClick}>Users</SidebarItem>
          </Sidebar>
        </AppShellSidebar>
      </AppShell>,
    )
    const button = screen.getByRole('button', {name: 'Open navigation'})
    expect(ref.current).toBe(button)
    expect(button).toHaveClass('custom')
    await user.click(button)
    expect(onMenuClick).toHaveBeenCalledTimes(1)
    const dialog = await openDrawer()
    expect(dialog).toHaveAccessibleName('Sections')
    expect(dialog).toHaveClass('drawer')

    await user.click(screen.getByRole('button', {name: 'Users'}))
    expect(onItemClick).toHaveBeenCalledTimes(1)
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('lets a consumer onClick skip the menu button toggle', async () => {
    mockViewport(375)
    const user = userEvent.setup()
    render(
      <AppShell>
        <AppShellMenuButton
          onClick={(event) =>
            (event as unknown as {preventBaseUIHandler: () => void}).preventBaseUIHandler()
          }
        >
          Nav
        </AppShellMenuButton>
        <AppShellSidebar>Sidebar</AppShellSidebar>
      </AppShell>,
    )
    await user.click(screen.getByRole('button', {name: 'Nav'}))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
