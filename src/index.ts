/**
 * @estiva-app/ui — the primitives.
 *
 * Shipped **built**: `dist/index.js` (esbuild, one bundle, React external) plus
 * `.d.ts` from `tsc`. Not source — a package of `.ts` is compiled with the
 * *consumer's* tsconfig, and Ship's `noUnusedLocals` alone is enough to fail a
 * build over a library it does not own. See estiva-docs ADR 0002 §4a.
 *
 * `src/` still ships in the tarball, so stepping into a component lands on the
 * TypeScript that produced it.
 */
export { AppProvider, isPlainClick, type AppProviderProps } from './AppProvider'
export { AppShell, useSidebarFold, type AppShellProps, type SidebarFoldOptions } from './AppShell'
export { AttachmentCard, type AttachmentCardProps, type AttachmentCardState } from './AttachmentCard'
export { Avatar, hueFor, initialsFor, type AgentOf, type AvatarProps } from './Avatar'
export { AgentStar, NameWithAgent, type AgentStarProps } from './AgentStar'
export { AvatarGroup, type AvatarGroupMember, type AvatarGroupProps } from './AvatarGroup'
export { MembersPill, type MembersPillProps } from './MembersPill'
export { MoveDialog, type MoveCheck, type MoveChoice, type MoveDialogProps, type MoveFolder, type MovePlace } from './MoveDialog'
export { FollowSwitch, LevelIcon, type FollowChoice, type FollowLevel, type FollowSwitchProps, type LevelIconProps } from './FollowSwitch'
export { WhoFollowsDialog, type WhoFollowsDialogProps } from './WhoFollowsDialog'
export { MembersDialog, type MembersDialogCandidate, type MembersDialogMember, type MembersDialogProps, type MembersDialogSelfAction } from './MembersDialog'
export { Banner, type BannerProps, type BannerTone } from './Banner'
export { BlockHandle, blockAtY, type BlockHandleProps, type BlockHandleEditing, type HandleBlock } from './BlockHandle'
export { Button, type ButtonAction, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button'
export { Card, type CardAttention, type CardFill, type CardHover, type CardProps } from './Card'
export { Checkbox, type CheckboxProps } from './Checkbox'
export { RadioGroup, type RadioGroupOption, type RadioGroupProps } from './RadioGroup'
export { Chip, type ChipProps, type ChipType } from './Chip'
export {
  CommandPalette,
  CommandPaletteAnswer,
  CommandPaletteForm,
  CommandPaletteProposal,
  CommandPaletteQuote,
  CommandPaletteSearch,
  CommandPaletteWorking,
  type CommandPaletteAnswerProps,
  type CommandPaletteChip,
  type CommandPaletteFormProps,
  type CommandPaletteGroup,
  type CommandPaletteProps,
  type CommandPaletteProposalProps,
  type CommandPaletteQuoteProps,
  type CommandPaletteRow,
  type CommandPaletteSearchProps,
  type CommandPaletteWorkingProps,
} from './CommandPalette'
export { ChipInput, InputChip, type ChipInputOption, type ChipInputProps, type InputChipProps } from './ChipInput'
export {
  INLINE_CHIP_CLASSES,
  INLINE_CHIP_TONE_CLASSES,
  InlineChip,
  inlineChipClassName,
  type InlineChipProps,
  type InlineChipTone,
} from './InlineChip'
export { Lightbox, type LightboxProps } from './Lightbox'
export { Link, type LinkProps, type LinkVariant } from './Link'
export { RichText, richTextClassName, calloutLook, type RichTextProps, type RichTextBlock, type RichTextRun, type RichTextSize } from './RichText'
export { IconButton, type IconButtonProps, type IconButtonVariant } from './IconButton'
export { Kbd, type KbdProps } from './Kbd'
export { KindIcon, thingKindOf, type KindIconProps, type ThingKind } from './KindIcon'
export { TeamChip, type TeamChipProps } from './TeamChip'
export { IdentityMenu, IdentityPanel, type Identity, type IdentityMenuProps, type IdentityPanelProps } from './IdentityMenu'
export { Tooltip, TooltipProvider, WithTooltip, type TooltipProps, type TooltipProviderProps, type WithTooltipProps } from './Tooltip'
export { Field, FieldLine, type FieldLineProps, type FieldLineTone, type FieldProps } from './Field'
export { FilePicker, type FilePickerProps } from './FilePicker'
export { Form, type FormProps } from './Form'
// Whether a Form around it is sending: the kit's own wiring, read by the editor's DocumentField from this entry (one context).
export { useFormBusy } from './formBusy'
export { FormDialog, type FormDialogProps } from './FormDialog'
export { Select, type SelectOption, type SelectProps } from './Select'
export { TextInput, type TextInputProps } from './TextInput'
export { Textarea, type TextareaProps } from './Textarea'
export { ConfirmDialog, type ConfirmDialogAlternative, type ConfirmDialogProps } from './ConfirmDialog'
export { DialogShell, type DialogShellProps } from './DialogShell'
export { Divider, type DividerProps } from './Divider'
export { EditableText, type EditableTextAnswer, type EditableTextOutcome, type EditableTextProps } from './EditableText'
export { EmptyState, type EmptyStateProps } from './EmptyState'
export { EntryShell, type EntryShellProps } from './EntryShell'
export { ErrorBoundary, reportCrashesTo, type ErrorBoundaryProps } from './ErrorBoundary'
export { ProgressBar, type ProgressBarProps, type ProgressBarVariant } from './ProgressBar'
export { SkeletonBar, SkeletonConversation, SkeletonList, SkeletonRow } from './Skeleton'
export { Breadcrumb, type BreadcrumbProps, type Crumb } from './Breadcrumb'
export { EnterHint, Menu, MenuItem, MenuPanel, MenuRow, MenuSection, MenuSeparator, MenuSub, type MenuItemProps, type MenuPanelProps, type MenuProps, type MenuSubProps } from './Menu'
export { NavItem, type NavItemProps } from './NavItem'
export { UnreadDot, type UnreadDotTone } from './UnreadDot'
export { NAV_TREE_PENDING_MS, NavTree, NavTreeSection, type NavTreeGroup, type NavTreeNode, type NavTreeProps, type NavTreeSectionProps } from './NavTree'
export { Popover, type PopoverProps } from './Popover'
export { SuggestionMenu, type SuggestionMenuHandle, type SuggestionMenuProps, type SuggestionMenuRow, type SuggestionMenuSection } from './SuggestionMenu'
export { ScrollArea, type ScrollAreaProps } from './ScrollArea'
export { ShowMore, type ShowMoreProps } from './ShowMore'
export { ReactionPicker, type ReactionOption, type ReactionPickerProps } from './ReactionPicker'
export { Toolbar, ToolbarButton, ToolbarInput, ToolbarLink, ToolbarSeparator, type ToolbarProps, type ToolbarButtonProps, type ToolbarInputProps, type ToolbarLinkProps } from './Toolbar'
export { PreviewCard, type PreviewCardProps } from './PreviewCard'
// How a link draws, wherever it sits: one kit for every app (Widgets 2).
export {
  cardShapeMemory,
  chosenOf,
  inTheBox,
  loadingShapeOf,
  unavailableMemory,
  type Linked,
  type LinkedChild,
  type LinkedConversation,
  type LinkedKind,
  type LinkedPerson,
  type LinkedPicker,
  type LinkedStatus,
  type CardShape,
  type CardShapeMemory,
  type LinkState,
  type LoadingShape,
  type PickerOption,
  type StatusColour,
  type UnavailableMemory,
} from './linked'
export { archivedLine } from './archivedLine'
export {
  linkedFrom,
  linkStateFrom,
  type LinkedAction,
  type LinkedFromOptions,
  type LinkedProfile,
  type LinkedSlot,
  type LinkedSource,
} from './linkedFrom'
export { CommentCount, LinkedIcon, LinkKey, LinkPickers, ProgressRing, StatusMark, type LinkPickersProps } from './LinkParts'
export { LinkChip, type LinkChipProps } from './LinkChip'
export { LinkRow, LinkUnavailable, type LinkRowProps, type LinkUnavailableProps } from './LinkRow'
export { LinkCard, LinkCardLoading, type LinkCardProps, type LinkCardLoadingProps } from './LinkCard'
export { LinkPreview, LinkPreviewOpen, useCanHover, type LinkPreviewProps } from './LinkPreview'
export { AttachedCard, type AttachedCardMemory, type AttachedCardProps } from './AttachedCard'
export { CornerMenu, type CornerMenuLook, type CornerMenuOptions, type CornerMenuProps } from './CornerMenu'
export { PartCard, type PartCardProps, type PartCardState } from './PartCard'
export { Person, type PersonProps } from './Person'
export { Rail, type RailProps } from './Rail'
export { RailItem, type RailItemProps } from './RailItem'
export { Sidebar, type SidebarProps } from './Sidebar'
export { TopBar, type TopBarProps } from './TopBar'
export { PersonTrigger, type PersonTriggerProps } from './PersonTrigger'
export { Property, type PropertyProps } from './Property'
export { Reaction, type ReactionProps } from './Reaction'
export { ActivityLine, type ActivityLineProps } from './ActivityLine'
export { ConversationActions, type ConversationActionsProps } from './ConversationActions'
export { ConversationCard, ReplyCard, type ConversationCardProps, type ConversationEntryProps, type ConversationPerson, type ReplyCardProps } from './ConversationCard'
export { ConversationLayout, type ConversationItem, type ConversationLayoutProps } from './ConversationLayout'
// The box at a thread's foot takes the caret when a ConversationLayout opens it: one context, shared with the editor's CommentBox.
export { caretOnOpen } from './threadCard'
// Where a two-column conversation was left, for the app's "New" line; and the layout's word to its box that the reader's own comment is on its way (CommentBox reads it, from the editor's bundle).
export { useLeftAt, sendsInLayout } from './conversationScroll'
// Called just before an app takes the tab to sign in: a box's send not yet answered goes out once on return (PEEKS-18).
export { forgetHeldSends, leavingToSignIn } from './heldSend'
export { ConversationHeading, type ConversationHeadingProps } from './ConversationHeading'
export { ConversationMenu, type ConversationMenuProps } from './ConversationMenu'
export { ConversationPlace, type ConversationPlaceProps } from './ConversationPlace'
export { EditedMarker, type EditedMarkerProps } from './EditedMarker'
export { MetaText, type MetaTextProps } from './MetaText'
export { QuotedLine, type QuotedLineProps } from './QuotedLine'
export { ReactionHorizon, type ReactionHorizonProps } from './ReactionHorizon'
export { RepliesRow, type RepliesRowProps } from './RepliesRow'
export { ResolveDialog, type ResolveDialogProps } from './ResolveDialog'
export { PinnedComment, goneWords, GONE_CLOSED, type PinnedCommentProps } from './PinnedComment'
export { ArchiveDialog, type ArchiveDialogProps } from './ArchiveDialog'
export { ArchivedNotice, type ArchivedNoticeProps } from './ArchivedNotice'
export { DeletedNotice, type DeletedNoticeProps } from './DeletedNotice'
export { NoAccessNotice, type NoAccessNoticeProps } from './NoAccessNotice'
export { Thread, type ThreadProps, type ThreadStart } from './Thread'
export { useSeenOnScreen, type SeenOnScreen } from './seenOnScreen'
export { showInConversation, showInConversationWhenDrawn, type ShowOptions, type ShowWhenDrawnOptions } from './showInConversation'
export { UrgentMark } from './UrgentMark'
export { ReactionRow, AddReactionButton, whoReacted, type ReactionRowProps, type AddReactionButtonProps, type ReactionCount } from './ReactionRow'
export { SearchInput, type SearchInputProps } from './SearchInput'
export { SectionHeader, type SectionAction, type SectionHeaderProps } from './SectionHeader'
export { ContainerHeader, type ContainerHeaderProps } from './ContainerHeader'
export { Panel, type PanelProps } from './Panel'
export { PageHeader, type PageHeaderMeta, type PageHeaderProps } from './PageHeader'
export { ListColumn, type ListColumnProps } from './ListColumn'
export { ListTable, ListTableRow, type ListTableColumn, type ListTableColumnKeep, type ListTableColumnWidth, type ListTableProps, type ListTableRowProps } from './ListTable'
export { ItemList, type ItemListPerson, type ItemListRow } from './ItemList'
export { ListSection, type ListSectionProps } from './ListSection'
export { ExploreList, exploreWords, findsByWordStart, type ExploreListProps, type ExploreLists, type ExploreRow, type ExploreTab, type ExploreWords } from './ExploreList'
export { CollapsibleSection, useRememberedOpen, type CollapsibleSectionProps } from './CollapsibleSection'
export { SortableRows, type SortableGap, type SortablePlace, type SortableRowsProps } from './SortableRows'
export { SectionLabel } from './SectionLabel'
export { Tabs, type TabDef, type TabsProps } from './Tabs'
export { TabRow, type TabRowProps } from './TabRow'
export { Toast, ToastProvider, reportFailuresTo, useToast, type ToastOptions, type ToastProps, type ToastType } from './Toast'
export { cn } from './cn'
export { isApplePlatform, shortcutLabel, useShortcut } from './shortcuts'
