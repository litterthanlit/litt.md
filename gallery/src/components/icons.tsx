/**
 * Icons: one line set on one grid. 24 units, currentColor, so an icon takes the text
 * color it sits in. Every icon is one line, 2.2 units wide with round ends, so it weighs about what the words beside it
 * weigh. Each icon is a drawing of up to four parts, rendered by Icon:
 * - line: the drawing itself, a stroke. `weight` sets another width where a bar is the shape (pause, the bar chart).
 * - gap: strokes knocked out of the line by a mask, never painted in a background color, so the icon works on any
 *   surface, glass included.
 * - over: a line that passes through that gap, such as the slash of the eye.
 * - dot: a small filled mark, such as the point of an i, or the solid warning triangle.
 * Corners bend by about 1.6 units, and arrowheads and chevrons less, so they still point. Every icon stays inside 1 to
 * 23. Parts that do not touch leave a gap that survives at 12px.
 * Two exceptions are solid, so the state reads before its shape does: a step that is done or failed (StatusIcon), and
 * the warning triangle, whose yellow is too light for a line.
 * Decorative unless labelled: an icon-only button names itself with aria-label.
 */
import { useId, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & {
  /** Width and height in pixels. The drawing scales from its 24-unit grid and the line scales with it. */
  size?: number;
};

/** One icon's drawing: each part is a path's d. */
type Drawing = { line?: string; weight?: number; gap?: string; over?: string; dot?: string };

function Icon({ size = 16, draw = {}, children, ...rest }: IconProps & { draw?: Drawing; children?: ReactNode }) {
  const { line, weight, gap, over, dot } = draw;
  const mask = useId().replace(/[^\w-]/g, "");
  return (
    <svg data-depth-glyph="" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight ?? 2.2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {gap && (
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" stroke="none" /* matter-allow: mask luminance, white keeps */ />
          <path d={gap} strokeWidth={3.6} stroke="black" /* matter-allow: mask luminance, black cuts */ />
        </mask>
      )}
      {line && <path d={line} mask={gap ? `url(#${mask})` : undefined} />}
      {over && <path d={over} />}
      {dot && <path d={dot} fill="currentColor" stroke="none" />}
      {children}
    </svg>
  );
}

/* Navigation: where you are and where you go. */
export const ChevronLeftIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M15 5L8.49 11.51Q8 12 8.49 12.49L15 19" }} />;
export const ChevronRightIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 5L15.51 11.51Q16 12 15.51 12.49L9 19" }} />;
export const ChevronUpIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 15L11.51 8.49Q12 8 12.49 8.49L19 15" }} />;
export const ChevronDownIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 9L11.51 15.51Q12 16 12.49 15.51L19 9" }} />;
export const ChevronsUpDownIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7.5 9L11.51 4.99Q12 4.5 12.49 4.99L16.5 9M7.5 15L11.51 19.01Q12 19.5 12.49 19.01L16.5 15" }} />;
export const ArrowLeftIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M20.5 12L4 12M11 5L4.25 11.75Q4 12 4.25 12.25L11 19" }} />;
export const ArrowRightIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.5 12L20 12M13 5L19.75 11.75Q20 12 19.75 12.25L13 19" }} />;
export const ArrowUpIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12 20.5L12 4M5 11L11.75 4.25Q12 4 12.25 4.25L19 11" }} />;
export const ArrowDownIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12 3.5L12 20M5 13L11.75 19.75Q12 20 12.25 19.75L19 13" }} />;
export const ArrowUpRightIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M6 18L17.5 6.5M8 6.5L17.15 6.5Q17.5 6.5 17.5 6.85L17.5 16" }} />;
export const HomeIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 10.74Q4 10 4.56 9.52L10.96 4.08Q12 3.2 13.04 4.08L19.44 9.52Q20 10 20 10.74L20 18.9Q20 20.5 18.4 20.5L16.6 20.5Q15 20.5 15 18.9L15 15.6Q15 14 13.4 14L10.6 14Q9 14 9 15.6L9 18.9Q9 20.5 7.4 20.5L5.6 20.5Q4 20.5 4 18.9Z" }} />;
export const MenuIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 6L21 6M3 12L21 12M3 18L21 18" }} />;
export const SidebarIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 6.1Q3 4.5 4.6 4.5L19.4 4.5Q21 4.5 21 6.1L21 17.9Q21 19.5 19.4 19.5L4.6 19.5Q3 19.5 3 17.9ZM9.5 4.5L9.5 19.5" }} />;
export const ExpandIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M14 3L20.65 3Q21 3 21 3.35L21 10M21 3L14 10M10 21L3.35 21Q3 21 3 20.65L3 14M3 21L10 14" }} />;
export const ShrinkIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M21 3L14 10M14 3.5L14 9.65Q14 10 14.35 10L20.5 10M3 21L10 14M10 20.5L10 14.35Q10 14 9.65 14L3.5 14" }} />;
export const UndoIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 4L4.25 8.75Q4 9 4.25 9.25L9 14M4 9L14.5 9A5.25 5.25 0 0 1 14.5 19.5L8.5 19.5" }} />;
export const RedoIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M15 4L19.75 8.75Q20 9 19.75 9.25L15 14M20 9L9.5 9A5.25 5.25 0 0 0 9.5 19.5L15.5 19.5" }} />;
export const RetryIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M20 12A8 8 0 1 1 17.6 6.3L20 8.6M20 3L20 8.25Q20 8.6 19.65 8.6L14.4 8.6" }} />;
export const LogOutIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M10.5 4L5.6 4Q4 4 4 5.6L4 18.4Q4 20 5.6 20L10.5 20M9.5 12L20.5 12M16 7L20.75 11.75Q21 12 20.75 12.25L16 17" }} />;

/* Actions: what a control does. */
export const SearchIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 10A7 7 0 0 1 17 10A7 7 0 0 1 3 10ZM15 15L21 21" }} />;
export const PlusIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12 4L12 20M4 12L20 12" }} />;
export const MinusIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 12L20 12" }} />;
export const XIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5" }} />;
export const CheckIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 12.5L8.98 17.48Q9.5 18 9.99 17.46L20 6.5" }} />;
export const EditIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M15.37 4.63Q16.5 3.5 17.63 4.63L19.37 6.37Q20.5 7.5 19.37 8.63L8.84 19.16Q8.5 19.5 8.02 19.6L5.75 20.05Q3.5 20.5 3.95 18.25L4.4 15.98Q4.5 15.5 4.84 15.16ZM13.2 6.8L17.2 10.8" }} />;
export const CopyIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 10.6Q9 9 10.6 9L19.4 9Q21 9 21 10.6L21 19.4Q21 21 19.4 21L10.6 21Q9 21 9 19.4ZM15.5 3.5L5.1 3.5Q3.5 3.5 3.5 5.1L3.5 15.5" }} />;
export const LinkIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M10.5 7.5L12.8 5.2A4.24 4.24 0 0 1 18.8 11.2L16.5 13.5M13.5 16.5L11.2 18.8A4.24 4.24 0 0 1 5.2 12.8L7.5 10.5M9.3 14.7L14.7 9.3" }} />;
export const ShareIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12 15L12 3.5M7 8L11.75 3.25Q12 3 12.25 3.25L17 8M4 13L4 18.9Q4 20.5 5.6 20.5L18.4 20.5Q20 20.5 20 18.9L20 13" }} />;
export const DownloadIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12 3L12 14.5M7 10L11.75 14.75Q12 15 12.25 14.75L17 10M4 13L4 18.9Q4 20.5 5.6 20.5L18.4 20.5Q20 20.5 20 18.9L20 13" }} />;
export const SendIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.63 5.17Q3 3.2 4.87 4.08L19.88 11.19Q21.6 12 19.88 12.81L4.87 19.92Q3 20.8 3.63 18.83L5.71 12.27Q5.8 12 5.71 11.73ZM5.8 12L12.5 12" }} />;
export const MicIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8.7 6.3A3.3 3.3 0 0 1 15.3 6.3L15.3 11.2A3.3 3.3 0 0 1 8.7 11.2ZM5 11A7 7 0 0 0 19 11M12 18L12 21.5" }} />;
export const PaperclipIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M20 11L11.7 19.3A4.91 4.91 0 0 1 4.75 12.35L13.2 3.9A3.3 3.3 0 0 1 17.85 8.55L9.6 16.8" }} />;
export const TrashIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 7.4L21 7.4M9 7.4L9 4.3Q9 3 10.3 3L13.7 3Q15 3 15 4.3L15 7.4M5.2 11.2L5.2 19.7Q5.2 21 6.5 21L17.5 21Q18.8 21 18.8 19.7L18.8 11.2" }} />;
export const ArchiveIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 5.6Q3 4 4.6 4L19.4 4Q21 4 21 5.6L21 7.4Q21 9 19.4 9L4.6 9Q3 9 3 7.4ZM5 9L5 18.4Q5 20 6.6 20L17.4 20Q19 20 19 18.4L19 9M10 13.5L14 13.5" }} />;
export const FilterIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4.97 6.57Q3 4 6.24 4L17.76 4Q21 4 19.03 6.57L14.83 12.07Q14.5 12.5 14.5 13.04L14.5 17.64Q14.5 20 12.31 19.12L10.51 18.4Q9.5 18 9.5 16.92L9.5 13.04Q9.5 12.5 9.17 12.07Z" }} />;
export const SortIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7.5 20L7.5 4M3 8.5L7.25 4.25Q7.5 4 7.75 4.25L12 8.5M16.5 4L16.5 20M12 15.5L16.25 19.75Q16.5 20 16.75 19.75L21 15.5" }} />;
export const SlidersIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M2.8 7.5L11.7 7.5M18.3 7.5L21.2 7.5M2.8 16.5L5.7 16.5M12.3 16.5L21.2 16.5M12 7.5A3 3 0 0 1 18 7.5A3 3 0 0 1 12 7.5ZM6 16.5A3 3 0 0 1 12 16.5A3 3 0 0 1 6 16.5Z" }} />;
export const SettingsIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12.45 5.42Q13.28 5.42 13.76 4.74L14.16 4.18Q14.87 3.15 15.95 3.78L17.14 4.47Q18.22 5.09 17.7 6.22L17.41 6.85Q17.06 7.6 17.47 8.32L17.92 9.1Q18.34 9.82 19.16 9.89L19.85 9.95Q21.1 10.07 21.1 11.31L21.1 12.69Q21.1 13.93 19.85 14.05L19.16 14.11Q18.34 14.18 17.92 14.9L17.47 15.68Q17.06 16.4 17.41 17.15L17.7 17.78Q18.22 18.91 17.14 19.53L15.95 20.22Q14.87 20.84 14.16 19.82L13.76 19.26Q13.28 18.58 12.45 18.58L11.55 18.58Q10.72 18.58 10.24 19.26L9.84 19.82Q9.13 20.84 8.05 20.22L6.86 19.53Q5.78 18.91 6.3 17.78L6.59 17.15Q6.94 16.4 6.53 15.68L6.08 14.9Q5.67 14.18 4.84 14.11L4.15 14.05Q2.9 13.93 2.9 12.69L2.9 11.31Q2.9 10.07 4.15 9.95L4.84 9.89Q5.67 9.82 6.08 9.1L6.53 8.32Q6.94 7.6 6.59 6.85L6.3 6.22Q5.78 5.09 6.86 4.47L8.05 3.78Q9.13 3.15 9.84 4.18L10.24 4.74Q10.72 5.42 11.55 5.42ZM8.9 12A3.1 3.1 0 0 1 15.1 12A3.1 3.1 0 0 1 8.9 12Z" }} />;
export const MoreIcon = (p: IconProps) => <Icon {...p} draw={{ dot: "M3.3 12a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM10.3 12a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM17.3 12a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0z" }} />;
export const GripIcon = (p: IconProps) => <Icon {...p} draw={{ dot: "M6.8 5a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM6.8 12a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM6.8 19a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM13.8 5a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM13.8 12a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0zM13.8 19a1.7 1.7 0 1 1 3.4 0a1.7 1.7 0 1 1 -3.4 0z" }} />;
export const EyeIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.13 11.08C5.47 7.31 8.48 5.5 12 5.5C15.52 5.5 18.53 7.31 20.87 11.08Q21.4 12 20.87 12.92C18.53 16.69 15.52 18.5 12 18.5C8.48 18.5 5.47 16.69 3.13 12.92Q2.6 12 3.13 11.08Z", dot: "M9.1 12a2.9 2.9 0 1 1 5.8 0a2.9 2.9 0 1 1 -5.8 0z" }} />;
export const EyeOffIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.13 11.08C5.47 7.31 8.48 5.5 12 5.5C15.52 5.5 18.53 7.31 20.87 11.08Q21.4 12 20.87 12.92C18.53 16.69 15.52 18.5 12 18.5C8.48 18.5 5.47 16.69 3.13 12.92Q2.6 12 3.13 11.08Z", gap: "M2 5.2 18.8 22M1 2 22 23", over: "M4 4 20 20" }} />;
export const LockIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 12.6Q4 11 5.6 11L18.4 11Q20 11 20 12.6L20 19.4Q20 21 18.4 21L5.6 21Q4 21 4 19.4ZM8 11L8 7A4 4 0 0 1 16 7L16 11M12 14.6L12 17.4" }} />;
export const UnlockIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 12.6Q4 11 5.6 11L18.4 11Q20 11 20 12.6L20 19.4Q20 21 18.4 21L5.6 21Q4 21 4 19.4ZM8 11L8 7A4 4 0 0 1 15.8 5.8M12 14.6L12 17.4" }} />;
export const StarIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M11.19 4.48Q12 2.8 12.81 4.48L14.59 8.17Q14.8 8.6 15.28 8.67L19.36 9.24Q21.2 9.5 19.86 10.78L16.95 13.57Q16.6 13.9 16.68 14.37L17.39 18.5Q17.7 20.3 16.08 19.45L12.42 17.52Q12 17.3 11.58 17.52L7.92 19.45Q6.3 20.3 6.61 18.5L7.32 14.37Q7.4 13.9 7.05 13.57L4.14 10.78Q2.8 9.5 4.64 9.24L8.72 8.67Q9.2 8.6 9.41 8.17Z" }} />;
export const PinIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8 3.2L16 3.2M9.2 3.2L9.2 9.97Q9.2 10.5 8.89 10.92L7.16 13.25Q5.5 15.5 8.3 15.5L15.7 15.5Q18.5 15.5 16.84 13.25L15.11 10.92Q14.8 10.5 14.8 9.97L14.8 3.2M12 15.5L12 21.5" }} />;

/* Objects: the things people make and keep. */
export const FileIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 4.1Q5 3 6.1 3L12.34 3Q12.8 3 13.12 3.32L18.68 8.88Q19 9.2 19 9.66L19 19.9Q19 21 17.9 21L6.1 21Q5 21 5 19.9ZM12.8 3.6L12.8 8.1Q12.8 9.2 13.9 9.2L18.4 9.2" }} />;
export const FolderIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4.6 20Q3 20 3 18.4L3 5.6Q3 4 4.6 4L9.2 4Q10 4 10.48 4.64L12.52 7.36Q13 8 13.8 8L19.4 8Q21 8 21 9.6L21 18.4Q21 20 19.4 20Z" }} />;
export const ImageIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 5.1Q3 3.5 4.6 3.5L19.4 3.5Q21 3.5 21 5.1L21 18.9Q21 20.5 19.4 20.5L4.6 20.5Q3 20.5 3 18.9ZM3 17L7.87 12.13Q9 11 10.13 12.13L18.5 20.5", dot: "M13.9 8.8a1.8 1.8 0 1 1 3.6 0a1.8 1.8 0 1 1 -3.6 0z" }} />;
export const PlayIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M6.5 5.4Q6.5 3.8 7.87 4.63L18.73 11.23Q20 12 18.73 12.77L7.87 19.37Q6.5 20.2 6.5 18.6Z" }} />;
export const PauseIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7.6 4.9L7.6 19.1M16.4 4.9L16.4 19.1", weight: 3.4 }} />;
export const StopIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 6.6Q5 5 6.6 5L17.4 5Q19 5 19 6.6L19 17.4Q19 19 17.4 19L6.6 19Q5 19 5 17.4Z" }} />;
export const CodeIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8.5 5.5L3.2 11.54Q2.8 12 3.2 12.46L8.5 18.5M15.5 5.5L20.8 11.54Q21.2 12 20.8 12.46L15.5 18.5" }} />;
export const TerminalIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 5.5L10.01 11.51Q10.5 12 10.01 12.49L4 18.5M12.5 18.5L20.5 18.5" }} />;
export const MonitorIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 5.6Q3 4 4.6 4L19.4 4Q21 4 21 5.6L21 14.4Q21 16 19.4 16L4.6 16Q3 16 3 14.4ZM12 16L12 20.5M7.5 20.5L16.5 20.5" }} />;
export const GlobeIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM3 12L21 12M12 3C6.8 8.2 6.8 15.8 12 21M12 3C17.2 8.2 17.2 15.8 12 21" }} />;
export const LayersIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M11.21 3.44Q12 3 12.79 3.44L18.03 6.41Q20.5 7.8 18.03 9.19L12.79 12.16Q12 12.6 11.21 12.16L5.97 9.19Q3.5 7.8 5.97 6.41ZM3.5 12.2L11.21 16.56Q12 17 12.79 16.56L20.5 12.2M3.5 16.6L11.21 20.96Q12 21.4 12.79 20.96L20.5 16.6" }} />;
export const FrameIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7 2.5L7 21.5M17 2.5L17 21.5M2.5 7L21.5 7M2.5 17L21.5 17" }} />;
export const CursorIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5.81 4.66Q4 4 4.66 5.81L9.15 18.17Q10 20.5 10.85 18.17L12.66 13.19Q12.8 12.8 13.19 12.66L18.17 10.85Q20.5 10 18.17 9.15Z" }} />;
export const GridIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 5.6Q4 4 5.6 4L7.9 4Q9.5 4 9.5 5.6L9.5 7.9Q9.5 9.5 7.9 9.5L5.6 9.5Q4 9.5 4 7.9ZM14.5 5.6Q14.5 4 16.1 4L18.4 4Q20 4 20 5.6L20 7.9Q20 9.5 18.4 9.5L16.1 9.5Q14.5 9.5 14.5 7.9ZM4 16.1Q4 14.5 5.6 14.5L7.9 14.5Q9.5 14.5 9.5 16.1L9.5 18.4Q9.5 20 7.9 20L5.6 20Q4 20 4 18.4ZM14.5 16.1Q14.5 14.5 16.1 14.5L18.4 14.5Q20 14.5 20 16.1L20 18.4Q20 20 18.4 20L16.1 20Q14.5 20 14.5 18.4Z" }} />;
export const ListIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 6L21 6M9 12L21 12M9 18L21 18", dot: "M2.7 6a1.5 1.5 0 1 1 3.0 0a1.5 1.5 0 1 1 -3.0 0zM2.7 12a1.5 1.5 0 1 1 3.0 0a1.5 1.5 0 1 1 -3.0 0zM2.7 18a1.5 1.5 0 1 1 3.0 0a1.5 1.5 0 1 1 -3.0 0z" }} />;
export const BoxIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M11.26 3.18Q12 2.8 12.74 3.18L19.64 6.75Q20.5 7.2 20.5 8.17L20.5 15.83Q20.5 16.8 19.64 17.25L12.74 20.82Q12 21.2 11.26 20.82L4.36 17.25Q3.5 16.8 3.5 15.83L3.5 8.17Q3.5 7.2 4.36 6.75ZM3.8 7.4L11.24 11.39Q12 11.8 12.76 11.39L20.2 7.4M12 11.8L12 21" }} />;
export const DatabaseIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 6A8 3 0 0 1 20 6A8 3 0 0 1 4 6ZM4 6L4 18A8 3 0 0 0 20 18L20 6M4 12A8 3 0 0 0 20 12" }} />;
export const GitBranchIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 5.5A2.5 2.5 0 0 1 9 5.5A2.5 2.5 0 0 1 4 5.5ZM4 18.5A2.5 2.5 0 0 1 9 18.5A2.5 2.5 0 0 1 4 18.5ZM15 5.5A2.5 2.5 0 0 1 20 5.5A2.5 2.5 0 0 1 15 5.5ZM6.5 8L6.5 16M17.5 8L17.5 8.5C17.5 11.5 16 12.8 13 12.8L11 12.8C8 12.8 6.5 14 6.5 16" }} />;
export const CalendarIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 6.8Q3 5.2 4.6 5.2L19.4 5.2Q21 5.2 21 6.8L21 19.2Q21 20.8 19.4 20.8L4.6 20.8Q3 20.8 3 19.2ZM3 11L21 11M8 2.4L8 7M16 2.4L16 7" }} />;

/* Status and system: always beside their words. A drawing that says a state carries data-status-mark, as StatusDot does:
   only a mark may take a world's state colour, and test:materials reads the attribute in Device. */
export const InfoIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM12 11.5L12 16.8", dot: "M10.6 7.8a1.4 1.4 0 1 1 2.8 0a1.4 1.4 0 1 1 -2.8 0z" }} />;
export const AlertIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM12 7.2L12 12.5", dot: "M10.6 16.2a1.4 1.4 0 1 1 2.8 0a1.4 1.4 0 1 1 -2.8 0z" }} />;
export const CheckCircleIcon = (p: IconProps) => <Icon data-status-mark="" {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM8 12.4L9.72 14.12Q11 15.4 12.11 13.97L16 9" }} />;
export const XCircleIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM8.8 8.8L15.2 15.2M15.2 8.8L8.8 15.2" }} />;
/* Where the triangle is the warning yellow, a world may give it a thin darker edge by day (--status-warning-edge, clear
   unless a world sets it), so the yellow shows on a light ground. The "!" is cut out and takes the same edge. Device's
   "!" is ink instead: cut out, it would be white on yellow there. */
const WARNING_EDGE = "stroke-none in-[.text-warning-mark]:stroke-(--status-warning-edge) forced-colors:in-[.text-warning-mark]:stroke-none";
const WARNING_SIGN =
  "in-[[data-material=device]]:in-[.text-warning-mark]:stroke-none in-[[data-material=device]]:in-[.text-warning-mark]:fill-[oklch(from_var(--status-warning-edge)_calc(l*0.4)_0_h)] forced-colors:in-[.text-warning-mark]:fill-none"; // matter-allow: the token's own light, dimmed to ink, and clear where the token is clear, which color-mix cannot do
const TRIANGLE = "M10.26 3.65Q12 0.57 13.74 3.65L22.2 18.62Q23.88 21.6 20.46 21.6L3.54 21.6Q0.12 21.6 1.8 18.62Z";
const SIGN = "M10.8 9L10.8 13.2A1.2 1.2 0 0 0 13.2 13.2L13.2 9A1.2 1.2 0 0 0 10.8 9ZM10.7 16.9a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0z";
export const WarningIcon = (p: IconProps) => (
  <Icon data-status-mark="" {...p}>
    <path fill="currentColor" stroke="none" d={TRIANGLE + SIGN} />
    <path className={WARNING_EDGE} strokeWidth={1.5} fill="none" d={TRIANGLE} />
    <path className={WARNING_EDGE + " " + WARNING_SIGN} strokeWidth={1.5} fill="none" d={SIGN} />
  </Icon>
);
export const HelpIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM9.2 9.4A2.8 2.8 0 1 1 13.4 11.8C12.5 12.4 12 12.9 12 14", dot: "M10.7 17a1.3 1.3 0 1 1 2.6 0a1.3 1.3 0 1 1 -2.6 0z" }} />;
export const BellIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M6 17L6 10A6 6 0 0 1 18 10L18 17M3 17L21 17M10 21L14 21" }} />;
export const ClockIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 12A9 9 0 0 1 21 12A9 9 0 0 1 3 12ZM12 6.8L12 11.1Q12 12 12.77 12.47L15.6 14.2" }} />;
export const HistoryIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 12A8 8 0 1 0 6.4 6.3L4 8.6M4 3L4 8.25Q4 8.6 4.35 8.6L9.6 8.6M12 8L12 12.2Q12 12.4 12.17 12.5L15 14.2" }} />;
export const ZapIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M13.13 5.43Q13.2 2.8 11.53 4.83L5.21 12.53Q4 14 5.9 14L9.99 14Q11 14 10.89 15L10.52 18.35Q10.2 21.2 12.09 19.04L18.69 11.49Q20 10 18.02 10L13.93 10Q13 10 13.03 9.08Z" }} />;
export const ActivityIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M2.5 12L5.52 12Q6.2 12 6.45 11.37L8.37 6.56Q9.4 4 10.25 6.63L13.75 17.37Q14.6 20 15.63 17.44L17.55 12.63Q17.8 12 18.48 12L21.5 12" }} />;
export const ShieldIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12.53 2.98L18.93 5.22Q20 5.6 20 6.74L20 11.5C20 15.74 17.33 18.65 12.83 20.98Q12 21.4 11.17 20.98C6.67 18.65 4 15.74 4 11.5L4 6.74Q4 5.6 5.07 5.22L11.47 2.98Q12 2.8 12.53 2.98Z" }} />;
export const KeyIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.4 16A4.6 4.6 0 0 1 12.6 16A4.6 4.6 0 0 1 3.4 16ZM11.3 12.7L20.5 3.5M16 8L19.4 11.4" }} />;
export const FlagIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 21.5L5 5.1Q5 3.5 6.6 3.5L17.09 3.5Q20 3.5 18.44 5.96L17.05 8.14Q16.5 9 17.05 9.86L18.44 12.04Q20 14.5 17.09 14.5L5 14.5" }} />;
export const CloudIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7 18.6A4.2 4.2 0 0 1 5.24 10.64Q6.2 10.3 6.51 9.33A6 6 0 0 1 17.34 8.78Q17.7 9.6 18.56 9.87A4.55 4.55 0 0 1 17 18.6L7 18.6Z" }} />;
export const SunIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8.3 12A3.7 3.7 0 0 1 15.7 12A3.7 3.7 0 0 1 8.3 12ZM12 2.1L12 4.6M12 19.4L12 21.9M2.1 12L4.6 12M19.4 12L21.9 12M4.9 4.9L6.75 6.75M17.25 17.25L19.1 19.1M4.9 19.1L6.75 17.25M17.25 6.75L19.1 4.9" }} />;
export const MoonIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M19.47 14.35A8.6 8.6 0 0 1 9.65 4.53Q9.8 3.8 9.09 4.01A8.6 8.6 0 1 0 19.99 14.91Q20.2 14.2 19.47 14.35Z" }} />;
export const SparkleIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M12.16 3.65C13.1 8.07 15.93 10.9 20.35 11.84Q21.2 12 20.35 12.16C15.93 13.1 13.1 15.93 12.16 20.35Q12 21.2 11.84 20.35C10.9 15.93 8.07 13.1 3.65 12.16Q2.8 12 3.65 11.84C8.07 10.9 10.9 8.07 11.84 3.65Q12 2.8 12.16 3.65Z" }} />;
export const LightbulbIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 16.55L9 16C9 14.4 8 13.6 7.1 12.6A6.2 6.2 0 1 1 16.9 12.6C16 13.6 15 14.4 15 16L15 16.55Q15 17 14.55 17L9.45 17Q9 17 9 16.55ZM9.8 21.2L14.2 21.2" }} />;

/* People and data. */
export const UserIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M7.8 7.5A4.2 4.2 0 0 1 16.2 7.5A4.2 4.2 0 0 1 7.8 7.5ZM4.59 18.78C6.03 16.19 8.75 15 12 15C15.25 15 17.97 16.19 19.41 18.78Q20.2 20.8 18.15 20.8L5.85 20.8Q3.8 20.8 4.59 18.78Z" }} />;
export const UsersIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5.1 7.5A3.9 3.9 0 0 1 12.9 7.5A3.9 3.9 0 0 1 5.1 7.5ZM3.13 18.4C4.22 16.02 6.29 15 9 15C11.71 15 13.78 16.02 14.87 18.4Q15.5 20.5 13.59 20.5L4.41 20.5Q2.5 20.5 3.13 18.4ZM15.8 3.8A3.9 3.9 0 0 1 15.8 11.2M18 15.1C20.2 15.9 21.2 17.8 21.6 20.5" }} />;
export const BuildingIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 4.6Q5 3 6.6 3L17.4 3Q19 3 19 4.6L19 19.4Q19 21 17.4 21L16.1 21Q14.5 21 14.5 19.4L14.5 18.1Q14.5 16.5 12.9 16.5L11.1 16.5Q9.5 16.5 9.5 18.1L9.5 19.4Q9.5 21 7.9 21L6.6 21Q5 21 5 19.4Z", dot: "M8.05 7.6a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 1 1 -2.5 0zM8.05 12.2a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 1 1 -2.5 0zM13.45 7.6a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 1 1 -2.5 0zM13.45 12.2a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 1 1 -2.5 0z" }} />;
export const MailIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 6.1Q3 4.5 4.6 4.5L19.4 4.5Q21 4.5 21 6.1L21 17.9Q21 19.5 19.4 19.5L4.6 19.5Q3 19.5 3 17.9ZM3.6 6L10.98 12.15Q12 13 13.02 12.15L20.4 6" }} />;
export const InboxIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5.64 5.09Q6 4 7.15 4L16.85 4Q18 4 18.36 5.09L20.92 12.75Q21 13 21 13.26L21 18.4Q21 20 19.4 20L4.6 20Q3 20 3 18.4L3 13.26Q3 13 3.08 12.75ZM3 13L7.24 13Q8.2 13 8.65 13.85L9.35 15.15Q9.8 16 10.76 16L13.24 16Q14.2 16 14.65 15.15L15.35 13.85Q15.8 13 16.76 13L21 13" }} />;
export const MessageIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 5.6Q3 4 4.6 4L19.4 4Q21 4 21 5.6L21 15.4Q21 17 19.4 17L14.08 17Q13.5 17 13.05 17.37L9.23 20.56Q7.5 22 7.5 19.75L7.5 18.6Q7.5 17 5.9 17L4.6 17Q3 17 3 15.4Z" }} />;
export const AtSignIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8.1 12A3.9 3.9 0 0 1 15.9 12A3.9 3.9 0 0 1 8.1 12ZM15.9 8L15.9 13.2A2.7 2.7 0 0 0 21.3 13.2L21.3 12A9.3 9.3 0 1 0 17.4 19.55" }} />;
export const HashIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M10 3.5L8 20.5M16 3.5L14 20.5M3.8 9L20.8 9M3.2 15L20.2 15" }} />;
export const CommandIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M9 9L15 9L15 15L9 15ZM9 9L6 9A3 3 0 1 1 9 6L9 9ZM15 9L15 6A3 3 0 1 1 18 9L15 9ZM15 15L18 15A3 3 0 1 1 15 18L15 15ZM9 15L9 18A3 3 0 1 1 6 15L9 15Z" }} />;
export const ChartBarIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M5 20.5L5 13.5M12 20.5L12 3.5M19 20.5L19 9", weight: 3.2 }} />;
export const ChartLineIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3.5 3L3.5 19.5Q3.5 20.5 4.5 20.5L21 20.5M7.8 15.2L11.14 11.19Q11.8 10.4 12.57 11.08L14.41 12.71Q15.2 13.4 15.86 12.58L20.5 6.8" }} />;
export const ChartPieIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M8.91 5.66A8 8 0 1 0 18.34 15.09Q18.5 13.5 16.9 13.5L12.1 13.5Q10.5 13.5 10.5 11.9L10.5 7.1Q10.5 5.5 8.91 5.66ZM16.42 3.05A6.6 6.6 0 0 1 20.95 7.58Q21.2 9.2 19.55 9.2L16.4 9.2Q14.8 9.2 14.8 7.6L14.8 4.45Q14.8 2.8 16.42 3.05Z" }} />;
export const TrendUpIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M2.8 17.5L8.95 11.25Q9.2 11 9.45 11.25L12.95 14.75Q13.2 15 13.45 14.75L21 7M15 6.5L20.85 6.5Q21.2 6.5 21.2 6.85L21.2 12.7" }} />;
export const TrendDownIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M2.8 6.5L8.95 12.75Q9.2 13 9.45 12.75L12.95 9.25Q13.2 9 13.45 9.25L21 17M15 17.5L20.85 17.5Q21.2 17.5 21.2 17.15L21.2 11.3" }} />;
export const CreditCardIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M3 6.1Q3 4.5 4.6 4.5L19.4 4.5Q21 4.5 21 6.1L21 17.9Q21 19.5 19.4 19.5L4.6 19.5Q3 19.5 3 17.9ZM3 9.5L21 9.5M7 15L10.5 15" }} />;
export const BagIcon = (p: IconProps) => <Icon {...p} draw={{ line: "M4 9.6Q4 8 5.6 8L18.4 8Q20 8 20 9.6L20 19.4Q20 21 18.4 21L5.6 21Q4 21 4 19.4ZM8.5 12L8.5 7A3.5 3.5 0 0 1 15.5 7L15.5 12" }} />;

/** Where a step, a tool call or a task stands. The Plan draws the same five marks. */
export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";

/**
 * The status mark for steps and tool calls: an empty ring (pending), a ring half filled (running, never spinning or
 * pulsing), a dashed ring (skipped), and a filled disc with the check (done) or the x (failed) cut out. It takes the
 * text color, so the caller sets the tone (text-now-mark for running, text-done-mark for done, text-danger-mark for failed, --fg-subtle
 * for pending and skipped; each world decides how loud now and done are). Decorative: say the status in words beside it.
 */
export function StatusIcon({ status, ...p }: IconProps & { status: StepStatus }) {
  const mask = useId().replace(/[^\w-]/g, "");
  if (status === "done" || status === "failed")
    return (
      <Icon data-status-mark="" {...p}>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" stroke="none" /* matter-allow: mask luminance, white keeps */ />
          <path d={status === "done" ? "M7.9 12.4 10.9 15.4 16.3 9" : "M9 9 15 15M15 9 9 15"} stroke="black" /* matter-allow: mask luminance, black cuts */ />
        </mask>
        <circle cx="12" cy="12" r="10.1" fill="currentColor" stroke="none" mask={`url(#${mask})`} />
      </Icon>
    );
  const skipped = status === "skipped";
  return (
    <Icon data-status-mark="" {...p}>
      <circle cx="12" cy="12" r="9" strokeDasharray={skipped ? "3.534" : undefined} strokeLinecap={skipped ? "butt" : undefined} />
      {status === "running" && <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />}
    </Icon>
  );
}

/** The tones a status mark can take. Colour sits in the mark and the words beside it stay in ink (SKILL.md, Status). */
export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

/** A mark's colour as a fill (a dot, a bar) and as text colour (an icon drawn in currentColor), by tone. */
export const MARK_BG: Record<StatusTone, string> = {
  success: "bg-success-mark",
  warning: "bg-warning-mark",
  danger: "bg-danger-mark",
  info: "bg-info-mark",
  neutral: "bg-fg-subtle",
};
export const MARK_TEXT: Record<StatusTone, string> = {
  success: "text-success-mark",
  warning: "text-warning-mark",
  danger: "text-danger-mark",
  info: "text-info-mark",
  neutral: "text-fg-subtle",
};

/* On Device's light body the yellow dot takes the triangle's darker edge. */
const DOT_EDGE = " in-[[data-material=device]]:shadow-[inset_0_0_0_1px_var(--status-warning-edge)]";

/** A status dot: 8px, round (square in Heat), in the tone's mark colour. Decorative, so the words beside it say the status. */
export function StatusDot({ tone, className = "" }: { tone: StatusTone; className?: string }) {
  return <span aria-hidden="true" data-status-mark="" className={`inline-block size-2 shrink-0 rounded-pill in-[[data-material=heat]]:rounded-none forced-colors:bg-[CanvasText] ${MARK_BG[tone]}${tone === "warning" ? DOT_EDGE : ""} ${className}`} />;
}

/** How close a quantity is to the most it may reach: "near" in the last 10%, "full" at it. */
export type Limit = "near" | "full" | null;

export function limitOf(value: number, max: number): Limit {
  if (!(max > 0) || value < max * 0.9) return null;
  return value >= max ? "full" : "near";
}

/** The limit in words, so the colour is never alone: "9% left", or "Full". */
export function limitWords(value: number, max: number): string | null {
  const limit = limitOf(value, max);
  if (limit === null) return null;
  return limit === "full" ? "Full" : `${Math.max(1, Math.round((1 - value / max) * 100))}% left`;
}

/** The mark's colour at a limit: yellow near it, red at it. */
export const LIMIT_FILL: Record<NonNullable<Limit>, string> = { near: "bg-warning-mark", full: "bg-danger-mark" };
