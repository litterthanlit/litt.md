/**
 * Projects, the Matte body: every project on one white screen, which the app sets as a window in its grey frame.
 *
 * - The loud thing is the count of projects in words, which follows what is shown, with how many are live under it.
 *   New project is the one accent button.
 * - Search is an icon until it is pressed. Then the field opens, on a line under the count where the page is narrow and
 *   under the whole heading where it is wide, so typing never moves it. Escape closes it and focus goes back. A new
 *   search clears what was ticked, so nothing out of sight is archived.
 * - No box round the list: a row a project, parted by thin lines, its words on the title's left edge: its picture,
 *   name, client and status. Live is in ink and the rest is grey.
 * - New project opens a field as the last row. Select, under the list, puts a box on each row and brings up the
 *   action bar; Archive is undone from the toast.
 *
 * Nothing animates on opening. The data, the search and what adding and archiving do are the block's (blocks/projects.tsx).
 */
import { count, NoMatch, useProjects, type ProjectsProps } from "@/blocks/projects";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";
import { Heading } from "@/components/framed";
import { ArchiveIcon, SearchIcon, StatusDot, type StatusTone } from "@/components/icons";
import { Input, TextField } from "@/components/input";
import type { Project, ProjectStatus } from "@/components/list";
import { ProjectCover } from "@/components/list-cover";
import { toast } from "@/components/toast";
import { inWords, sentence } from "@/motion/words";
import { StateArt } from "./states";

const STATUS: Record<ProjectStatus, string> = { live: "Live", review: "In review", draft: "Draft", idea: "Idea" };
const DOT: Record<ProjectStatus, StatusTone> = { live: "success", review: "info", draft: "neutral", idea: "neutral" };

const focusInset = "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus";
const pressable =
  "matter-press min-w-0 cursor-pointer text-start [-webkit-tap-highlight-color:transparent] hover:bg-[color-mix(in_oklab,var(--fg)_3%,transparent)] " + focusInset;
const inset = "px-2 @min-[36rem]:px-8";
const row = "flex w-full flex-wrap items-center gap-x-4 gap-y-2 py-3.5 " + inset;

const liveLine = (n: number) => (n === 0 ? "None are live." : `${sentence(inWords(n))} ${n === 1 ? "is" : "are"} live.`);

