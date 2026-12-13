import { useEffect, useState } from "react";
import { CodeBlock } from "../docs/code-block";
import { basePrefix } from "../route";

type Item = { meta: { component: string }; files: { content: string }[] };

export function Inspect({ id, command }: { id: string; command: string }) {
  const [item, setItem] = useState<Item>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [tab, select] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${basePrefix()}/r/depth/${id}.json`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (data.name !== "depth-" + id || !data.meta?.component || !data.files?.[0]?.content || !data.files?.[1]?.content) throw Error();
        if (!controller.signal.aborted) setItem(data);
      })
      .catch(() => { if (!controller.signal.aborted) fail(true); });
    return () => controller.abort();
  }, [id, attempt]);

  const name = item?.meta.component;
  const example = `import { ${name} } from "@/components/matter/depth-${id}";

export default function Example() {
  return <${name} />;
}`;
  const tabs = ["Usage", "TSX", "CSS"];
  return (
    <section className="depth-source" aria-label="Code and installation">
      <h3>Install</h3>
      <CodeBlock code={command} lang="shell" label="Install command" />
      {error ? (
        <p role="alert">Couldn’t load the files. <button className="underline" onClick={() => { fail(false); retry(n => n + 1); }}>Try again</button></p>
      ) : !item ? <p role="status">Loading code…</p> : (
        <>
          <div className="depth-options" role="group" aria-label="Source files">
            {tabs.map((label, index) => <button key={label} aria-pressed={tab === index} onClick={() => select(index)}>{label}</button>)}
          </div>
          <CodeBlock key={tab} code={tab ? item.files[tab - 1].content : example} lang={tab === 2 ? "shell" : "tsx"} label={tabs[tab] + " code"} />
          <p>React example with local state and scoped CSS. Uses Geist when available.</p>
        </>
      )}
    </section>
  );
}
