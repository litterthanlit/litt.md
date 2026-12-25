/** List, the Device body: a project card is selected with Device's own latching key, not the browser's box. */
import { Checkbox } from "@/components/checkbox";
import type { ProjectPickProps } from "@/components/list";

/** Device: the latching key in the card's corner. */
export function ProjectPickDeviceBody({ name, checked, onCheckedChange }: ProjectPickProps) {
  return (
    <span data-body="device" className="absolute top-2 right-2 z-10">
      <Checkbox label={<span className="sr-only">Select {name}</span>} checked={checked} onCheckedChange={onCheckedChange} />
    </span>
  );
}
