import type {Meta, StoryObj} from '@storybook/react'
import {
  AppShell,
  AppShellHeader,
  AppShellSidebar,
  AppShellMain,
  AppShellFooter,
  AppShellMenuButton,
  TopBar,
  TopBarSection,
  Sidebar,
  SidebarSection,
  SidebarItem,
  Button,
} from 'harmonium'

const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  parameters: {
    docs: {
      description: {
        component: `Full page scaffold with header, sidebar, main content, and footer regions. Composes with TopBar and Sidebar for complete app layouts.

\`\`\`tsx
import { AppShell, AppShellHeader, AppShellMenuButton, AppShellSidebar, AppShellMain, AppShellFooter } from 'harmonium'

<AppShell>
  <AppShellHeader>
    <TopBar><TopBarSection><AppShellMenuButton /> My App</TopBarSection></TopBar>
  </AppShellHeader>
  <AppShellSidebar><Sidebar>...</Sidebar></AppShellSidebar>
  <AppShellMain>Page content</AppShellMain>
  <AppShellFooter>Footer</AppShellFooter>
</AppShell>
\`\`\`

Uses CSS Grid with \`min-height: 100vh\`. Below 768px the sidebar becomes a modal drawer from the left, opened by \`AppShellMenuButton\` (shown only at that size). Escape, a backdrop click or activating a \`SidebarItem\` closes it. It's uncontrolled by default (\`defaultSidebarOpen\`); pass \`sidebarOpen\` and \`onSidebarOpenChange\` to control it, for example to close it when your router navigates. Narrow the viewport to try it, or see the Responsive app shell recipe.`,
      },
    },
    layout: 'fullscreen',
  },
} satisfies Meta<typeof AppShell>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <AppShell style={{height: '500px', minHeight: 'auto', border: '1px solid var(--harmonium-color-border)', borderRadius: '8px', overflow: 'hidden'}}>
      <AppShellHeader>
        <TopBar>
          <TopBarSection align="left"><AppShellMenuButton /><strong>My App</strong></TopBarSection>
          <TopBarSection align="right">
            <Button variant="ghost" size="sm">Settings</Button>
          </TopBarSection>
        </TopBar>
      </AppShellHeader>
      <AppShellSidebar>
        <Sidebar width="sm">
          <SidebarSection label="Main">
            <SidebarItem active>Dashboard</SidebarItem>
            <SidebarItem>Projects</SidebarItem>
            <SidebarItem>Reports</SidebarItem>
          </SidebarSection>
        </Sidebar>
      </AppShellSidebar>
      <AppShellMain>
        <h2 style={{margin: 0}}>Dashboard</h2>
        <p style={{color: 'var(--harmonium-color-text-muted)'}}>Main content area</p>
      </AppShellMain>
      <AppShellFooter>
        <span style={{fontSize: '0.875rem', color: 'var(--harmonium-color-text-muted)'}}>
          &copy; 2026 My App
        </span>
      </AppShellFooter>
    </AppShell>
  ),
}
