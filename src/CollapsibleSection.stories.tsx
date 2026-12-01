import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconPlus } from '@tabler/icons-react'
import { Chip } from './Chip'
import { CollapsibleSection, useRememberedOpen } from './CollapsibleSection'
import { MenuItem } from './Menu'
import { NavItem } from './NavItem'
import { SectionHeader } from './SectionHeader'

/** A section that opens and closes: the header's title is the toggle, and the rows slide. */
const meta = {
  title: 'Page structure/CollapsibleSection',
  component: CollapsibleSection,
  decorators: [(Story) => <div className="w-[280px]"><Story /></div>],
  args: { title: 'Section', contentClassName: 'gap-0.5', children: null },
  argTypes: { children: { control: false }, actions: { control: false } },
  render: (args) => (
    <CollapsibleSection {...args}>
      <NavItem href="#" label="Item one" count={7} countLabel="7 open" />
      <NavItem href="#" label="Item two" count={2} countLabel="2 open" />
      <NavItem href="#" label="Item three" />
    </CollapsibleSection>
  ),
} satisfies Meta<typeof CollapsibleSection>

export default meta
type Story = StoryObj<typeof meta>

/** Open, as a section is unless told otherwise. Click the title, or focus it and press Enter or Space. */
export const Default: Story = {}

/** Starts closed. Ctrl+F for "Item two" opens it: the rows are hidden until found, not gone. */
export const Closed: Story = { args: { defaultOpen: false } }

/** Actions beside the title, revealed on hover or focus; a click on one never toggles the section. */
export const WithActions: Story = {
  args: { actions: [{ icon: <IconPlus size={16} stroke={1.5} />, tooltip: 'Add', onClick: () => {} }] },
}

/** How many rows it holds, 8px after the title, in a row's count style, open or shut. */
export const WithCount: Story = { args: { title: 'Group', count: 2, defaultOpen: false } }

/** Something at the row's end, held on screen whether the section is open or closed. */
export const WithTrailing: Story = {
  args: { trailing: <Chip type="brand" label="2" /> },
}

/** Close it and reload the page: still closed. This browser remembers, under the key. */
export const Remembered: Story = { args: { storageKey: 'estiva-ui.stories.collapsible-section' } }

/** `useRememberedOpen`: the app knows whether the section is open before it draws the rows, which it draws only while open, and this browser remembers it as `storageKey` does. Close it and reload: still closed, no rows drawn. */
export const RememberedByTheApp: Story = {
  render: function Render(args) {
    const [open, setOpen] = useRememberedOpen('estiva-ui.stories.collapsible-section.app', true)
    return (
      <CollapsibleSection {...args} open={open} onOpenChange={setOpen}>
        {open && (
          <>
            <NavItem href="#" label="Item one" count={7} countLabel="7 open" />
            <NavItem href="#" label="Item two" count={2} countLabel="2 open" />
            <NavItem href="#" label="Item three" />
          </>
        )}
      </CollapsibleSection>
    )
  },
}


/** `look="row"`: a fold that is a row among rows — a folder in a sidebar. The title at a row's weight, the rows indented under it, past the chevron. */
export const AsARow: Story = {
  args: { title: 'Folder', look: 'row' },
}

/** `menu`: the section's "More options" ⋮, after its actions — a folder's Rename, Archive. Hover the title. */
export const WithMenu: Story = {
  args: {
    menu: (
      <>
        <MenuItem label="Rename" />
        <MenuItem label="Delete" destructive />
      </>
    ),
  },
}

/** `chevronAt="after"`: the arrow 8px after the title, for a section of a side panel that reads as its title first. */
export const ArrowAfterTheTitle: Story = { name: 'Arrow after the title', args: { chevronAt: 'after' } }

/** `indent`: the heading look, its rows starting under its title, past the chevron — a folder in a sidebar. */
export const Indented: Story = {
  args: { title: 'Group', indent: true },
}

/**
 * On a page, under a `SectionHeader`'s heading: a fold among a page's sections reads as one of them, in every theme —
 * the same type, size, case and colour as the heading above it (Katerina, 23 November). A group in a sidebar tree that
 * names a folder keeps its own voice (`NavTreeSection`, 2 October). Switch the theme from the toolbar.
 */
export const BesideASectionHeading: Story = {
  decorators: [(Story) => <div className="flex w-96 flex-col gap-6"><Story /></div>],
  render: () => (
    <>
      <div className="flex flex-col gap-1">
        <SectionHeader title="Items" count={2} hover="none" />
        <NavItem href="#" label="Item one" />
        <NavItem href="#" label="Item two" />
      </div>
      <CollapsibleSection title="Archived" count={1} defaultOpen={false}>
        <NavItem href="#" label="Item three" />
      </CollapsibleSection>
    </>
  ),
}
