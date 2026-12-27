import type { Meta, StoryObj } from '@storybook/react-vite'
import { IdentityMenu, IdentityPanelSurface } from './IdentityMenu'
import { MenuItem } from './Menu'

/**
 * Prototype: one more row in the account menu of Peek, Ship and Leaf, for
 * somebody with one passkey. It opens Estiva ID, and goes at two.
 */
const me = { name: 'Ravi Chandra', email: 'ravi@estiva.app' }
const id = 'https://id.estiva.app'
const row = <MenuItem label="Add a second passkey" onClick={() => {}} />

const meta = {
  title: 'Prototype/Only you can open your key/Account menu',
  component: IdentityPanelSurface,
  args: {
    me,
    signedIn: true,
    idBase: id,
    relayUrl: 'https://estiva.estiva.app',
    onCopyKey: () => {},
    onSignOut: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof IdentityPanelSurface>

export default meta
type Story = StoryObj<typeof meta>

export const OnePasskey: Story = { name: 'One passkey', args: { children: row } }

export const TwoPasskeys: Story = { name: 'Two passkeys, as today' }

export const InTheTopBar: Story = {
  name: 'Opened from the top bar',
  parameters: { controls: { disable: true }, layout: 'padded' },
  render: () => (
    <div className="h-[560px] w-full">
      <div className="flex h-12 items-center justify-end border-b border-border-subtle px-4">
        <IdentityMenu
          me={me}
          signedIn
          idBase={id}
          relayUrl="https://estiva.estiva.app"
          onCopyKey={() => {}}
          onSignOut={() => {}}
        >
          {row}
        </IdentityMenu>
      </div>
    </div>
  ),
}
