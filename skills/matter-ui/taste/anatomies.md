# Anatomies

Approved by Nick. Each part names its one loud thing first, then what stays quiet. The hierarchy is the same in every world; only the material changes (see the end of this file). Build Depth first, then carry the same anatomy into each world.

## Crew
**Loud:** the agent that needs you.
- Sort by urgency.
- The one that needs you is a lifted row (a soft fill, not a frame) with its question and Deny / Allow inline.
- Every other agent is a quiet row: status icon, name in ink, activity in grey, time in grey mono.
- **Props:** `agents`, `onAnswer`.

## Approval
**Loud:** the question, as the title (`text-h4` at the label weight), with the command inline in mono.
- One muted meta line; risk is an amber triangle in that line.
- Actions: "Always allow" ghost on the left, then Deny, then "Allow once" as the primary with ↵.
- Answering swaps only the action row for the outcome and Undo in the same grid cell; the question stays, muted, so the card still says what was decided and nothing below moves. Undo takes focus. Esc denies.
- Press follows the world's press tokens, not a scale of its own.
- Props: `request`, `agent`, `answer`, `onAnswer`.

## Run
**Loud:** the answer.
- The steps fold into one grey line ("4 steps · 1m 12s") that opens on demand.
- **Props:** `steps`, `answer`, `state`, `elapsed`, `onStop`.

## File changes
**Loud:** each file name, in ink. The folder is grey.
- Undo per file appears on hover or focus.
- Diff counts (+/−) keep green and red.
- Footer: "3 files", Undo all as ghost, Keep as primary.
- **Props:** `changes`, `onDecide`, `summary`, `onOpenChange`.

## Composer
**Loud:** what you write.
- No frame inside the composer. Context chips are quiet.
- Model picker is a ghost button. Send is the primary with ⌘↵.
- Props: `onSend`, `files`, `tools`, `streaming`, `onStop`, plus the textarea's own (`value`, `onChange`, `placeholder`, `disabled`).

## Context meter
**Loud:** the percent.
- One bar. Its parts are listed in grey under it.
- Compact appears on demand.
- Props: `sources`, `limit`, `onCompact`.

## Toast
**Loud:** what happened, in one line, with Undo and ⌘Z.
- No title, no close button, no timer bar.
- Props: `message`, `action` (`label`, `onClick`, `keys`).

## Usage block
**Loud:** the spend.
- One line chart. Three quiet facts under a hairline.
- **Props:** none. The sample data sits at the top of the file; `Allowance`, its sibling card, keeps `title`, `windows`, `windowId`, `defaultWindowId` and `onWindowChange`.

## Settings block
**Loud:** each setting's name.
- Grey section labels. Rows with switches. No boxes.
- Secondary actions appear on demand.
- **Props:** none. The saved values sit at the top of the file; Change and Delete wait for hover or focus and open a dialog.

## Deploy block
**Loud:** where the deploy is.
- Status is said once. Steps are thin bars.
- Logs is a ghost button, Cancel is secondary.
- **Props:** none. The deploy and its build script sit at the top of the file; `useBuild` stands in for your build's stream.

## Button
**Loud:** the label.
- One primary per view; its key hint sits inside it, in grey.
- Pending keeps the width and the words; a spinner takes the key hint's place, so nothing moves.
- Danger is red words until a dialog makes it the confirm, the only red fill in the system.
- Props: `variant`, `icon`, `keys`, `pending`, `size`.

## Field
**Loud:** what you typed.
- The label sits above in grey; no box around the pair. The recessed field is the only frame.
- The hint appears on focus, in a line already reserved for it.
- An error replaces the hint with a mark and words (the one place danger text is allowed).
- Props: `label`, `hint`, `error`, `value`, `onValueChange`.

## Select
**Loud:** the chosen value.
- The trigger is Field's recessed field: the value in ink, the chevron in grey.
- The list marks the chosen option with a check and nothing else; a description sits in grey on the option's own line only when needed.
- Past 7 options it is a Combobox (type to filter).
- Props: `label`, `options`, `value`, `onValueChange`, `placeholder`.

## Segmented
**Loud:** the chosen segment, raised and in ink.
- The others are grey words in a sunken track.
- Two to five options; more is a Select. Words or icons, never both. Arrow keys move the choice.
- Props: `options`, `value`, `onValueChange`, `label`.

## Slider
**Loud:** the value, in ink at weight on the label's line, tabular.
- A thin recessed track; the filled part is a data mark, never the accent.
- End labels are words, and only when the ends mean something.
- Props: `label`, `value`, `onValueChange`, `range`, `format`.

## Switch
**Loud:** the setting's name.
- The switch sits on the right; the whole row is the target.
- A description only when it changes what the switch means: grey, one line.
- Disabled says why in words, never a faded row with no reason.
- Props: `label`, `description`, `checked`, `onCheckedChange`, `disabled`.

## Menu
**Loud:** the item under the pointer or focus, a soft fill. Nothing else is filled.
- Shortcuts grey on the right. Icons only when every item has one.
- Groups get a grey label, not a line. The one line comes before the destructive item, in danger words.
- Item props: `onSelect`, `keys`, `icon`, `danger`, `disabled`.