/** The row's picture: the one given, else the project's drawn cover. */
function Thumb({ project, image }: { project: Project; image: Project["image"] }) {
  return (
    <span className="relative block h-[2.625rem] w-14 shrink-0 overflow-hidden rounded-control bg-surface-2 @min-[36rem]:h-12 @min-[36rem]:w-18">
      {image ? (
        <img src={image.src} srcSet={image.srcSet} sizes="4.5rem" alt={image.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      ) : (
        project.cover && <ProjectCover name={project.cover} />
      )}
    </span>
  );
}

export function ProjectsMatteBody({ pictures }: ProjectsProps) {
  const { projects, setProjects, found, query, setQuery, selected, setSelected, archive, add } = useProjects();
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  /* Said to a screen reader until the next search says something else. */
  const [said, setSaid] = useState("");
  const [selecting, setSelecting] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const searchKey = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const newKey = useRef<HTMLButtonElement>(null);
  const selectKey = useRef<HTMLButtonElement>(null);
  /* Where focus goes once the next render has drawn it. */
  const next = useRef<(() => HTMLElement | null) | null>(null);

  const searched = query.trim();
  /* With no match the empty state speaks, and the heading keeps the whole count. */
  const shown = found.length ? found : projects;
  const live = shown.filter((p) => p.status === "live").length;

  useEffect(() => {
    if (searching) search.current?.focus();
  }, [searching]);
  useEffect(() => {
    if (adding) field.current?.querySelector("input")?.focus();
  }, [adding]);
  useEffect(() => {
    next.current?.()?.focus();
    next.current = null;
  });

  const look = (typed: string) => {
    setQuery(typed);
    setSelected([]);
    setSaid("");
  };
  const closeSearch = () => {
    setSearching(false);
    look("");
    searchKey.current?.focus();
  };
  const closeAdd = () => {
    setAdding(false);
    setName("");
    setWhy("");
    next.current = () => newKey.current;
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const typed = name.trim();
    if (!typed) return;
    const refused = add(typed) ?? "";
    setWhy(refused);
    setSaid(refused ? "" : `${typed} added.`);
    if (!refused) setName("");
    field.current?.querySelector("input")?.focus();
  };
  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
    next.current = () => selectKey.current;
  };
  const archiveSelected = () => {
    const before = projects;
    const gone = before.filter((p) => selected.includes(p.id));
    archive();
    stopSelecting();
    /* Select goes with the last row shown, so focus needs another place. */
    if (searched && gone.length === found.length) next.current = () => search.current;
    else if (gone.length === before.length) next.current = () => newKey.current;
    toast({
      message: gone.length === 1 ? `${gone[0]!.name} archived` : `${count(gone.length, "project")} archived`,
      /* Back in their old places, with anything made since at the foot. */
      action: {
        label: "Undo",
        keys: "⌘Z",
        onClick: () => {
          setProjects((all) => [...before.filter((p) => gone.includes(p) || all.some((a) => a.id === p.id)), ...all.filter((a) => !before.some((p) => p.id === a.id))]);
          setSaid(gone.length === 1 ? `${gone[0]!.name} restored.` : `${count(gone.length, "project")} restored.`);
          /* The toast and its button leave, so focus comes back to the page. */
          next.current = () => selectKey.current ?? newKey.current;
        },
      },
    });
  };

  /* Escape leaves selecting. With cards ticked it is the action bar's, which clears them first. */
  const escape = (e: KeyboardEvent) => {
    if (e.key === "Escape" && selecting && !selected.length && !e.defaultPrevented) stopSelecting();
  };

  return (
    /* The screen's own white, as the agent's: on a grey page it is a window inset in the grey. */
    <div data-body="matte" className="@container min-h-full w-full min-w-0 rounded-surface bg-surface-1">
    <div className="p-4 @min-[40rem]:p-8">
    <div onKeyDown={escape} className="@container mx-auto grid w-full max-w-[48rem] min-w-0 grid-cols-1 content-start gap-4 sm:gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-2 gap-y-4 px-2 pt-2 pb-4 @min-[36rem]:px-8 @min-[36rem]:pt-6 @min-[36rem]:pb-6">
        <div className={"grid min-w-0 gap-2 " + (searching ? "w-full @min-[44rem]:w-auto" : "")}>
          <Heading level={1} className="text-figure-lg text-[length:min(2.5rem,15cqi)]! leading-[1.05]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]!">
            {shown.length ? count(shown.length, "project") : "No projects"}
          </Heading>
          <p className="text-body text-fg-muted">{shown.length ? liveLine(live) : "A new project starts as a draft."}</p>
        </div>
        {/* Closed, the two buttons are one group. Open, they and the field are the header's own children: the icon keeps the start, the field fills up to New. */}
        <div className={searching ? "contents" : "ms-auto flex max-w-full items-center justify-end gap-2 @max-[22rem]:w-full @max-[22rem]:justify-between"}>
          <Button
            ref={searchKey}
            variant="ghost"
            size="lg"
            className={"w-11! " + (searching ? "-ms-3.5 @min-[44rem]:ms-auto" : "@max-[22rem]:-ms-3.5")}
            icon={<SearchIcon />}
            aria-label="Search projects"
            aria-expanded={searching}
            onClick={() => (searching ? closeSearch() : (setSaid(""), setSearching(true)))}
          />
          {searching && (
            <Input
              ref={search}
              type="search"
              aria-label="Search projects"
              placeholder="Search projects"
              value={query}
              onValueChange={look}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                closeSearch();
              }}
              className="me-2 min-w-0 flex-[1_1_8rem] self-center @min-[44rem]:me-0 @min-[44rem]:order-last @min-[44rem]:basis-full"
            />
          )}
          <Button ref={newKey} variant="primary" size="lg" aria-label="New project" aria-expanded={adding} onClick={() => (adding ? field.current?.querySelector("input")?.focus() : setAdding(true))}>
            <span className="@min-[36rem]:hidden">New</span>
            <span className="@max-[36rem]:hidden">New project</span>
          </Button>
        </div>
      </header>
      <p role="status" className="sr-only">
        {said || (searched ? (found.length ? `${count(found.length, "project")} found.` : "No projects found.") : "")}
      </p>

      {searched && !found.length && projects.length > 0 && (
        <div className={"grid justify-items-start gap-6 " + inset}>
          <StateArt kind="search" />
          <NoMatch bare query={query} onClear={() => (look(""), search.current?.focus())} />
        </div>
      )}

      {!projects.length && !adding && (
        <div className="px-2 @min-[36rem]:px-8">
          <StateArt kind="new" />
        </div>
      )}

      {(found.length > 0 || adding) && (
        <div className="min-w-0 divide-y divide-line">
          {found.length > 0 && (
            <ul aria-label="Projects" className="divide-y divide-line">
              {found.map((p) => {
                const body = (
                  <>
                    <Thumb project={p} image={p.image ?? pictures?.[p.id]} />
                    <span className="grid min-w-0 flex-[1_1_6rem] gap-0.5 [overflow-wrap:anywhere]">
                      <span className="text-body font-title text-fg">{p.name}</span>
                      <span className="text-small text-fg-muted">{p.client}</span>
                    </span>
                    <span className={"ms-auto flex items-center gap-2 text-body " + (p.status === "live" ? "text-fg" : "text-fg-muted")}>
                      <StatusDot tone={DOT[p.status]} />
                      {STATUS[p.status]}
                    </span>
                  </>
                );
                const shape = pressable + " rounded-none " + row;
                return (
                  <li key={p.id}>
                    {selecting ? (
                      <label className={"flex w-full cursor-pointer items-center gap-4 has-checked:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] " + inset}>
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={(e) => setSelected((s) => (e.target.checked ? [...s, p.id] : s.filter((x) => x !== p.id)))}
                          aria-label={`Select ${p.name}`}
                          className="size-4 shrink-0 cursor-pointer accent-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
                        />
                        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 py-3.5">{body}</span>
                      </label>
                    ) : p.href ? (
                      <a href={p.href} className={shape}>
                        {body}
                      </a>
                    ) : (
                      /* Nowhere to open, so it is a row and not a button. */
                      <div className={row}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {adding && (
            <div ref={field} className={"py-4 " + inset}>
              <form
                noValidate
                aria-label="New project"
                onSubmit={submit}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  e.preventDefault();
                  e.stopPropagation();
                  closeAdd();
                }}
                className="flex flex-wrap items-start gap-3"
              >
                <div className="min-w-0 flex-[1_1_12rem]">
                  <TextField
                    label="Project name"
                    hint="Enter adds it. Escape closes."
                    error={why || undefined}
                    autoComplete="off"
                    enterKeyHint="done"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setWhy("");
                    }}
                  />
                </div>
                <div className="ms-auto flex max-w-full flex-wrap justify-end gap-2 self-center">
                  <Button variant="ghost" onClick={closeAdd}>
                    Cancel
                  </Button>
                  <Button type="submit">Add</Button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {found.length > 0 && (
        <div className="flex justify-end px-2 @min-[36rem]:px-8">
          <button
            ref={selectKey}
            type="button"
            onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
            className="matter-press matter-target relative min-h-11 cursor-pointer rounded-control text-body text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            {selecting ? "Done" : "Select"}
          </button>
        </div>
      )}

      <ActionBar count={selected.length} noun="projects" onClear={() => setSelected([])}>
        <Button variant="ghost" icon={<ArchiveIcon />} onClick={archiveSelected}>
          Archive
        </Button>
      </ActionBar>
    </div>
    </div>
    </div>
  );
}
