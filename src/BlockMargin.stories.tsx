import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { IconSquareRounded } from '@tabler/icons-react'
import { BlockId } from './BlockNodes'
import { CommentHighlights, setPassageMarks, type PassageMark } from './CommentHighlights'
import { BlockMargin } from './BlockMargin'
import { IconButton } from './IconButton'
import { richTextClassName } from './RichText'

/**
 * Marked passages and the margin beside them. Each mark takes the comment's wash on its words, or its whole block,
 * and an edge in its tone beside its blocks; the margin stands a control level with the block's first line. Cut a
 * marked line and its edge and its control go; undo and they are back.
 */
const meta = {
  title: 'Writing/BlockMargin',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj

const DOCUMENT = {
  type: 'doc',
  content: [
    { type: 'paragraph', attrs: { blockId: 'b1' }, content: [{ type: 'text', text: 'A mark on a few words takes the wash on those words, and its edge beside the block.' }] },
    { type: 'paragraph', attrs: { blockId: 'b2' }, content: [{ type: 'text', text: 'A mark on a whole block washes all of it.' }] },
    { type: 'paragraph', attrs: { blockId: 'b3' }, content: [{ type: 'text', text: 'A block with no mark stands plain.' }] },
  ],
}

const MARKS: PassageMark[] = [
  { id: 'one', blocks: ['b1'], quote: { start: 'a few words' }, tone: 'warning' },
  { id: 'two', blocks: ['b2'], tone: 'info' },
]

function Marked() {
  const editor = useEditor({
    extensions: [StarterKit, BlockId, CommentHighlights],
    content: DOCUMENT,
    editorProps: { attributes: { class: richTextClassName('default', 'outline-none'), 'aria-label': 'Text' } },
  })
  useEffect(() => {
    if (editor) setPassageMarks(editor, MARKS)
  }, [editor])
  const items = useMemo(
    () =>
      MARKS.map((m) => ({
        key: m.id,
        blockId: m.blocks[0],
        node: (
          <IconButton variant="muted" tooltip="Label" aria-label="Open">
            <IconSquareRounded size={16} stroke={1.5} />
          </IconButton>
        ),
      })),
    [],
  )
  return (
    <div className="relative max-w-md pr-12">
      <EditorContent editor={editor} />
      <BlockMargin editor={editor} items={items} />
    </div>
  )
}

export const Default: Story = { render: () => <Marked /> }
