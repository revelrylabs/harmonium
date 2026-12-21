import type {Meta, StoryObj} from '@storybook/react'
import React from 'react'
import {
  AppShell,
  AppShellHeader,
  AppShellSidebar,
  AppShellMain,
  AppShellMenuButton,
  TopBar,
  TopBarSection,
  Sidebar,
  SidebarSection,
  SidebarItem,
  Avatar,
  Badge,
  Heading,
  Show,
  Stack,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  Text,
} from 'harmonium'

const pages = [
  {section: 'Operations', items: ['Dashboard', 'Flight list', 'Crew']},
  {section: 'Admin', items: ['Users', 'Roles', 'Audit log']},
]

const users = [
  {name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin'},
  {name: 'Bob Smith', email: 'bob@example.com', role: 'Dispatcher'},
  {name: 'Carol White', email: 'carol@example.com', role: 'Pilot'},
]

function ResponsiveAppShell() {
  const [page, setPage] = React.useState('Users')
  // Controlled, as a router-driven app would be: navigating closes the
  // drawer. Activating a SidebarItem in the drawer also asks to close it, so
  // this matters for navigation that starts elsewhere (a link in the page,
  // the back button).
  const [sidebarOpen, setSidebarOpen] = React.useState(false)

  function navigate(next: string) {
    setPage(next)
    setSidebarOpen(false)
  }

  return (
    <AppShell sidebarOpen={sidebarOpen} onSidebarOpenChange={setSidebarOpen}>
      <AppShellHeader>
        <TopBar>
          <TopBarSection align="left">
            <AppShellMenuButton />
            <strong>Acme Air</strong>
          </TopBarSection>
          <TopBarSection align="right">
            <Show above="sm">
              <Text size="sm" color="muted" as="span">
                Jane Doe
              </Text>
            </Show>
            <Avatar fallback="JD" size="sm" />
          </TopBarSection>
        </TopBar>
      </AppShellHeader>

      <AppShellSidebar>
        <Sidebar aria-label="Main">
          {pages.map(({section, items}) => (
            <SidebarSection key={section} label={section}>
              {items.map((item) => (
                <SidebarItem
                  key={item}
                  href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                  active={item === page}
                  onClick={() => navigate(item)}
                >
                  {item}
                </SidebarItem>
              ))}
            </SidebarSection>
          ))}
        </Sidebar>
      </AppShellSidebar>

      <AppShellMain>
        <Stack gap="md">
          <Heading level={1} size="xl">
            {page}
          </Heading>
          <Text color="muted">
            Narrow the window below 768px: the sidebar turns into a drawer
            opened by the menu button, and the top bar wraps instead of
            scrolling sideways.
          </Text>
          <Table responsive aria-label="Users">
            <TableHead>
              <TableRow>
                <TableHeader>Name</TableHeader>
                <TableHeader>Email</TableHeader>
                <TableHeader>Role</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.email}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="neutral" size="sm">
                      {user.role}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Stack>
      </AppShellMain>
    </AppShell>
  )
}

const meta: Meta = {
  title: 'Recipes/Responsive app shell',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
An app layout that works from phones to desktops. At 768px and wider the sidebar sits beside the content; below that it becomes a modal drawer from the left, opened by \`AppShellMenuButton\` in the top bar. The drawer traps focus, closes on Escape, a backdrop click or a sidebar link, and returns focus to the menu button.

Here the drawer is controlled with \`sidebarOpen\` and \`onSidebarOpenChange\`, so the app closes it whenever it navigates. Leave both out and it manages itself.

**Components used:** AppShell, AppShellMenuButton, TopBar, Sidebar, Show, Table, Badge, Avatar, Stack
        `,
      },
    },
  },
}

export default meta

export const Default: StoryObj = {
  render: () => <ResponsiveAppShell />,
}

/** Starts at phone width; open the drawer with the menu button. */
export const Mobile: StoryObj = {
  render: () => <ResponsiveAppShell />,
  parameters: {viewport: {defaultViewport: 'mobile1'}},
}
