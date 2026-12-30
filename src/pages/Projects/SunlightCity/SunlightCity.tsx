import { motion } from 'framer-motion';
import { ProjectHero, SectionNav } from '../CaseStudy';
import nycMap from '../../../assets/citymaps/NYC_3D_1.webp';
import {
  CacheLine, CapacityChart, ClusterDiagram, CpuTimeline, ExposureHeatmap,
  RoadGrid, RunTimeline, ShardDiagram, WorkerRates,
} from './Figures';
import './SunlightCity.css';

const repository = 'https://github.com/leo-Zhizhu/SunlightCity------Large-Scale-Simulation-Data-Pipeline';

const sections = [
  { id: 'intro', label: 'Intro' },
  { id: 'graph-generation', label: 'Street graph' },
  { id: 'worker', label: 'Unity worker' },
  { id: 'data-pipeline', label: 'Sharding' },
  { id: 'capacity', label: 'Capacity' },
  { id: 'cluster', label: 'Scheduling' },
  { id: 'metrics', label: 'Results' },
  { id: 'qa', label: 'Q&A' },
];

export default function SunlightCity() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="project-detail-page case-study sunlight-city"
    >
      <ProjectHero
        title="Sunlight City"
        role="Simulation Infrastructure Lead"
        company="Cornell Ezra Systems"
        timeline="Jan 2026 – May 2026"
        stack="C#, Unity Job System, Linux, Python, Docker, Kubernetes, PostgreSQL, PostGIS"
        repository={repository}
        preview={<img src={nycMap} alt="3D model of Manhattan streets and buildings" width={2182} height={1227} className="hero-map-svg" />}
      >
        I built and deployed a distributed simulation engine to help pedestrians
        find shade in Manhattan. Its 54 Kubernetes workers processed <strong>7.89 billion
        sunlight observations in 11 minutes and 9 seconds.</strong>
      </ProjectHero>

      <div className="project-body">
        <SectionNav title="Sunlight City" sections={sections} />

        <section className="section-box" id="intro">
          <h2>1. How Much Sun Is on My Walk?</h2>
          <p>
            On a hot afternoon, I’d happily walk an extra block to stay in the shade.
            The tricky part is that a building can shade one side of a street when I leave
            and the other by the time I get there. <strong>How much time would I actually
            spend in the sun on each route?</strong>
          </p>
          <p id="meo-tables">
            I split the problem in two. First, I used Unity to map direct sunlight along
            each street segment, or <strong>edge</strong>, every three minutes. Then I stored
            the results in PostgreSQL so the Multiobjective Evolutionary Optimizer (MEO)
            could compare walking distance with sun exposure without running a physics
            simulation for every route request.
          </p>
          <ExposureHeatmap />
          <p>
            At 11 a.m. on July 1, 90% of the points were in direct sun. On December 1,
            that figure was 40%. Even on the same street at the same time, two people
            walking in opposite directions can reach a patch of shade at different moments.
            That’s why I kept the result for <strong>each point at each timestamp</strong>
            alongside the totals for each edge.
          </p>
          <h3>From One Desktop to a Cluster</h3>
          <p>
            My first version covered 12 dates in six hours on one desktop. I wanted five
            dates per month and a full run in <strong>under 15 minutes</strong>. That meant
            increasing end-to-end throughput by more than 120×. I started by separating
            the work I could do once from the work I had to repeat billions of times.
          </p>
        </section>

        <section className="section-box" id="graph-generation">
          <h2>2. From a City Mesh to a Street Graph</h2>
          <p>
            The 3D model gave me buildings and ground. To get a connected street network,
            I projected the mesh onto a grid of 30 cm cells. For each triangle, I tested
            only cells inside its bounding box using barycentric coordinates. A dilation
            pass expanded walkable cells into their eight neighbors to close small gaps.
          </p>
          <h3>2.1 Finding the Center of a Street</h3>
          <p>
            I started a breadth-first search (BFS) at every blocked cell at once.
            Each step inward marked another layer of walkable cells. The local maxima
            in this distance map trace a ridge down the center of the street.
          </p>
          <RoadGrid />
          <p>
            Connecting adjacent ridge cells left clusters of points and small loops
            at intersections. I merged nearby nodes into a single junction, found short
            cycles with a bounded depth-first search, and used Kruskal’s algorithm with
            union-find to keep the shortest set of edges connecting each loop.
          </p>
          <p>
            I then pruned stray dead ends and removed intermediate nodes on nearly straight
            stretches with angles above 165°. The graph had <strong>4,168 waypoints and
            6,700 edges</strong>. Sampling those edges every two meters gave me
            <strong> 365,133 points</strong> to track.
          </p>
          <h3 id="solar-simulation">2.2 Tracking the Sun</h3>
          <p>
            I used Python and pvlib to calculate the sun’s azimuth and elevation for every
            minute of the year. Unity reads those pairs from a flat binary array and
            interpolates between minutes, taking the short way around when the azimuth
            crosses 360°.
          </p>
          <p id="data-collection">
            At each time step, I cast a ray from just above the street toward the sun.
            A building hit means shade. Below 5° of elevation, a nearly horizontal ray can
            escape the city mesh and falsely report sunlight. I mark those steps as shaded
            and skip the raycast.
          </p>
          <p>
            Tree cover stays fixed in this model. I used <code>ST_DWithin</code> in PostGIS
            to match points to nearby trees, summed their canopy coverage, and capped the
            result at 100%. That kept all 1,280,954 trees out of the raycasting loop.
          </p>
        </section>

        <section className="section-box" id="worker">
          <h2>3. Making One Unity Worker Faster</h2>
          <p>
            My desktop exporter called <code>Physics.Raycast</code> on the main thread,
            one point at a time. Running that loop in more containers would leave most
            cores in each container idle. I built a headless Linux worker with Unity’s
            IL2CPP backend and changed how it scheduled the work.
          </p>
          <h3>3.1 Batching Nearby Rays</h3>
          <p>
            With <code>RaycastCommand.ScheduleBatch</code>, I could hand a whole time step
            to the Unity Job System and spread the rays across the worker’s eight vCPUs. I laid
            a grid of one-kilometer squares over Manhattan. The 84 squares containing
            streets became my <strong>sections</strong>.
          </p>
          <p>
            Rays that start two meters apart often visit the same branches of the physics
            engine’s bounding volume hierarchy (BVH). I used <code>perf stat</code> on
            Linux to count last-level cache misses as I changed the order of the rays.
            Processing points in order along each street kept more of the data for
            the next ray in cache.
          </p>
          <WorkerRates />
          <h3>3.2 Keeping the Inner Loop Allocation-Free</h3>
          <p>
            I processed three hours of sunlight at a time. Across those 60 time steps,
            the sun moves but the street stays put. I computed each ray’s origin once
            per window and stored the coordinates in a contiguous array. The point IDs
            stayed in a separate array until the database writer needed them.
          </p>
          <CacheLine />
          <p>
            I reused native arrays for ray commands and hits. All I needed from each hit
            was a yes or no, so I read the collider’s integer ID directly. That avoided
            looking up a managed C# object for every ray.
          </p>
          <pre><code>{`// A zero collider ID means the ray reached the sun.
if (_hits[i].colliderInstanceID == 0)
{
    int bit = stepIndex * _sampleCount + i;
    _bits[bit >> 6] |= 1UL << (bit & 63);
}`}</code></pre>
          <p>
            Each 64-bit word holds 64 answers. A typical window for one section fits in
            <strong> 33 KB</strong> of bits, down from 264 KB at one byte per answer.
            I checked <code>GC.CollectionCount(0)</code> before and after each window
            to catch any garbage collection during sampling.
          </p>
          <h3>3.3 Writing While the Next Window Runs</h3>
          <p>
            If two threads shared the sampler’s buffer, the next window could overwrite
            results while the previous one was still being written. I copied
            the packed bits and point IDs into a single reusable buffer owned by the{' '}
            <a href={`${repository}/blob/main/distributed/unity/Runtime/ExposureWriter.cs`} target="_blank" rel="noreferrer">writer thread</a>.
            The sampler could start the next window while the writer streamed rows over
            its own connection using binary <code>COPY</code>.
          </p>
          <p>
            If the writer still owns the buffer at the next handoff, the sampler
            sleeps in <code>Monitor.Wait</code>. The writer wakes it after the write
            finishes. That gives me backpressure without spinning a CPU core or letting
            a slow shard fill the pod’s memory.
          </p>
        </section>

        <section className="section-box" id="data-pipeline">
          <h2>4. Splitting Manhattan Across Databases</h2>
          <p>
            A single PostgreSQL instance could accept <strong>2.4 million rows per
            second</strong>. Just nine of the new workers could already produce more than
            that. To keep the workers busy, I had to distribute writes across multiple
            PostgreSQL instances, or <strong>shards</strong>.
          </p>
          <h3>4.1 Keeping a Street Together</h3>
          <p>
            A street can cross a section boundary. Splitting it there would force two
            databases to exchange data every time I summed the exposure for that edge.
            I assigned the entire edge to the section containing its midpoint. The worker
            still loads the full city mesh, so a building across the boundary can cast
            a shadow onto the street.
          </p>
          <ShardDiagram />
          <p>
            To keep nearby streets on the same shard, I ordered sections along a Hilbert
            curve. Some sections have far more streets than others, so I balanced the
            shards by sample count. I used binary search to find the lowest load limit
            that would fit all the sections on the available shards. For each limit, I
            followed the curve and started a new shard whenever the next section would
            put me over. The busiest shard ended up just <strong>5% above the average</strong>.
          </p>
          <h3>4.2 One Task, One Partition</h3>
          <p>
            I divided each simulation day from 03:00 to 21:00 into six three-hour windows.
            A task covers one section, one date, and one window. That gave me
            <strong> 84 × 60 × 6 = 30,240 tasks</strong>, each writing to a separate
            PostgreSQL partition.
          </p>
          <p>
            Each writer creates a table, loads it with <code>COPY FREEZE</code>, and
            attaches it as a partition in a single transaction. Writers can grow their
            own tables independently. With <code>wal_level = minimal</code> on the bulk
            load shards, PostgreSQL can also skip writing the new table’s data to the
            write-ahead log.
          </p>
          <p>
            The same layout helps reads. PostgreSQL narrows a query for one section and
            time window to a single partition of about 261,000 rows. I could leave the
            raw observations unindexed and build an index on the much smaller edge totals.
          </p>
        </section>

        <section className="section-box" id="capacity">
          <h2>5. Sizing the Cluster for 15 Minutes</h2>
          <p>
            How many workers could I keep busy, and how many shards would they need?
            I built a <a href={`${repository}/blob/main/distributed/orchestrator/model.py`} target="_blank" rel="noreferrer">capacity model in Python</a> from
            nine benchmarks covering startup, raycasting, writes, aggregation, and indexing.
          </p>
          <p>
            Workers compute and write at the same time, so the slower stage sets the pace.
            After the last write, each shard sums the observations by edge, builds an index,
            and refreshes its query planner statistics with <code>ANALYZE</code>.
          </p>
          <p className="equation">
            Run time = startup + max(compute, write) + final processing
          </p>
          <p>
            I searched combinations of workers and shards for the fewest vCPUs that
            could finish in 15 minutes. The first configuration to qualify had 40 workers
            and six shards. It left just nine seconds to spare. I needed the run to finish
            on time even if throughput fell by 15%, including when the cluster also lost
            one shard and 10% of its workers.
          </p>
          <CapacityChart />
          <p>
            I also required enough write capacity to stay at least 10% ahead of the
            workers after losing a shard, and enough workers to use every write stream
            in a healthy cluster. The smallest configuration that met those requirements
            had <strong>54 workers and nine data shards</strong>.
          </p>
          <p>
            With two streams per worker, six workers can supply all 12 bulk write
            streams on a shard. Together the shards can absorb
            21.6 million rows per second, giving me <strong>35% headroom</strong> above the
            workers’ 15.97 million rows per second.
          </p>
          <p>
            The deployment used 588 vCPUs and 2,050 GB of memory, including a separate
            PostgreSQL coordinator and two PgBouncer instances for queue connections.
            Workers sent bulk data directly to the shards.
          </p>
        </section>

        <section className="section-box" id="cluster">
          <h2>6. Coordinating 54 Kubernetes Workers</h2>
          <p>
            I packaged the headless worker in Docker and ran it as a Kubernetes Job.
            Kubernetes managed the pods. A <a href={`${repository}/blob/main/distributed/db/02_work_queue.sql`} target="_blank" rel="noreferrer">work queue</a> on the PostgreSQL coordinator decided
            which task each pod could take next.
          </p>
          <ClusterDiagram />
          <h3>6.1 Scheduling Around the Sun</h3>
          <p>
            A 03:00–06:00 window in winter might need no rays at all. Run that same
            window in June and the worker has to trace the sunrise. Dividing the queue
            into equal numbers of tasks would leave some pods working long after others
            had finished.
          </p>
          <p>
            I capped each shard at six active workers. Within that limit, the queue
            first looks for another date in the worker’s current section and time window
            so it can reuse geometry. If there’s no match, it gives priority to the
            longest remaining jobs based on daylight steps and sample count.{' '}
            <code>FOR UPDATE SKIP LOCKED</code> lets other pods claim work without
            waiting for the same row.
          </p>
          <h3>6.2 Recovering a Lost Worker</h3>
          <p>
            Each claim grants a 120-second lease. The worker renews it every 30 seconds.
            If a pod disappears, a cleanup job returns the expired task to the queue and
            releases its shard slot. A worker that loses ownership stops when its next
            heartbeat is rejected.
          </p>
          <p>
            The order of two operations matters here. <strong>I commit the partition
            before marking its task complete.</strong> If a pod dies between those steps,
            another worker can replace the whole partition on retry. Reversing the order
            could leave a completed task with no rows behind it.
          </p>
          <h3 id="cpu-debugging">6.3 Tracking Down a 23% Throughput Gap</h3>
          <p>
            During deployment, every pod kept renewing its leases, yet the cluster
            processed <strong>about 23% fewer observations per second</strong> than
            the benchmarks predicted. Nothing triggered an alarm. I used each pod’s
            name as its worker ID to match tasks in PostgreSQL to the Unity logs.
            Comparing raycast rates with write times pointed me back to the CPU.
          </p>
          <p>
            I traced the gap to a deployment with fractional CPU requests. Unity sized
            its thread pool from the CPU quota it saw inside the container. It started
            fewer job threads than I’d used in the benchmark.
          </p>
          <p>
            The quota also mattered mid-batch. At <code>JobHandle.Complete()</code>,
            the main thread waits for the last ray job. If Linux pauses the whole
            group just before that job finishes, the next batch has to wait too.
            The <code>nr_throttled</code> counter in the Linux cgroup’s{' '}
            <a href="https://docs.kernel.org/admin-guide/cgroup-v2.html#cpu-interface-files" target="_blank" rel="noreferrer"><code>cpu.stat</code></a>{' '}
            helps distinguish these pauses from slow raycasts.
          </p>
          <CpuTimeline />
          <p>
            I set the job thread count explicitly in the Kubernetes pod spec, requested
            eight vCPUs per worker, and left room for bursts above measured CPU demand.
            That let me tune how many jobs ran in parallel independently of the CPU limit.
          </p>
        </section>

        <section className="section-box" id="metrics">
          <h2>7. Results Across Manhattan</h2>
          <p>
            The cluster completed all 60 dates in <strong>11 minutes and 9 seconds</strong>,
            with 3 minutes and 51 seconds left before the deadline. It stored one observation
            for each of 365,133 points at 360 time steps per date. The low-sun check
            let it cover 7.89 billion observations with 4.95 billion raycasts.
          </p>
          <RunTimeline />
          <table className="results-table">
            <thead>
              <tr><th scope="col">Metric</th><th scope="col">Desktop</th><th scope="col">Cluster</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Dates</th><td>12</td><td>60</td></tr>
              <tr><th scope="row">Observations</th><td>1.58 billion</td><td>7.89 billion</td></tr>
              <tr><th scope="row">Raycasts</th><td>990 million</td><td>4.95 billion</td></tr>
              <tr><th scope="row">Sample storage</th><td>110 GB</td><td>499 GB</td></tr>
              <tr><th scope="row">Elapsed time</th><td>6 hours</td><td>11 min 09 s</td></tr>
            </tbody>
          </table>
          <p>
            To compare the same amount of work, I divided the observations in each run
            by its full elapsed time, including startup and aggregation. That gives a
            <strong> 161.5× increase in end-to-end throughput</strong>. At the desktop
            rate, the 60 dates would take 30 hours.
          </p>
          <h3>Back to the Walk</h3>
          <p>
            After checking that every task finished, I ran the aggregation on all nine
            shards in parallel. Each shard grouped its own observations by edge and time.
            I exposed the resulting <strong>144.72 million edge totals</strong> through
            a single PostgreSQL interface with <code>postgres_fdw</code>.
          </p>
          <p>
            The router uses those totals to find walks on the Pareto frontier, where
            getting more shade would mean walking farther. To compare two routes in
            detail, it can read the original observations in walking order, advancing
            the clock at each point to find the longest stretch in direct sun.
          </p>
        </section>

        <section className="section-box" id="qa">
          <h2>8. Technical Q&amp;A</h2>
          <div className="qa-item">
            <h3>Why keep 499 GB of observations if the router has edge totals?</h3>
            <p>
              I tested this on a 400-meter edge with a moving shadow. At 16:00, 133 of
              its 201 points were in sunlight. Walking at 0.5 m/s, the directional query
              returned 504 seconds of sun one way and 492 the other. The edge total is
              identical for both walks. Only the point-level data tells me when each
              walker crosses into shade.
            </p>
          </div>
          <div className="qa-item">
            <h3>What was the hardest error to catch in the solar data?</h3>
            <p>
              The shadows looked plausible, but the sun was an hour off for much of the
              year. My lookup table assumed 1,440 minutes per day. Local daylight saving
              time skips an hour in spring and repeats one in fall. I switched the
              generator and the simulation to local standard time so a minute always
              maps to the same array offset.
            </p>
          </div>
          <div className="qa-item">
            <h3>How did you check that the headless workers produced valid results?</h3>
            <p>
              A scene with missing colliders can finish on time and report every
              street as sunlit. I made the worker check its colliders before signaling
              readiness. After the run, I verified partition sizes and edge totals
              before publishing the data. My PostgreSQL test suite also covers queue
              ordering, expired leases, retries, and directional costs in 48 assertions.
            </p>
          </div>
          <div className="qa-item">
            <h3>Why stop at nine shards?</h3>
            <p>
              With 54 workers, moving from nine to 20 shards saves just 55 seconds in
              the capacity model. Raycasting still takes 8 minutes and 14 seconds.
              Extra shards shorten the final aggregation, but they can’t speed up the
              rays. Nine met the deadline even with reduced capacity.
            </p>
          </div>
          <div className="qa-item">
            <h3>What happens if Kubernetes stops a pod during a write?</h3>
            <p>
              I wrote the container’s <a href={`${repository}/blob/main/distributed/docker/entrypoint.sh`} target="_blank" rel="noreferrer">Bash entrypoint</a> to
              forward <code>SIGTERM</code> to Unity. A subtle detail is that the signal
              can interrupt Bash’s <code>wait</code> while Unity is still running. I
              check the child PID and wait again, giving the writer time to finish
              within Kubernetes’ 60-second grace period. If the pod dies first, the
              lease expires and another worker picks up the task.
            </p>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
