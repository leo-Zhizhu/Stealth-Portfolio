import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronUp, Expand, X } from 'lucide-react';
import { ProjectHero, SectionNav } from '../CaseStudy';
import homepage from '../../../assets/projects/langalpha-home.webp';
import { study } from './study';
import { DataFlow, Sandbox, SystemMap } from './Research';
import { Interface, Memory, Monitoring } from './Continuity';
import { SessionTiming } from './SessionTiming';
import './LangAlpha.css';

const repository = 'https://github.com/ginlix-ai/LangAlpha';
const revision = '9bb6734b659f358c98d8f384d0e8726fa1a2a0ff';
const sections = [
  { id: 'intro', label: 'Intro' },
  { id: 'agents', label: 'Sandbox' },
  { id: 'data', label: 'Data & tools' },
  { id: 'memory', label: 'Memory' },
  { id: 'interface', label: 'Interface' },
  { id: 'monitoring', label: 'Monitoring' },
];

function Evidence({ links }: { links: Record<string, string> }) {
  return (
    <div className="la-evidence">
      {Object.entries(links).map(([name, path]) => (
        <a key={path} href={`${repository}/blob/${revision}/${path}`} target="_blank" rel="noreferrer">
          {name}<ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

// langalpha.ai restricts frame ancestors to its own sites. Keep the capture
// local so the preview works on a static host and never loads a blocked frame.
function Homepage() {
  const panel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = (direction: number) => {
    const target = panel.current!;
    target.scrollBy({ top: target.clientHeight * direction, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const site = (
    <a href="https://langalpha.ai/" target="_blank" rel="noreferrer" aria-label="Open the live LangAlpha website">
      langalpha.ai <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
  const image = <img src={homepage} alt="LangAlpha homepage showing a market globe and an AMD research example" width={1664} height={2810} />;
  return (
    <div className="la-window">
      <div className="la-window-bar">
        <button type="button" title="Scroll preview up" onClick={() => scroll(-1)}><ChevronUp size={17} /></button>
        <button type="button" title="Scroll preview down" onClick={() => scroll(1)}><ChevronDown size={17} /></button>
        {site}
        <button type="button" title="Expand website preview" onClick={() => dialog.current?.showModal()}><Expand size={15} /></button>
      </div>
      <div className="la-home" ref={panel} tabIndex={0} role="region" aria-label="Scrollable LangAlpha homepage preview">
        {image}
      </div>
      <dialog ref={dialog} aria-label="LangAlpha website preview" onClick={event => {
        if (event.target === dialog.current) dialog.current?.close();
      }}>
        <div className="la-window-bar">
          {site}
          <button type="button" title="Close website preview" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </div>
        {image}
      </dialog>
    </div>
  );
}

export default function LangAlpha() {
  const [threshold, setThreshold] = useState(3);
  const sample = study(threshold);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="project-detail-page case-study langalpha">
      <ProjectHero title="LangAlpha" role="Full Stack Software Engineer" company="Ginlix AI"
        timeline="Dec 2025 – May 2026" stack="Python, FastAPI, Daytona, PostgreSQL, Redis, React, TypeScript"
        repository={repository} preview={<Homepage />}>
        LangAlpha is an open-source workspace for financial research and trading.
        I rebuilt the chat so agents could <strong>run code, keep their work and resume a study</strong> across sessions.
      </ProjectHero>

      <div className="project-body">
        <SectionNav title="LangAlpha" sections={sections} />
        <section id="intro" className="section-box">
          <h2>1. What happens after you ask?</h2>
          <p>
            Suppose AMD closed at 100 on Friday and opened at {100 - threshold} on Monday.
            Traders call that {threshold}% drop a <strong>gap down</strong>. If the price touches
            100 again before Monday’s close, the gap has <strong>filled</strong>, even if the stock
            finishes the day lower. How often does that happen after a drop of at least {threshold}%?
          </p>
          <p>
            In LangAlpha, a research agent chooses a tool, inspects what comes back and decides
            what to do next. It might fetch the prices, spot a missing date and check the
            trading calendar before it runs the calculation. A week later, you might ask,
            “Which days did you count? Run it again with a different cutoff.” Now the agent
            needs the original data, the rule it applied and a place to run that code again.
          </p>
          <p>
            Press <strong>Play</strong> or select a component to follow one study. The diagrams use
            eight synthetic trading days and simulated timings. Change the cutoff in <a href="#data">Data &amp; tools</a> to
            update the example throughout the page.
          </p>
          <SystemMap sample={sample} />
          <p>
            Only {sample.matches} of the eight days meet the opening rule. That’s why the
            answer in chat reads <strong>“{sample.result}.”</strong> The workspace keeps the
            rows behind that answer. If the reply never appears, a separate record of the run
            helps an engineer find out where it stopped.
          </p>
        </section>

        <section id="agents" className="section-box">
          <h2>2. When should a sandbox wait?</h2>
          <p>
            The model can write Python, but something has to run it. LangAlpha gives the agent
            a <strong>sandbox</strong>, a computer environment with a shell, installed tools and
            files. Each workspace gets a folder there. Opening another study on the same computer
            saves the time it would take to start a new machine.
          </p>
          <p>
            For the AMD study, the lead agent can give two other agents separate assignments.
            Think of them as analysts working in parallel. One requests
            prices. The other checks which trading days belong together. For example, Monday’s
            opening price usually pairs with Friday’s close. Each analyst can work through its
            own questions without filling the lead’s conversation with intermediate results.
          </p>
          <p>
            Now suppose a tool is being updated. The lead can still plan, but a command that
            imports the tool could catch it halfway through a write. Switch the update from
            <strong> One folder</strong> to <strong>Whole computer</strong> and watch what happens
            to Macro, an unrelated study on the same machine.
          </p>
          <Sandbox />
          <h3>Which commands have to wait?</h3>
          <p>
            The server tracks updates to each folder and to the computer as a whole. Each update
            places a <strong>hold</strong> on a folder or the entire computer. Before a command
            runs, the sync gate checks both lists. A command in AMD might have to wait for a
            folder update and a shared package update, while Macro only needs the shared package.
          </p>
          <p>
            This is where the order of events matters. If the folder update finishes first
            and reports completion twice, AMD must still wait for the package. The concurrency
            tests cover that case and a new hold arriving while a command waits. By default
            the gate stops waiting after four minutes. A stalled update can then leave a command
            using an older tool version.
          </p>
          <p>
            The gate coordinates updates. It doesn’t restrict who can read a file.
            Workspaces on one computer share an operating-system user, so studies that need
            isolation belong on separate computers.
          </p>
          <Evidence links={{
            'Agent dispatch': 'src/harness/agent/middleware/background_subagent/dispatch.py',
            'Sync gate': 'src/harness/core/sandbox/asset_gate.py',
            'Concurrency tests': 'tests/unit/core/sandbox/test_asset_gate.py',
          }} />
        </section>

        <section id="data" className="section-box">
          <h2>3. Where should the arithmetic run?</h2>
          <p>
            “What’s AMD trading at?” takes one lookup. The agent can call a quote tool directly
            and show the answer in chat. Our gap study asks a different question. It needs
            the previous close, the opening price and the high for every trading day in the sample.
            Sending every row to the model would use up space it needs to reason about the study.
          </p>
          <p>
            LangAlpha makes the same data available to code. A tool server describes what it
            can do and which inputs it accepts using the Model Context Protocol (MCP).
            LangAlpha turns those descriptions into Python functions. The agent writes a short
            script that calls the functions and counts the matches inside the sandbox.
          </p>
          <p>
            <strong>Read each bar from bottom to top.</strong> The bottom marks the open
            and the top marks the day’s high. We’ve set each previous close to 100 so the
            days are easy to compare. Orange bars opened at {100 - threshold} or lower.
            Only an orange bar that reaches the dashed line counts as a fill.
          </p>
          <DataFlow sample={sample} change={setThreshold} />
          <h3>How a small difference changes the count</h3>
          <p>
            Try day 03. It opens at 97 and reaches exactly 100. At a 3% cutoff it counts
            toward both totals. At 4% it drops out of the study entirely. Day 05 reaches
            102, but its opening drop was only 1%. Counting every recovery would answer
            the wrong question.
          </p>
          <p>
            Data providers can also disagree about how to write a percentage. One might send
            3 for 3%, another 0.03. LangAlpha converts rates to fractions and returns the units,
            source and row count with the data. Tests compare the direct and Python tool paths
            so the same calculation gets the same inputs either way.
          </p>
          <p>
            I found that every model request included instructions for tools the agent
            might never use. Even a simple price lookup carried the documentation for
            unrelated tools. I replaced those instructions with a short directory.
            The agent has to read the documentation the first time it uses a tool.
            In the setup I measured, this shortened each model request by
            <strong> about 10,000 tokens</strong>.
          </p>
          <Evidence links={{
            'Tool calling': 'README.md#programmatic-tool-calling',
            'Data contract': 'mcp_servers/AGENT_CONTRACT.md',
            'Unit conversion tests': 'tests/unit/mcp_servers/test_market_units.py',
          }} />
        </section>

        <section id="memory" className="section-box">
          <h2>4. What survives the next turn?</h2>
          <p>
            You come back a week later and ask, “Use the same rule, but give me a percentage
            too.” Three pieces of information have to survive. The price file holds the
            evidence. A workspace note records what counted as a fill. Your reporting preference
            can follow you to other studies through user memory.
          </p>
          <p>
            A <strong>context window</strong> is the amount of text the model can read at
            once. LangAlpha has to decide what to put in that space each time it calls
            the model. It starts with a snapshot of the workspace and preferences, called the
            baseline, then adds recent conversation and tool results.
          </p>
          <p>
            Start with <strong>Freeze</strong> and follow the stack up. Watch where the request
            for percentages goes, then switch the transcript to <strong>Unavailable</strong> to
            see what the agent can safely leave out.
          </p>
          <Memory sample={sample} />
          <h3>Why keep the old instruction around?</h3>
          <p>
            A model provider can reuse work from an earlier request when the next one begins
            with exactly the same text. Editing a preference near the top can force it to
            process everything after that edit again. Appending “show percentages too” lets
            the agent follow the new instruction while the beginning stays unchanged.
          </p>
          <p>
            Eventually the history gets too long. LangAlpha summarizes older exchanges and
            can fold the change into a fresh baseline. But what if it couldn’t read the user’s
            preferences during that rebuild? Deleting the update would silently lose the
            request. A regression test checks that the update stays active until the new
            baseline actually includes it.
          </p>
          <Evidence links={{
            'Context assembly': 'src/harness/agent/middleware/runtime_context/baseline.py',
            'Baseline tests': 'tests/unit/middleware/test_baseline_context.py',
            'Transcript tests': 'tests/unit/middleware/compaction/test_offload_view.py',
          }} />
        </section>

        <section id="interface" className="section-box">
          <h2>5. Can a refresh lose the answer?</h2>
          <p>
            Imagine refreshing the page just as the agent finishes counting. Your earlier
            messages reappear, but the new answer stays blank. The calculation may have
            finished perfectly. The browser still has to work out <strong>where to resume
            reading</strong>.
          </p>
          <p>
            The server streams the reply in small, numbered updates called server-sent
            events. The browser remembers the last number it received, called a
            <strong> cursor</strong>, so it can ask for the events that
            came after it. Saved history counts across the entire conversation. The live
            answer starts counting from one for each new run.
          </p>
          <p>
            Try <strong>Reuse history ID</strong>. History ended at 901, so the browser waits
            for 902. Our entire answer fits in events 1 through 5. Switch back to
            <strong> Separate cursors</strong>, pick a word and select <strong>Paint</strong> to
            see what reaches the screen in one frame.
          </p>
          <Interface result={sample.result} />
          <h3>How much of the page should a word redraw?</h3>
          <p>
            Several words can arrive before the screen draws its next frame. Rendering each one
            separately makes the browser build intermediate versions the reader never sees.
            A queue collects the changes in order and applies them together for the next frame.
            When the tab is hidden, a timer keeps the queue moving until the reader returns.
          </p>
          <p>
            I also kept the same JavaScript objects for messages that hadn’t changed.
            React could then skip those rows and update just the growing answer. That mattered
            for long conversations where code and tables kept changing the height of a message.
            In my measurements, <strong>Interaction to Next Paint fell from 140 ms to 40 ms</strong>.
            That measures how quickly the screen responds to input such as a click or keystroke.
          </p>
          <Evidence links={{
            'Cursor regression': 'web/src/pages/ChatAgent/hooks/__tests__/useChatMessages.reconnectCursor.test.ts',
            'Frame queue': 'web/src/pages/ChatAgent/session/stream/frameQueue.ts',
            'Batching tests': 'web/src/pages/ChatAgent/session/stream/__tests__/frameQueue.test.ts',
          }} />
        </section>

        <section id="monitoring" className="section-box">
          <h2>6. How do we catch a regression?</h2>
          <p>
            A frozen answer can be hard to reproduce. It might happen only when you refresh
            between two events or bring a background tab back into view. I organized the
            streaming tests around those failures. A mock server sends a known sequence of
            events so a test can repeat the same interruption and check the result.
          </p>
          <p>
            For the bug above, the test replays a long history and inspects the browser’s
            next request. The live cursor must be empty. A separate browser benchmark slows
            down the CPU and streams a long reply to find pauses between frames, even when
            every word arrives correctly.
          </p>
          <p>
            We also need to trust the measurements we use once the system is running.
            In the next test, a <strong>turn</strong> is one request from the reader and the
            work the agent does in response. Select <strong>Raise error</strong>. What should
            happen to the timer and the count of turns still in progress?
          </p>
          <Monitoring />
          <p>
            In this example the successful turn takes 320 ms and the failed one takes 840 ms.
            If we timed only successful turns, the slower request would disappear from the
            measurements. If we forgot to lower the active count, the system would look busy
            long after the work had stopped. The test checks both outcomes.
          </p>
          <h3>Two slow sessions, two different fixes</h3>
          <p>
            Now suppose readers are waiting longer for the first sign of progress. Timings for
            each stage point to the work of getting the sandbox ready. The two requests below
            each spend 840 ms there. One resumes a stopped computer and the other reuses a
            running one. Select a row to find the longest part of each wait.
          </p>
          <SessionTiming />
          <p>
            The first request spends 620 ms restoring files. I’d check how much data it
            recovered and how quickly storage delivered it. The second waits 640 ms for
            another operation to release the computer. Faster storage might help the first
            reader. To help the second, I’d look for work we can move outside the lock.
          </p>
          <Evidence links={{
            'Browser benchmarks': 'web/e2e/perf/README.md',
            'Turn tracing': 'src/observability/tracing.py',
            'Metric definitions': 'src/observability/metrics.py',
            'Failure tests': 'tests/unit/observability/test_chat_turn_observed.py',
          }} />
        </section>
      </div>
    </motion.div>
  );
}
