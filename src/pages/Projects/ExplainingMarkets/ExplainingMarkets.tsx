import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ProjectHero, SectionNav } from '../CaseStudy';
import { LiveStack, Placement } from './Deployment';
import { AlphaGraph, Evolution } from './Evolution';
import { Effects, ReplayScores } from './Experiments';
import { Capacity, Rehearsal, SenderTiming } from './Operations';
import { Prediction } from './Prediction';
import { Standings } from './Standings';
import { leaderboard } from './results';
import '../LangAlpha/LangAlpha.css';
import './ExplainingMarkets.css';

const sections = [
  { id: 'intro', label: 'Intro' },
  { id: 'stack', label: 'Stack' },
  { id: 'alpha', label: 'Alpha' },
  { id: 'gepa', label: 'GEPA' },
  { id: 'results', label: 'Results' },
  { id: 'rehearsal', label: 'Testing' },
  { id: 'incidents', label: 'Failures' },
];

export default function ExplainingMarkets() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="project-detail-page case-study langalpha markets">
      <ProjectHero title="Explaining Markets" role="Quantitative Research & Engineering"
        company="University of Chicago × Optiver competition" timeline="Oct – Dec 2026"
        stack="Python, Modal, FastAPI, PostgreSQL, Redis, React"
        repository={leaderboard} linkLabel="View the Q4 leaderboard" preview={<Standings />}>
        I built two agents to predict how stocks would move after earnings reports.
        Both finished in the <strong>top 125 of 373 entries</strong> across 2,804 scored announcements.
      </ProjectHero>

      <div className="project-body">
        <SectionNav title="Explaining Markets" sections={sections} />
        <section id="intro" className="section-box">
          <h2>1. How can good news make a stock fall?</h2>
          <p>
            A company once told investors to expect $100 million in sales this year.
            Today it raises that estimate to $104 million. Good news, until you learn
            that investors were counting on $110 million. The stock could fall even as
            the business improves.
          </p>
          <p>
            Try changing expected sales to <strong>$102m</strong>. The announcement stays
            the same. The orange bar shows one possible reaction among eleven stocks in
            a fictional quarter. Press Play to follow the forecast through to the result.
          </p>
          <Prediction />
          <h3>One number for each announcement</h3>
          <p>
            In the University of Chicago and Optiver competition, I had to predict where
            a stock’s one-day move, adjusted for the market, would rank among all the
            announcements. A forecast of <strong>0.80</strong> means I expect a stronger
            reaction than about 80% of the others. It says nothing about the odds of
            making money.
          </p>
          <p>
            In quant terms this is <strong>systematic, event-driven equity research</strong>.
            The same rules run for every company. The frequency is low for each stock,
            typically one forecast per quarter, even when hundreds of companies report in
            one day. My agents read business fundamentals and text from company reports,
            earnings calls and previews. High-frequency trading (HFT) works on much
            shorter timescales with quotes and orders. My agents placed no trades.
          </p>
          <h3>What earns a higher score?</h3>
          <p>
            The organizers first measure how much of the variation in reaction ranks they
            can explain with the <strong>earnings surprise</strong>, the gap between reported
            earnings and estimates. Then they add the agent’s forecasts and measure again.
            The increase is <strong>ΔR²</strong>. Tower’s score of 0.083 means its forecasts
            explained an extra 8.3 percentage points of that variation.
          </p>
          <p>
            The chart above uses the final contest scores for October 12 through
            December 15. Select <strong>Renaissance</strong> or drag across the chart to
            compare its score with the rest of the field. The organizers rounded the
            displayed scores to three decimal places, so neighboring ranks can look tied.
          </p>
          <p>
            Each event has an information cutoff. After it, I can use the organizer’s
            release materials, but I can’t peek at the price move or look up fresh news.
            The first valid answer before the deadline counts. For a miss, the scorer
            substitutes that agent’s average prediction. An outage can erase the very
            distinctions the model was built to find.
          </p>
          <div className="la-evidence">
            <a href="https://explainingmarkets.ai/faq" target="_blank" rel="noreferrer">Competition FAQ <ArrowUpRight size={14} /></a>
            <a href="https://github.com/explaining-markets/examples/blob/501bd31/src/examples/scoring.py" target="_blank" rel="noreferrer">Official scorer <ArrowUpRight size={14} /></a>
          </div>
        </section>

        <section id="stack" className="section-box">
          <h2>2. How do you get a forecast there on time?</h2>
          <p>
            On October 29, the notification for Twilio arrived at 7:02:54 p.m. in New York.
            The deadline was 7:07:49. Tower submitted at 7:03:16. Renaissance had its inputs
            ready by then, but it was still waiting for other companies’ forecasts to finish.
            It missed the event without making a single model call.
          </p>
          <p>
            I ran <strong>Tower</strong> and <strong>Renaissance</strong> as separate applications
            on Modal, each with its own database and workers. They shared the same design.
            The diagram follows one event through either application. Compare a failed
            download with a lost reply to see why only one is safe to retry automatically.
          </p>
          <LiveStack />
          <h3>Save progress and use the time that’s left</h3>
          <p>
            PostgreSQL records each job, its inputs and its result. Redis speeds up reads.
            A worker normally wakes as soon as work arrives. Every minute, a recovery job
            checks for unfinished work in case that notification went missing.
          </p>
          <p>
            Twilio exposed a different delay. Workers took a fixed batch and waited for the
            slowest member before taking more work. At the point of refusal, about 216 seconds
            remained. The scheduler wanted 222 seconds for every possible retry and delivery.
          </p>
          <p>
            I let workers take new jobs as slots opened and reserved time for sending first.
            With the revised 35-second reserve, the same window would leave about
            <strong> 181 seconds</strong> for inference. That was enough for a complete
            attempt. The original miss stayed on the record.
          </p>
          <h3>What did the distance to the database cost?</h3>
          <p>
            An earlier experiment showed how much time we could lose before a model
            even started. Claiming a job or saving a result takes a database round trip.
            Renaissance could run on the opposite coast from its Oregon database.
            I moved its workers to the western US and repeated the same unscored tests.
            Select a stage to see where time went.
          </p>
          <Placement />
          <p>
            Median time from dispatch to receipt fell <strong>44.7%</strong>. The largest
            savings came during preparation and forecasting. The final send took slightly
            longer. The region was the only deployment change, though
            model timing and cloud placement varied from run to run.
          </p>
        </section>

        <section id="alpha" className="section-box">
          <h2>3. What did investors already know?</h2>
          <p>
            In this project, an <strong>alpha</strong> is a strategy for turning a report
            into a forecast. I used a language model to read management’s comments
            alongside the numbers. The question was how to tell it what investors
            already expected before management spoke.
          </p>
          <p>
            Where reliable sources were available, I prepared a short company history
            before the release, keeping dates, units and conditions attached to each
            claim. Tower’s <strong>Narrative20</strong> reader
            paired recent facts with up to eight older commitments or concerns.
            Renaissance’s <strong>Compact B</strong> grouped facts from the most recent
            quarter into paragraphs. When the history was missing or unreliable, the
            system used only official material.
          </p>
          <h3>Put the expectation beside the announcement</h3>
          <p>
            The company history could tell me about the $100 million promise. The
            competition’s earnings preview could tell me about the $110 million expectation.
            I replayed <strong>800 announcements across 21 dates</strong> with and without
            that preview, holding the model settings and events fixed. I kept the realized
            returns away from the forecaster and scored the saved answers afterward.
          </p>
          <p>
            Each dot marks the change in score. The line shows how uncertain that estimate
            was when I repeatedly sampled whole dates together. That matters because
            companies reporting on the same day can share a market shock.
          </p>
          <Effects study="preview" />
          <p>
            The evidence was strongest for Narrative20. Compact B also improved on average,
            though its interval included zero. On November 25 I deployed both preview
            versions. When the preview fit alongside a usable history, a single call to
            DeepSeek V4 Flash could weigh all three sources. The gateway could try a
            backup model if enough time and budget remained.
          </p>
        </section>

        <section id="gepa" className="section-box">
          <h2>4. Could the model learn from its mistakes?</h2>
          <p>
            A single answer hid several decisions. Did the model compare the right years?
            Did it mistake a one-time cash gain for a lasting improvement? Editing one
            long prompt made it hard to say which change helped.
          </p>
          <p>
            I split the work into a <strong>graph</strong>, a set of readers whose outputs
            feed later decisions. In one design, three specialists examine expectations,
            operations and cash. A fourth combines their findings. Try changing whether the
            readers agree in this illustrative example.
          </p>
          <AlphaGraph />
          <h3>Change one decision, then test it twice</h3>
          <p>
            I adapted a method called
            <a href="https://arxiv.org/abs/2507.19457" target="_blank" rel="noreferrer"> GEPA</a>
            {' '}(Genetic-Pareto). It uses a record of past decisions to suggest ways
            to improve the next version of a prompt.
            Codex reviewed selected examples of what the graph did and proposed changes.
            DeepSeek ran the candidate graphs on the original, fixed inputs. Only the
            scorer saw the actual returns for those predictions.
          </p>
          <p>
            I split 1,787 matched events into 1,341 for discovery and 446 for historical
            validation. I started with four designs, including a reader that chose a
            specialist by business type. Each edit created a new version, the child,
            which could eventually replace its parent. I kept up to twelve versions in
            the pool, with at least one descendant or original from each family.
          </p>
          <p>
            The first screen compared edits on 48 announcements. Up to three moved on to
            64 different announcements. At capacity, a further 32 could decide whether an
            edit displaced another graph. Follow two real edits from different rounds below.
          </p>
          <Evolution />
          <h3>Why run the second screen?</h3>
          <p>
            In the first 24 rounds, 19 first-screen leaders beat their parent.
            <strong> Ten of those 19 fell behind on the next screen.</strong> The median
            gain went from +0.0063 to −0.0006. The first screen helped discard weak ideas,
            but a win there gave me little reason to change a live agent.
          </p>
          <p>
            Sometimes an edit changed nothing at all. Three rules for calling a specialist
            made identical decisions on all 48 events in one round. I started replaying
            proposed rules against saved decisions before paying for new model calls.
            That eliminated two of five options in the last round of this kind. The
            other three still tied on the next 48 reports.
          </p>
        </section>

        <section id="results" className="section-box">
          <h2>5. Was the extra work worth it?</h2>
          <p>
            After 31 rounds, the leading edit changed how the cash specialist decided
            whether a fact mattered. I compared it with the two deployed readers and
            an earlier graph that audited disagreements. All four faced the same 168
            historical events. I had already used this group to study the audit graph,
            so a fully independent test would need later releases.
          </p>
          <ReplayScores />
          <Effects study="leader" />
          <p>
            The leader gained just 0.2 percentage points over Narrative20 and trailed
            Compact B by 1.1 points. Both ranges included zero. Neither of the two
            formal finalists passed the separate qualification tests against its parent
            and both live strategies.
          </p>
          <p>
            I kept the single-call readers in production. When I replayed the older graph
            without its audit and revision, its score rose from 0.0633 to 0.0671 and
            it would have needed <strong>209 fewer requests</strong>. The score difference
            was uncertain. The saved calls gave me a concrete reason to test a simpler
            design next.
          </p>
        </section>

        <section id="rehearsal" className="section-box">
          <h2>6. How do you rehearse a live release?</h2>
          <p>
            A historical replay tells me how well a strategy would have scored. I also
            need to know what happens if a report arrives twice, or if I upgrade a worker
            while two companies are late publishing. A successful request to the
            competition’s test endpoint can’t answer those questions.
          </p>
          <p>
            I built five levels of checks. Local tests use predictable model replies.
            A read-only check verifies the live version. Focused probes measure individual
            components. The last two levels run a full release or an upgrade on a
            disposable copy of the deployed application. Choose a case to see what
            the receiver must observe.
          </p>
          <Rehearsal />
          <h3>Check what arrived, then watch real events</h3>
          <p>
            On November 9, the hosted suite passed <strong>88 cases in 26 sessions</strong>
            across both stacks. All 68 valid cases reached the test receiver. All 20
            rejection cases stopped without a model attempt. The runner verified cleanup
            for every session.
          </p>
          <p>
            After a rollout I check the version behind each worker, compare upcoming
            announcements with their prepared inputs and watch the read-only dashboard
            for ready jobs sitting next to idle workers. I follow a real release from
            notification to model attempt to confirmed receipt. Each gap points to a
            different failure.
          </p>
        </section>

        <section id="incidents" className="section-box">
          <h2>7. Major failures and how I fixed them</h2>
          <h3>October 22 · Eight occupied slots and no calls</h3>
          <p>
            Tower missed 50 of 115 events that day. The budget still had room.
            Matching schedule changes to model logs showed that small edits to the
            expected release time had interrupted valid calls. When I couldn’t confirm
            a charge, the system kept both the money and a worker slot reserved.
            Later timeouts filled the remaining slots.
          </p>
          <Capacity />
          <p>
            I separated the two records. A possible bill stays reserved while the right
            to occupy a slot expires. A change to the expected release time alone now
            leaves a running forecast intact. I tested cancellations, uncertain usage and
            genuine cutoff changes separately.
          </p>
          <h3>November 1 · Eight answers, one receipt</h3>
          <p>
            A Renaissance rehearsal saved eight forecasts. The receiver saw just one.
            I timed the sender on its own and found it was loading the database clients,
            model libraries and most of the application before it could send a byte.
          </p>
          <SenderTiming />
          <p>
            Loading those libraries only when needed cut startup from 1,719 imported
            modules to 286. The next eight-case run delivered all eight matching
            forecasts on time with the same 20-second budget. The earlier unconfirmed
            sends stayed unconfirmed.
          </p>
          <h3>November 6 · A queue that kept checking an empty plan</h3>
          <p>
            Renaissance had prepared the inputs for AGO by 10:03:31 a.m.
            Tower finished at 10:03:53. When the 10:08:18 deadline passed,
            Renaissance still hadn’t claimed the job. An initial inspection found
            144 expired events with no model attempt.
          </p>
          <p>
            Slower database replies exposed a loop. The dispatcher checked older
            strategies first, counted unfinished checks as work and kept starting new
            checks on the same empty strategy. Every restart began at the front of
            that list.
          </p>
          <p>
            I gave ready jobs their own index across strategies, ordered by deadline,
            and moved old-record cleanup to a separate worker. I tested with added
            database delays and an empty strategy ahead of a burst of eight reports.
            Both stacks delivered all eight in rehearsal. In the November 8–9 follow-up,
            each delivered all 12 live events admitted to its queue before their deadlines.
          </p>
          <p>
            Over the full contest, Tower submitted <strong>2,732</strong> valid forecasts
            and Renaissance <strong>2,583</strong>. The missing reports still counted in
            their scores. That’s why I spent as much time tracing a delayed job as I
            did tracing a model’s reading of an earnings report.
          </p>
          <div className="la-evidence">
            <a href={leaderboard} target="_blank" rel="noreferrer">Final standings · Q4 2026 <ArrowUpRight size={14} /></a>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
