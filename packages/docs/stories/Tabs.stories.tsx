import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react'
import {
  Button,
  Field,
  FieldLabel,
  Input,
  Stack,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from 'harmonium'

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  parameters: {
    docs: {
      description: {
        component: `Tabbed interface for switching between content panels. Supports controlled and uncontrolled modes.

\`\`\`tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from 'harmonium'

<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content 1</TabsContent>
  <TabsContent value="tab2">Content 2</TabsContent>
</Tabs>
\`\`\`

Use \`defaultValue\` for uncontrolled, or \`value\` + \`onValueChange\` for controlled.
Each \`TabsTrigger\` and \`TabsContent\` must share the same \`value\` string.`,
      },
    },
  },
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="account">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        Manage your account settings here.
      </TabsContent>
      <TabsContent value="password">Change your password here.</TabsContent>
      <TabsContent value="notifications">
        Configure notification preferences.
      </TabsContent>
    </Tabs>
  ),
}

function SettingsForm() {
  const [submitted, setSubmitted] = useState<string>()

  return (
    <form
      aria-label="Account settings"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(JSON.stringify(Object.fromEntries(data)))
      }}
    >
      <Stack gap="md">
        <Tabs defaultValue="profile">
          <TabsList aria-label="Settings sections">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="contact">Contact</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" keepMounted>
            <Field>
              <FieldLabel>Display name</FieldLabel>
              <Input name="displayName" />
            </Field>
          </TabsContent>
          <TabsContent value="contact" keepMounted>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input name="email" type="email" />
            </Field>
          </TabsContent>
        </Tabs>
        <div>
          <Button type="submit">Show form values</Button>
        </div>
        <output>{submitted}</output>
      </Stack>
    </form>
  )
}

export const FormAcrossTabs: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Type in both tabs, switch between them, and submit. With `keepMounted`, the inactive field stays hidden but retains its value and is included in the submission.',
      },
    },
  },
  render: () => <SettingsForm />,
}