## Dialog
**Loud:** the title, as a question.
- The body says what happens, grey, one or two lines.
- No close X when there is a Cancel. Esc and a click outside both cancel.
- A destructive confirm is the only red fill.
- Props: `open`, `onOpenChange`, `title`, `children`, `actions`.

## Table
**Loud:** each row's name, the first column at weight 500. Every other cell is regular.
- Headers are 12px grey labels; the sorted one is in ink with its arrow.
- Numbers right-aligned and tabular. Status is a mark plus a word.
- Hairlines between rows; no zebra stripes, no vertical lines, in any world.
- Props: `columns`, `rows`, `sort`, `onSortChange`, `onRowAction`.

## Stat
**Loud:** the figure (28 to 32px), one per object. The label above it in grey.
- The change reads before to now ("4 since 9:00") with an arrow mark, never a bare +4.
- In a group only one figure is large; the others are row-sized values under it.
- Props: `label`, `value`, `change`, `format`, `trend`.

## Tabs
**Loud:** the open tab, in ink with a 2px rule under it.
- The others are grey words. No box around the panel: the rule under the tabs is the only line.
- Arrow keys move, and the panel follows. When they don't fit, the row scrolls; there is no More menu. Past six tabs it is a Select.
- Rest: the open tab. Nothing else is drawn.
- Props: `tabs`, `value`, `onValueChange`, `label`.

## Tooltip
**Loud:** the words.
- One short line, and its key in grey. No title, no picture, no link: anything with an action is a Popover.
- It names an icon-only button or finishes cut-off text. Anything that already has words gets none.
- It waits half a second, then moves to a neighbour instantly.
- Rest: nothing.
- Props: `content`, `keys`, `children`.

## Popover
**Loud:** what you opened it for.
- It opens from the thing you pressed and holds one small task. A title only when the trigger doesn't already say it.
- No close X. Esc and a click outside close it, and focus goes back to the trigger.
- On a phone it is a bottom sheet, the same as a dialog.
- Rest: nothing but its trigger.
- Props: `trigger`, `children`, `title`, `open`, `onOpenChange`.

## Progress
**Loud:** how far, in words or a percent on the label's line, in tabular figures.
- The bar is a thin data mark under it.
- With no number yet, the bar moves and the words say what is happening. No spinner as well.
- Done says Done in words, then the row goes. It doesn't stay at 100%.
- Rest: nothing.
- Props: `value`, `max`, `label`, `format`.

## Confirm
**Loud:** what you're about to do, in the track's words, naming the thing.
- Only for what can't be undone. Anything you can undo gets an Undo toast and no confirm.
- Let go early and it slides back. At the end it fills in red and says it's done. The keyboard reaches the end with → or End.
- Rest: the track and its words.
- Props: `label`, `onConfirm`, `method`, `disabled`.

## Distribution
**Loud:** the biggest share, named large above one bar.
- The rest are shades of one data colour, biggest first. At most four parts and Other.
- A legend sits under the bar in grey, with each value in ink. No donut and no hover-only numbers: every value is written.
- Rest: the bar and its legend.
- Props: `label`, `parts`, `format`.

## Chart
**Loud:** the latest value, written large above the line. The line ends in a dot at it.
- No gridlines and no frame, in every world. Only the baseline, and the axis says its two ends.
- One series in the data colour. A second one is grey. Values show under the pointer, but never only there.
- Rest: the line and its latest value.
- Props: `label`, `labels`, `series`, `format`, `baseline`.

## List
**Loud:** each item's title, in ink at 500.
- One grey line under it, and one grey value at the end.
- No cards and no lines between rows. The hover fill shows the row's edge.
- A row's own action shows on hover or focus. The row itself opens the item.
- Rest: the titles. An empty list says so in one grey line.
- Props: `items`, `onOpen`, `label`, `empty`.

## Avatar
**Loud:** the face: a picture when there is one, else initials on a colour from the name.
- Round in Depth and Matte.
- A status dot only when presence matters, and the word is in its name.
- A stack shows three and a count. The names are in the stack's label.
- Rest: the face alone.
- Props: `name`, `src`, `size`, `status`.

## Toast stack
**Loud:** the newest toast, in front.
- Older ones tuck behind it, smaller, at most three. Hover or focus fans them out, and their timers stop.
- Each toast is one line with at most one action.
- Errors stay until you act on them. Everything else leaves on its own.
- Rest: nothing.
- Props: the toast takes `message` and `action` (`label`, `onClick`, `keys`); `toast.error` is the one that stays. The Toaster takes none.

## Material per world
- **Depth:** glass primary, cobalt, round.
- **Rack:** grey, 2px corners. Yellow fills only the primary and a switch that is on. A single data series is drawn in ink; track clips keep their track tints. Never yellow data.
- **Matte:** ink primary, corners 22 (panel), 14 (well), 10 (controls), held by a 0.5px ring.
- **Heat:** black slab, cream words, amber, square corners.
