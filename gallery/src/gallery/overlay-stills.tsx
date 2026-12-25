/**
 * The components wall's picture of a part that only exists once something is opened: its own surface, drawn open in
 * the tile. The surfaces are the components' own, without the layer that opens them, so nothing takes focus, traps
 * keys, covers the page or is announced. Which parts are drawn so is OPEN_OVERLAYS in home-tile.tsx.
 */
import * as RadixDialog from "@radix-ui/react-dialog";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/button";
import { CommandPanel, FLAT_PANEL as COMMAND_FLAT } from "@/components/command-menu";
import { DialogDefaultPanel, DialogDefaultSlots } from "@/components/dialog";
import { FLAT_PANEL as HOVER_FLAT } from "@/components/hover-card";
import { ArchiveIcon, CopyIcon, EditIcon, SettingsIcon, ShareIcon, TrashIcon } from "@/components/icons";
import { MenuDefaultPanel, useMenuLook } from "@/components/menu";
import { FLAT_PANEL as POPOVER_FLAT } from "@/components/popover";
import { ToastDefaultBody } from "@/components/toast";
import { TooltipDefaultBody } from "@/components/tooltip";
import { byWorld, useMaterial, useTransition } from "@/motion";
import { MATTE_SHELL } from "@/worlds/matte/command-menu";
import { DialogMattePanel, DialogMatteSlots } from "@/worlds/matte/dialog";
import { ToastDeviceBody } from "@/worlds/device/toast";
import { ToastFlatBody } from "@/worlds/flat/toast";
import { MenuMattePanel } from "@/worlds/matte/menu";
import { ToastMatteBody } from "@/worlds/matte/toast";
import { TooltipMatteBody } from "@/worlds/matte/tooltip";

function DialogStill() {
  const material = useMaterial();
  const Panel = byWorld(material, { press: DialogDefaultPanel, matte: DialogMattePanel });
  const Slots = byWorld(material, { press: DialogDefaultSlots, matte: DialogMatteSlots });
  return (
    <RadixDialog.Root open={false}>
      <Panel sheet={false} grows={false} switches={false} className="" play={{}}>
        <Slots
          title="Publish matterui.dev v3?"
          description="Home, Work and Journal go live. You can roll back from the history."
          footer={<><Button>Cancel</Button><Button variant="primary">Publish</Button></>}
          sheet={false}
          compact={false}
          hasBody={false}
        />
      </Panel>
    </RadixDialog.Root>
  );
}

function ToastStill() {
  const content = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const move = useTransition("instant");
  const Body = byWorld(useMaterial(), { press: ToastDefaultBody, flat: ToastFlatBody, matte: ToastMatteBody, device: ToastDeviceBody });
  return (
    <div className="grid w-full justify-items-center gap-6">
      <Button>Save changes</Button>
      <div className="relative h-18 w-full">
        <Body rootProps={{}} place="top-0" fit={undefined} contentRef={content} wordsRef={words} showContent move={move} message="Settings saved" onAction={() => {}} />
      </div>
    </div>
  );
}

const COMMANDS = [
  {
    id: "recent",
    heading: "Recent",
    items: [
      { id: "billing", label: "Open billing settings", shortcut: "G B" },
      { id: "invite", label: "Invite a teammate" },
    ],
  },
];

function CommandStill() {
  const material = useMaterial();
  const shell =
    material === "matte"
      ? MATTE_SHELL
      : material === "device"
        ? "flex flex-col overflow-hidden rounded-surface text-fg [background:var(--plate-face)] shadow-[var(--plate-edge),var(--shadow-modal)]"
        : "matter-glass rounded-surface [--glass-shadow:var(--shadow-modal)] " + COMMAND_FLAT;
  return (
    <div className={"w-full " + shell}>
      <CommandPanel groups={COMMANDS} query="" onQueryChange={() => {}} onSelect={() => {}} />
    </div>
  );
}

function TooltipStill() {
  const Body = byWorld(useMaterial(), { press: TooltipDefaultBody, matte: TooltipMatteBody });
  return (
    <div className="flex items-center justify-center gap-1 pt-12">
      <Button icon={<CopyIcon />} variant="ghost" aria-label="Copy link" />
      <Button icon={<ShareIcon />} variant="ghost" aria-label="Share" />
      <div className="relative">
        <div className="absolute bottom-full left-1/2 mb-2 flex w-max -translate-x-1/2">
          <Body side="top" content="Archive project" keys="E" instant play={{}} />
        </div>
        <Button icon={<ArchiveIcon />} variant="ghost" aria-label="Archive project" />
      </div>
      <Button icon={<SettingsIcon />} variant="ghost" aria-label="Project settings" />
      <Button icon={<TrashIcon />} variant="ghost" aria-label="Delete project" />
    </div>
  );
}

function MenuStill() {
  const look = useMenuLook();
  const Panel = byWorld(useMaterial(), { press: MenuDefaultPanel, matte: MenuMattePanel });
  const row = (icon: ReactNode, label: string, keys?: string, danger?: boolean) => (
    <div className={look.row + " " + (danger ? look.toneDanger : look.tone)}>
      <span className={look.cell + (danger ? " " + look.cellDanger : "")}>{icon}</span>
      <span className="min-w-0 truncate">{label}</span>
      {keys && <span className={look.shortcut}>{keys}</span>}
    </div>
  );
  return (
    <Panel sub={false} drilling={false} frame="relative w-56 p-1 ">
      {row(<EditIcon />, "Rename", "⌘R")}
      {row(<CopyIcon />, "Duplicate", "⌘D")}
      {row(<ShareIcon />, "Share")}
      <div data-destructive="" className={look.separator} />
      {row(<TrashIcon />, "Delete", "⌫", true)}
    </Panel>
  );
}

/* The corner and paper a popover and a hover card share. */
const PAPER = "matter-glass w-full max-w-68 rounded-surface text-fg ";

function PopoverStill() {
  return (
    <div data-popover-surface="" data-depth-part="popover" className={PAPER + "p-4 " + POPOVER_FLAT}>
      <p className="mb-3 text-small font-title text-fg">Share this project</p>
      <p className="mb-3 text-small text-fg-muted">Anyone with the link can view it.</p>
      <div className="flex justify-end gap-2">
        <Button size="sm">Done</Button>
        <Button size="sm" variant="primary">Copy link</Button>
      </div>
    </div>
  );
}

function HoverCardStill() {
  return (
    <div className="grid w-full max-w-68 justify-items-start gap-2">
      <span className="text-body text-fg underline underline-offset-4">Ines Ortega</span>
      <div data-popover-surface="" data-depth-float="hover-card" className={PAPER + "p-4 " + HOVER_FLAT}>
        <p className="text-small font-title text-fg">Ines Ortega</p>
        <p className="text-small text-fg-muted">Photographer. Atlas portfolio and two other projects.</p>
        <p className="mt-3 text-caption font-normal text-fg-subtle">Active 2 hours ago</p>
      </div>
    </div>
  );
}

const STILLS = {
  dialog: DialogStill,
  toast: ToastStill,
  "command-menu": CommandStill,
  tooltip: TooltipStill,
  menu: MenuStill,
  popover: PopoverStill,
  "hover-card": HoverCardStill,
};

export default function OverlayStill({ id }: { id: string }) {
  const Still = STILLS[id as keyof typeof STILLS];
  return <Still />;
}
