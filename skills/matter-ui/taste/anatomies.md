# Anatomies

Approved by Nick. Each part names its one loud thing first, then what stays quiet. The hierarchy is the same in every world; only the material changes (see the end of this file). Build Depth first, then carry the same anatomy into each world.

## Crew
**Loud:** the agent that needs you.
- Sort by urgency.
- The one that needs you is a lifted row (a soft fill, not a frame) with its question and Deny / Allow inline.
- Every other agent is a quiet row: status icon, name in ink, activity in grey, time in grey mono.

## Approval
**Loud:** the question, as the title (`text-h4` at the label weight), with the command inline in mono.
- One muted meta line; risk is an amber triangle in that line.
- Actions: "Always allow" ghost on the left, then Deny, then "Allow once" as the primary with ↵.
- Answering swaps only the action row for the outcome and Undo in the same grid cell; the question stays, muted, so the card still says what was decided and nothing below moves. Undo takes focus. Esc denies.
- Press follows the world's press tokens, not a scale of its own.

## Run
**Loud:** the answer.
- The steps fold into one grey line ("4 steps · 1m 12s") that opens on demand.

## File changes
**Loud:** each file name, in ink. The folder is grey.
- Undo per file appears on hover or focus.
- Diff counts (+/−) keep green and red.
- Footer: "3 files", Undo all as ghost, Keep as primary.

## Composer
**Loud:** what you write.
- No frame inside the composer. Context chips are quiet.
- Model picker is a ghost button. Send is the primary with ⌘↵.

## Context meter
**Loud:** the percent.
- One bar. Its parts are listed in grey under it.
- Compact appears on demand.

## Toast
**Loud:** what happened, in one line, with Undo and ⌘Z.
- No title, no close button, no timer bar.

## Usage block
**Loud:** the spend.
- One line chart. Three quiet facts under a hairline.

## Settings block
**Loud:** each setting's name.
- Grey section labels. Rows with switches. No boxes.
- Secondary actions appear on demand.

## Deploy block
**Loud:** where the deploy is.
- Status is said once. Steps are thin bars.
- Logs is a ghost button, Cancel is secondary.

## Material per world
- **Depth:** glass primary, cobalt, round.
- **Rack:** grey, 2px corners. Yellow fills only the primary and a switch that is on. A single data series is drawn in ink; track clips keep their track tints. Never yellow data.
- **Matte:** ink primary, corners 22 (panel), 14 (well), 10 (controls), held by a 0.5px ring.
- **Heat:** black slab, cream words, amber, square corners.
