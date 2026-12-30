# Anatomies

Approved by Nick. Each part names its one loud thing first, then what stays quiet. The hierarchy is the same in every world; only the material changes (see the end of this file). Build Depth first, then carry the same anatomy into each world.

Three habits hold across every part. A count is said in words inside a sentence ("Three of seven done", "Four agents working"), never as a digit badge. Agent parts show no clocks and no elapsed times; when something happened belongs to the history, not the row. A quantity is a thin line, and its number shows when you reach for it.

## Crew
**Loud:** the agent that needs you.
- What needs you goes first, on the paper itself, with no fill: its question and its own Deny / Allow.
- Two or more asking stack, oldest first, split by a hairline. Only the first Allow is primary.
- Depth lists the others with each agent's own mark, and folds them only when there are more than five.
- Elsewhere the others fold into one grey line under a hairline ("Three others working"). It opens to their rows: status mark, name in ink, activity in grey. No times.
- Rest: one line, "Four agents working". It opens to the rows.
- One part: `AgentStatus` folds into Crew.
- No bars, percentages, tasks-done line or head in any world. Press is a raised card, Device sits on the body with a hairline and no box, Rack is a plain grey panel with no outline.
- Rack lists every agent, as Depth does, each as four tiles with shapes of its own that change places while it works. Done, it is one tile; stopped, it is grey; failed, it is red. The words say each state.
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
- Depth leads with the agent's own mark and name (`agent`) and says what it is doing. Press heads the card with `title`. Matte says why a run failed and offers Try again (`onRetry`).
- **Props:** `steps`, `answer`, `state`, `elapsed`, `onStop`, `agent`, `title`, `onRetry`.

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

## Gauge
**Loud:** the figure, in the opening of one arc of fine ticks. No needle, no glow.
- The label sits over the figure and one line may sit under it. In Heat the figure is the big one and widens as it climbs.
- Depth draws one big number under a smooth glass arc, with the label under the figure; it ignores `hue`, `ramp` and `ticks`. Heat draws a `redline`, and nothing else on it is red.
- Props: `label`, `value`, `min`, `max`, `valueText`, `figure`, `caption`, `hue`, `limit`, `ramp`, `redline`, `size`, `ticks`.
- Rack bends one arc of square tiles, filled from the start.

## Context meter
**Loud:** the percent, as "62% of context".
- The words under it say what fills it, in grey ("Files 38% · Conversation 16% · Tools 8%"). No bar and no edge line: either would say the figure a second time.
- Rack draws a black well that fills with tiles, a hue for each source. What is added falls in from the top. Each source is named under it beside its square and its share.
- Matte draws the parts as a bar of blocks, 28px high, in up to four data colours, and names each part under it with its amount. Point at a part and its block comes up while the figure turns to its share.
- Depth draws a glass ring with a list that adds up to its total.
- Compact appears on demand.
- Props: `sources`, `limit`, `onCompact`.

## Toast
**Loud:** what happened, in one line, with Undo and ⌘Z.
- No title, no close button, no timer bar.
- Props: `message`, `action` (`label`, `onClick`, `keys`).

## Usage block
**Loud:** the spend.
- One line chart. Three quiet facts under a hairline.
- The change is said in words ("$212 more than last month"), with no green or red arrow: spending more is not good news.
- **Props:** none. The sample data sits at the top of the file; `Allowance`, its sibling card, keeps `title`, `windows`, `windowId`, `defaultWindowId` and `onWindowChange`.

## Settings block
**Loud:** each setting's name.
- Grey section labels. Rows with switches. No boxes.
- Secondary actions appear on demand.
- **Props:** none. The saved values sit at the top of the file; Change and Delete wait for hover or focus and open a dialog. Deleting the studio asks you to type its name.

## Deploy block
**Loud:** where the deploy is.
- The step names are the progress: past steps in ink, the current one at weight, the rest grey. No bars.
- Each state says itself in one word beside its mark, in every state (Building, Failed, Ready), so nothing rests on position or colour alone.
- Logs is a ghost button, Cancel is secondary.
- **Props:** none. The deploy and its build script sit at the top of the file; `useBuild` stands in for your build's stream.
- Rack runs the build's own log across a black panel and draws a check mark in tiles behind it, a hue for each step. A failed build leaves a red cross. The sentence over it says the same news.

## Button
**Loud:** the label.
- One primary per view; its key hint sits inside it, in grey.
- Pending keeps the width, and nothing moves. In Press the key stays down, with no spinner, until the work ends (forced colors can't draw a sunk key, so there a spinner shows). Elsewhere a spinner takes the key hint's place, or the icon's; a button that is words alone shows it in the centre, in place of the words.
- Danger is red words until a dialog makes it the confirm, the only red fill in the system.
- In Depth the rim of a primary or secondary button catches light that follows the finger; it says nothing, so it is not drawn on touch or with reduced motion.
- Props: `variant`, `icon`, `keys`, `pending`, `size`.

## Card
**Loud:** its title.
- One object on a surface of its own; a linked card is one real link over the whole of it.
- In Depth its rim catches the light that follows the finger, unless a button inside it is nearer.

## Field
**Loud:** what you typed.
- The label sits above in grey; no box around the pair. The recessed field is the only frame.
- Matte by day: the field is white with a fine edge, not recessed. A disabled field is grey.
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
- In Depth the track is a lit glass tube with one clear bead, which stretches the way a hand moves it, never past the track's end; a key moves it at once.
- End labels are words, and only when the ends mean something.
- Matte: a white slab in a tray is the handle and the reading, with a grip near its leading edge; no bead, line or end words (screen readers still hear them). A range is a slab between two grips.
- Props: `label`, `value`, `onValueChange`, `range`, `format`.
- Rack uncovers square tiles, three of a hue and then the next, with an ink bar at the value.

## Switch
**Loud:** the setting's name.
- The switch sits on the right; the whole row is the target.
- A description only when it changes what the switch means: grey, one line.
- Disabled says why in words, never a faded row with no reason.
- Props: `label`, `description`, `checked`, `onCheckedChange`, `disabled`.
- Rack hops one square tile between two places: ink when off, yellow in a black box when on, with the word in the place it left.

## Menu
**Loud:** the item under the pointer or focus, a soft fill. Nothing else is filled.
- Shortcuts grey on the right. Icons only when every item has one.
- Groups get a grey label, not a line. The one line comes before the destructive item, in danger words.
- Item props: `onSelect`, `keys`, `icon`, `danger`, `disabled`.

## Dialog
**Loud:** the title, as a question.
- The body says what happens, grey, one or two lines.
- No close X when there is a Cancel. Esc and a click outside both cancel.
- A destructive confirm is the only red fill. In Depth it is red words, and the final yes is the blue glass.
- A deletion that can't be undone asks you to type the thing's name: one field, one red key. The match ignores case and outer spaces, pasting works, and Enter deletes only when it matches. Focus opens in the field, and the field's label says why the key is unavailable.
- A small deletion that can be undone asks nothing and offers Undo in a toast.
- Props: `open`, `onOpenChange`, `title`, `children`, `actions`.

## Table
**Loud:** each row's name, the first column at weight 500. Every other cell is regular.
- Headers are 13px grey words; the sorted one is in ink with its arrow.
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

## Card progress
**Loud:** the card's name. The words under it say how far.
- For a card that is one job. In Matte a soft tint crosses the whole card from the start edge and clears when done; other worlds draw their Progress under the words. A table row, a dialog, a card with two jobs and anything that isn't a card keep a bar.
- Waiting has no tint. A failure keeps its words and a mark, with no tint.
- Props: `value`, `label`, `children`, `done`.

## Confirm
**Loud:** what you're about to do, in the track's words, naming the thing.
- For weighty actions: publish, send, accept, cancel a plan, update firmware.
- Never for deleting. A deletion that can't be undone asks you to type the thing's name (see Dialog). Anything you can undo gets an Undo toast and no confirm.
- Let go early and it slides back. At the end it says it's done, with no red. The keyboard reaches the end with → or End.
- Matte: the Slider's white slab in its tray, a fixed width, with the words beside it. No red fill: the check and Done say it.
- Depth: a clear bead in a tube that fills with light.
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
- Rest: the titles. An empty list says so in one grey line, or, where a name is enough to add one, is its Add row alone.
- Props: `items`, `onOpen`, `label`, `empty`, and `children` for rows of your own after the items.

## Add row
**Loud:** the row's words, at 500, after a plus.
- The last row of a list, and the only one while it is empty. Use it where a name is enough (collections, tags, folders, projects); keep the usual empty state for inviting people, connecting an account, importing, carts, activity and searches that found nothing.
- Pressed, it is a field in the same place at the same height. No pop up, and nothing under it moves. A small Add appears once there are words.
- Enter adds and keeps the field open. Escape closes it and returns focus to the row. Leaving it empty closes it; leaving it with words keeps them.
- A refused name keeps its words and says why under the field.
- One quiet line under it: the hint while the list is empty, "Enter adds it. Escape closes." while open.
- Props: `label`, `first`, `empty`, `hint`, `onAdd`.

## Avatar
**Loud:** the face: a picture when there is one, else initials on a colour from the name.
- Round in Depth and Matte.
- Plain: grey initials with no disc and no colour, a square photo, a stack side by side with nothing overlapped.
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

## Message
**Loud:** the words.
- Your turn is an ink bubble on the right, and a soft one in Depth. The agent's turn is words on the page: no bubble, no paper.
- No names or avatars when two talk. A name shows only when more than two speak.
- Copy and Retry show on hover or focus, and always on the latest turn.
- An error is one line in red words with Retry, in place of the actions.
- Rest: the words.
- Props: `from`, `name`, `streaming`, `error`, `onRetry`. The words and attachments are its children.

## Thinking
**Loud:** nothing once it's done. While it thinks, the word "Thinking".
- One grey line: "Thinking" while active, "Thought" when done. No clock and no duration.
- It opens on demand to the reasoning, in grey, indented. It folds itself closed when done.
- No paper and no frame.
- Rest: one grey line.
- Props: `active`, `open`, `onOpenChange`. The reasoning is its children.

## Tool call
**Loud:** what it touched: the target, in ink mono.
- One row: status mark, the action in grey, the target, and the result in grey words ("five sources"). Diff counts keep green and red.
- Failed and waiting say themselves in a word. Done and running are a mark only.
- No card per call and no duration. Input and output open on demand, in one grey well.
- A run of calls folds into one grey line ("Four tool calls") that opens on demand.
- Asking to run is the Approval part, not a tool call.
- Rest: one grey line per call, or one for the run.
- Props: `status`, `action`, `target`, `result`. The details are its children. The group takes `summary` and children.

## Plan
**Loud:** the step that's running, in ink at weight.
- Done steps are grey with a tick. Waiting steps are grey with an empty ring. Failed and skipped say so in a word.
- Progress is said once, in words above the list: "Three of seven done". No rail.
- No paper and no times. A step's detail is one grey line under it, shown while it runs or fails.
- Rest: the label line and the running step; the list opens on demand.
- Rack always shows the whole list under "Step 3 of 5". Each step has a tile, done ones join into one block, the running one is four tiles changing places, and a failed one is red and says so.
- Props: `label`, `steps`. A step is `label`, `status`, `detail`.

## Run list
**Loud:** the run that needs you, first, its title at 500.
- Rows: status mark, title in ink, one grey line. The status word appears only for needs you and failed.
- A running run's progress is a thin line under its row; the percent shows on hover or focus.
- No count in the header and none in the filter. The filter is All / Needs you. No times.
- Stop or Archive shows on hover or focus. The selected row is lifted.
- Rest: the titles. An empty list says so in one grey line.
- Heat fills the row that needs you and puts Allow on it (`onAllow`).
- Props: `runs`, `selectedId`, `onSelect`, `onAction`, `onAllow`, `label`.

## Sources
**Loud:** the answer's own words. A citation is a small grey number in the line.
- Hover or focus on a citation waits half a second, then shows site, title and passage.
- The list: title in ink, site in grey. No count, no paper, no "read 2 minutes ago".
- Reaching a row lights its citations in the answer.
- Rest: the titles.
- Props: `Sources` takes `sources` and children; `Citation` takes `source`; `SourceList` takes `label`. A source is `id`, `title`, `url`, `site`, `passage`.

## Code block
**Loud:** the code.
- One grey well, no hairline and no header bar. A filename, when it matters, is one grey mono line above the well.
- Copy shows on hover or focus in the top corner and says Copied in its tooltip.
- A diff keeps its + and − in green and red, with a faint band on the changed lines.
- Long code scrolls inside the well. No wrap switch.
- Rest: the code.
- Props: `code`, `lang`, `filename`, `label`, `lineNumbers`.

## Checkpoints
**Loud:** the Now line.
- Rows: the verb in grey, the file in ink mono, diff counts in green and red. No times on rows and no big figure.
- Drag Now up, or use the arrow keys, to preview. Undone rows go grey and struck through.
- The footer says in words what Rewind undoes ("Undoes three turns"), and Rewind is the primary. After rewinding it becomes Redo.
- Rest: the list and the Now line.
- Props: `checkpoints`, `onRewind`, `onRedo`, `label`.

## Tool permissions
**Loud:** each tool's name.
- Rows: the logo in grey, the name in ink, the scope in grey, a switch at the end. The switch alone says on or off; the logo doesn't change.
- No count, no paper, no bead behind the logo.
- A locked tool has a locked switch and says why in its scope line.
- Rest: the names.
- Props: `tools`, `value`, `onValueChange`, `label`.

## Checkbox
**Loud:** the option's words.
- The box sits left of its words and the whole row is the target. Checked is an ink box with a tick; unchecked is a recessed box with no colour. Some-but-not-all is a dash.
- A group has a grey legend above it and no frame around it.
- An error takes the group's help line, with a mark and words, as in Field.
- Props: `label`, `description`, `checked`, `onCheckedChange`, `disabled`. Group: `legend`, `options`, `value`, `onValueChange`, `error`.

## Combobox
**Loud:** what you typed, then the first match.
- Field's recessed field. Typing filters the list; the matched letters are ink and the rest grey.
- No match says so in one grey line ("Nothing called teel"), never an empty box.
- With many values, the chosen ones sit in the field as Tags; past three they fold into words ("Four chosen").
- Props: `label`, `options`, `value`, `onValueChange`, `multiple`.

## Date picker
**Loud:** the chosen date, in words ("Tue 14 Jan").
- The trigger is Field's recessed field with the date in words, never a format hint like DD/MM/YYYY. Typing a date in any common form works.
- In the calendar, today is ink at weight, the chosen day is an ink fill, and days you can't pick are grey. No week numbers and no lines between days.
- A range tints the days between it, with its ends in ink.
- Presets ("Last week") only when the task has them, as grey words above the calendar.
- Props: `label`, `value`, `onValueChange`, `mode`, `range`.

## Number field
**Loud:** the number, in ink, tabular.
- Field's recessed field, with the unit in grey after the number inside it.
- The steppers show when reached for. The arrow keys always step it, and holding a stepper repeats.
- Out of range says the limit in words on the hint line ("Up to 64"), and keeps what you typed until you leave the field.
- Props: `label`, `value`, `onValueChange`, `range`, `unit`.

## Accordion
**Loud:** the open section's title.
- Titles in ink with a grey chevron at the end, a hairline between sections, and no cards.
- One open at a time unless `multiple`. Opening pushes what's below; nothing animates on first paint.
- Props: `items`, `value`, `onValueChange`, `multiple`.

## Breadcrumb
**Loud:** where you are: the last crumb, in ink, not a link.
- The crumbs before it are grey links, split by a grey slash.
- Past four, the middle folds into "…", which unfolds the hidden crumbs in place.
- Props: `items`, `label`.

## Pagination
**Loud:** where you are, said in words ("21 to 40 of 312").
- Previous and Next are quiet buttons. No row of page numbers.
- At either end its button stays in place, disabled, so nothing shifts.
- Props: `page`, `pageSize`, `total`, `onPageChange`, `label`.
- Rack gives each page a square, and one bright tile jumps to yours. Past seven the squares follow you; a very narrow box keeps Previous and Next.

## Tag
**Loud:** the word.
- Grey words on a soft tint, no border, and no icon unless it is a status mark.
- A status tag puts its mark beside the word (Failed, Ready); the colour is only on the mark.
- A removable tag shows its × when reached for. In a field, Backspace removes the last one.
- Props: `children`, `status`, `onRemove`.

## Callout
**Loud:** the message, one sentence in ink.
- No box: a status mark on the left, then the words. A grey second line only when it adds something.
- At most one action, a text button on the sentence's line.
- A warning or an error is announced once; information is not.
- Props: `tone`, `title`, `children`, `action`, `onDismiss`.

## Command menu
**Loud:** what you typed, then the first match, a soft fill.
- One field and one list. No tabs and no footer of key hints. Groups get a grey label.
- Shortcuts sit grey on the right of their item. Recent items show only before you type.
- No match says so in one line and offers the nearest thing ("Search the docs for teel").
- Props: `groups`, `onSelect`, `open`, `onOpenChange`, `placeholder`.

## Token input
**Loud:** the tokens, as Tags.
- Field's recessed field. Enter, a comma or a paste makes a Tag. Backspace in an empty field takes the last one back into the text.
- A token that fails the check stays, with an error mark, and its reason takes the hint line.
- Past three, it folds into words when you leave the field ("Four added").
- Props: `label`, `value`, `onValueChange`, `validate`, `max`.

## File drop
**Loud:** the sentence that says what to do ("Drop PDFs here, or choose files").
- The dashed well is the one box that carries: it turns to an ink outline while a file is over it.
- Files land as rows: the name in ink, the size in grey, a thin line while it uploads, and a × when reached for.
- A file it can't take says why on its own row, and is announced.
- Props: `label`, `accept`, `maxSize`, `multiple`, `onFiles`. A row: `file`, `progress`, `error`, `onRetry`, `onRemove`.

## Code input
**Loud:** the digits.
- One recessed cell per digit, with no dashes and no gap between. Typing moves on, Backspace moves back, and a paste fills every cell.
- The last digit completes it; nothing waits for a button.
- A wrong code says so, keeps the digits and selects them, so typing again replaces them.
- Props: `label`, `length`, `value`, `onValueChange`, `onComplete`.
- Rack lands each digit as a tile. A wrong code turns them red, a right one green and closed up into one block.

## Option picker
**Loud:** the chosen value, after its name ("Colour · Sand").
- Values are quiet segments; colours are round swatches. The chosen one has an ink ring and nothing else.
- Sold out stays in place and stays focusable, grey with a diagonal line, and a screen reader hears "sold out".
- Props: `name`, `values`, `value`, `onValueChange`.

## Card picker
**Loud:** the chosen card's title.
- Each card is a box because it carries a picture or a detail line. Without either, it is a Segmented or a Checkbox group.
- Unchosen cards have a hairline. The chosen one has an ink ring, and no extra tick or badge.
- Props: `legend`, `options`, `value`, `onValueChange`.

## Color picker
**Loud:** the colour itself.
- A square of shade over a thin hue line, then the hex value in ink. No alpha unless the task asks for it.
- Swatches, when given, sit in a row below; the chosen one is ringed.
- Dragging changes it live. The arrow keys move the handle, and Shift moves it further.
- Props: `label`, `value`, `onValueChange`, `swatches`.

## Form
**Loud:** the submit button, the one accent.
- One column, labels above fields. A section is a heading with a hairline above it, never a card.
- Matte: a form with a submit sits on one white sheet, its buttons in a footer under a hairline, Cancel then the ink key.
- Errors show after a submit, not while typing: a short list at the top, each a link to its field, and focus moves there.
- Props: `onSubmit`, `children`. `onSubmit` returns the problems, or the words that say it worked.

## Steps
**Loud:** the current step's name.
- Said in words too ("Step two of four"), never in numbered circles. Steps are words with a hairline between.
- Done steps are grey with a tick, and link back. Later steps are grey.
- On a phone it becomes the one sentence ("Step two of four · Shipping").
- Props: `steps`, `current`, `onStepSelect`, `label`.
- Rack builds a flight of blocks: done is green and closed up, now is tall and in ink, to come is low and grey.

## Tree
**Loud:** the selected row.
- Rows in ink with a grey chevron. Depth is indent alone, with no guide lines, in every world.
- Icons only when they tell kinds apart. A row's detail shows when the row is reached for.
- The arrow keys move, open and close, as in any tree.
- Props: `items`, `label`, `selected`, `onSelect`, `defaultExpanded`.

## Action bar
**Loud:** the count, in words ("Three photos selected").
- It shows only while something is selected and floats at the foot. It is a box because it floats.
- Actions are quiet; a destructive one has red words. The × or Escape clears it.
- Announced when it appears; focus stays where it was.
- Props: `count`, `noun`, `onClear`, `children`.

## Material per world
- **Depth:** glass primary, cobalt, round.
- **Rack:** light panels on a grey page, 2px corners, black panels for what the machine says. Yellow fills only the primary and a switch that is on. Fills alone say what a thing is: no outlines and no shadows. Data is full-strength tiles, a single series in blue; a line stays ink. Never yellow data. When an edge you move lines up with another (a clip's start or end, two stacked dividers), one ink hairline (1px `--fg`, `CanvasText` in forced colors) runs the panel's height there, starting under a ruler so it cuts no words, and the value says "lined up". It is there or it is not, never fades, and never shows before you move something.
- **Matte:** ink primary, corners 22 (panel), 14 (well), 10 (controls), held by a 0.5px ring.
- **Heat:** black slab, cream words, amber, square corners.
