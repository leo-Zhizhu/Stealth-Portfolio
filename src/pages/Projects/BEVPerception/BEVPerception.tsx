import { motion } from 'framer-motion';
import { ProjectHero, SectionNav } from '../CaseStudy';
import { ArrowUpRight } from 'lucide-react';
import { Backbone, Gathering, Heads, Teacher } from './Models';
import { FirstPass, Query, Upload } from './Pipeline';
import { Orchard } from './Orchard';
import '../LangAlpha/LangAlpha.css';
import './BEVPerception.css';

const sections = [
  { id: 'intro', label: 'Intro' },
  { id: 'curation', label: 'V1' },
  { id: 'backbone', label: 'BEV' },
  { id: 'teacher', label: 'TIPSv2' },
  { id: 'heads', label: 'Heads' },
  { id: 'runtime', label: 'Search' },
  { id: 'upload', label: 'Upload' },
];

function Sources({ links }: { links: [string, string][] }) {
  return (
    <div className="la-evidence">
      {links.map(([label, href]) => (
        <a key={href} href={href} target="_blank" rel="noreferrer">
          {label}<ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

export default function BEVPerception() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="project-detail-page case-study langalpha bev">
      <ProjectHero title="BEV Perception Pipeline" role="Machine Learning Engineering Intern"
        company="Bonsai Robotics" timeline="Jun 2026 – Aug 2026" stack="C++, ROS 2, Python, PyTorch, TensorRT"
        repository="https://bonsairobotics.ai/" linkLabel="Visit Bonsai Robotics" preview={<Orchard />}>
        A farm robot can spend all day passing nearly identical trees. I built a system that
        uses the robot’s bird’s-eye view (BEV) to <strong>choose which moments to keep</strong> while it drives.
      </ProjectHero>
      <div className="project-body">
        <SectionNav title="BEV Perception" sections={sections} />
        <section id="intro" className="section-box">
          <h2>1. Which part of a day in the orchard is worth keeping?</h2>
          <p>
            Imagine riding along on a mower. The first few minutes tell you a lot about the
            orchard. You see how low the branches hang, how wide the lane is and how the
            shadows fall. An hour later, another stretch of the same row tells you very little.
            Then someone steps out between two trees.
          </p>
          <p>
            If you were reviewing that drive, you’d want to see the seconds before the person
            appeared as well as what happened next. The robot records cameras and other sensors
            throughout the day. Its disk eventually fills, and a field connection can’t always
            carry a day’s worth of recordings. By the time someone asks for the crossing,
            the files may already be gone.
          </p>
          <p>
            At Bonsai Robotics, I built and deployed a <strong>data curation</strong> pipeline
            in C++ and ROS 2. It runs on the vehicle, picking out useful stretches of a drive
            while the evidence is still on board. Engineers can review these recordings later.
            The driving system makes its own decisions about how to move.
          </p>
          <h3>Look at the crossing three ways</h3>
          <p>
            In the simulation above, select the person icon to pause at the crossing. Switch
            from <strong>Field</strong> to <strong>Occupancy</strong>. The leaves and the
            walker become stacks of little cubes. Each cube, called a <strong>voxel</strong>,
            represents a small piece of space. Switch to <strong>Semantics</strong> and pick
            a label to see how closely each cell matches it. A stronger color means a closer match.
          </p>
          <p>
            I drew the orchard and the examples on this page to explain the design. The demo
            uses made-up descriptions for each part of the scene. Real estimates carry uncertainty.
            A branch can hide much of a person from a camera. The diagrams use public model
            designs and illustrative inputs throughout.
          </p>
        </section>

        <section id="curation" className="section-box">
          <h2>2. How do you spot a brief change?</h2>
          <p>
            My first version used signals the robot already produced. One was the amount of
            occupied space. That sounds promising until you drive under a low canopy. Suddenly
            the map is full, even on a quiet stretch of road. A person stepping into the open
            lane might occupy only a handful of cells.
          </p>
          <p>
            Compare <strong>Quiet row</strong> with <strong>Crossing</strong> below. Watch how
            little the first bar changes. Press Play or choose a component to follow the decision.
          </p>
          <FirstPass />
          <p>
            The rules gave me a way to explain why a recording made the queue. They also
            exposed a limitation. A busy row might look just like hundreds already in the
            archive. And if a reviewer wanted examples of a particular feature, such as
            low branches, a high activity score gave them little help.
          </p>
          <p>
            I wanted to ask two more questions. <strong>What does this part of the row
            resemble?</strong> And <strong>how familiar is this view?</strong> Both start
            with the map the robot already builds.
          </p>
        </section>

        <section id="backbone" className="section-box">
          <h2>3. How does a camera see from above?</h2>
          <p>
            Look down an orchard row. The nearest trunks fill the edges of the picture and
            the distant ones almost touch in the middle. On a map, those same trees form two
            nearly parallel lines. A bird’s-eye view puts all the camera observations on a
            common grid around the robot. Every square covers the same amount of ground.
          </p>
          <p>
            The shared part of a network that builds this representation is called its
            <strong> backbone</strong>. Here’s a simplified version based on
            <a href="https://nv-tlabs.github.io/lift-splat-shoot/" target="_blank" rel="noreferrer"> Lift, Splat, Shoot</a>.
            Choose a tree to follow a patch of leaves through the layers.
          </p>
          <Backbone />
          <h3>Why put one patch at several distances?</h3>
          <p>
            Hold a finger up and close one eye. It’s easy to line the fingertip up with a tree
            across the road. In a single picture, both sit on the same line of sight. A
            network can use apparent size and context to estimate distance, but committing to
            one distance too early can put an entire branch in the wrong place.
          </p>
          <p>
            Instead, the network predicts a range of possibilities and gives each one a
            weight. A second view may place evidence in the same square from another angle.
            The map combines those clues. Nearby squares can now help the model tell a
            continuous row of trees from scattered objects.
          </p>
          <h3>What happens to height?</h3>
          <p>
            The branch over the lane and the ground underneath it share a spot on the map.
            A decoder learns to describe several heights above each spot. Stack them and
            you get the volume in the demo. Each cell holds a short list of learned numbers,
            or <strong>features</strong>. These numbers already carry clues about shape and
            appearance. I wanted to give those clues a connection to words.
          </p>
        </section>

        <section id="teacher" className="section-box">
          <h2>4. How do leaves get a name?</h2>
          <p>
            Someone could draw an outline around every canopy and label it by hand. That
            work would start over for each new concept. I used a model called
            <strong> TIPSv2</strong> as a teacher. It has already learned associations between
            pictures and language from image and text pairs.
          </p>
          <p>
            Think of an <strong>embedding</strong> as a list of numbers that describes
            something by pointing in a direction. A picture of leaves and the phrase “tree
            canopy” can point in similar directions, even though they started out in very
            different forms. TIPSv2 is especially useful here because it can make that
            comparison for a small part of a picture.
          </p>
          <Teacher />
          <h3>Inside the two towers</h3>
          <p>
            The two paths through TIPSv2 are called towers. The image tower starts with a grid
            of small pictures. The text tower starts with pieces of a phrase. Each tower
            repeatedly applies a <strong>transformer block</strong>. The towers have separate
            weights and learn to produce descriptions that can be compared.
          </p>
          <p>
            Inside a block, <strong>attention</strong> lets each piece ask which other pieces
            help explain it. A brown patch could be soil or bark. Green leaves directly above
            it and a long vertical edge are useful context. Attention scores determine how
            much information each neighboring or distant patch contributes.
          </p>
          <p>
            A second layer, the <strong>feed-forward network</strong>, transforms each
            updated description on its own. The normalization layers keep the inputs on a
            consistent scale. Each update gets added back to the information that entered
            that part of the block.
          </p>
          <h3>Why use the patch output?</h3>
          <p>
            During TIPSv2 pretraining, a learning signal reaches both hidden patches and
            patches that remain visible. Training also uses descriptions at different levels
            of detail. These choices help individual patches line up with language. For the
            orchard, that means I can ask about bark without giving every patch in the
            picture the same description.
          </p>
          <Sources links={[
            ['TIPSv2 research', 'https://gdm-tipsv2.github.io/'],
            ['Image encoder', 'https://github.com/google-deepmind/tips/blob/main/pytorch/image_encoder.py'],
            ['Text encoder', 'https://github.com/google-deepmind/tips/blob/main/pytorch/text_encoder.py'],
          ]} />
        </section>

        <section id="heads" className="section-box">
          <h2>5. How does the map learn from a picture?</h2>
          <p>
            The teacher can spend time studying a recording off the vehicle. The smaller
            network on the robot needs to keep up with the next frame. I trained that
            network, the <strong>student</strong>, to imitate selected parts of the teacher’s
            output. This is called <strong>distillation</strong>. The teacher stays fixed
            while the student adjusts its weights.
          </p>
          <p>
            The tricky part is matching locations. The teacher sees flat tiles. The student
            sees a stack of cells. Following the idea behind
            <a href="https://arxiv.org/abs/2404.14027" target="_blank" rel="noreferrer"> OccFeat</a>,
            I used the geometry of the recorded scene to connect them.
          </p>
          <p>
            In the diagram, the student’s predictions are on the left. The dashed column on the
            right shows the training targets. Each double arrow marks a comparison that
            teaches the student. At run time the student works without that column.
          </p>
          <Heads />
          <h3>Which cells get a lesson?</h3>
          <p>
            Take a cell on a trunk. We can trace a line from its center back through the
            camera lens and find the corresponding point in the picture. If the point falls
            between patch centers, we blend their descriptions according to distance.
            The result is a target vector for that cell.
          </p>
          <p>
            This works only where the reference geometry supports a visible surface.
            Teaching an empty cell to imitate the trunk behind it would put bark in midair.
            Using the student’s own occupancy guesses to pick examples would also let it
            miss a trunk and skip the very lesson it needs.
          </p>
          <h3>One map, three training goals</h3>
          <p>
            The <strong>occupancy head</strong> learns which known cells contain a surface.
            The <strong>local head</strong> learns which way each occupied cell should point
            in the teacher’s embedding space. It uses cosine similarity, so a longer vector
            doesn’t win simply because its numbers are larger. A query like “tree canopy”
            can then rank locations in the volume.
          </p>
          <p>
            The <strong>scene head</strong> combines clues from across the volume into one
            summary. During training, it tries to pick the matching image from a group of
            other views. This gives the student an incentive to distinguish one stretch of
            orchard from another.
          </p>
          <h3>What could I trust?</h3>
          <p>
            I could use local features to rank canopy-like regions. For novelty, I compared
            a new scene with representative recordings encoded by the same student. A view
            with few close neighbors is a candidate for review. The answer depends on what
            the archive already contains.
          </p>
          <p>
            The scene summaries didn’t line up reliably enough with text for whole-image
            search. Two views can be close to one another even when both point far away
            from the words that describe them. I kept those comparisons separate. The
            walker and birds in the demo illustrate the idea, and their colors don’t
            establish how well a model detects rare objects.
          </p>
        </section>

        <section id="runtime" className="section-box">
          <h2>6. What has to run on the robot?</h2>
          <p>
            By now the student knows how to turn a compact feature into a much longer
            description. Doing that for every cell would fill memory with descriptions of
            mostly empty air. I changed when the system does that work.
          </p>
          <h3>During training, select the cells first</h3>
          <p>
            The last layer of the local head applies the same transformation independently
            at each location. I could gather the visible, occupied cells first and expand
            just those features for comparison with the teacher. The result at each selected
            cell is identical. This shortcut would break if that layer also read its neighbors.
          </p>
          <Gathering />
          <h3>During a drive, prepare the phrase once</h3>
          <p>
            Suppose the final layer takes two numbers and adds their sum as a third.
            The leaves in the example start as <strong>[3, 0]</strong> and become
            <strong> [3, 0, 3]</strong>. To compare that cell with a phrase, we multiply
            corresponding entries and add them up. The third phrase weight multiplies both
            original numbers, so we can add it to their weights ahead of time.
          </p>
          <Query />
          <p>
            The example uses invented vectors and leaves out the layer’s constant offset.
            For the full linear layer, I folded its weights and offset into the query and
            shared length calculation. Each new phrase needs preparation just once. Each
            cell’s length correction can serve every phrase.
          </p>
          <p>
            I checked the compact calculation against the direct one. It preserved the
            ranking without storing an expanded copy of the grid. To find low branches, for
            example, a reviewer could look for canopy matches close to the ground. A cluster
            of strong matches gives us a time to bookmark. Now the recording has to survive
            the next hour of driving.
          </p>
        </section>

        <section id="upload" className="section-box">
          <h2>7. What if the connection drops?</h2>
          <p>
            A person can step into the row just as one recording file ends and the next
            begins. Saving either file on its own loses part of the story. I separated
            <strong> when something mattered</strong> from <strong>where the bytes lived</strong>.
            The perception pipeline bookmarks an interval and gives a reason. The recording
            system works out which files overlap it.
          </p>
          <p>
            This is a producer–consumer system. The recorder produces files, often called
            <strong> bags</strong> in robotics. An upload worker consumes requests from a
            queue at the speed the network allows. Try switching the connection off after
            the crossing.
          </p>
          <Upload />
          <h3>What survives on a full disk?</h3>
          <p>
            The waiting list holds references to files on disk, so an outage doesn’t require
            keeping the recordings in memory. When space runs low, older unrequested bags can
            go first. The scheduler can favor important requests and retry interrupted
            transfers. No finite disk can guarantee a recording will survive an indefinite
            outage, so the delivery record distinguishes a confirmed upload from a gap.
          </p>
          <p>
            That brings us back to the person between the trees. A reviewer can open the
            stretch leading up to the crossing, see what drew attention to it and check
            which recordings arrived. That’s the part of a day in the orchard I wanted
            the system to preserve.
          </p>
          <Sources links={[['Dashboard image · Bonsai Robotics', 'https://bonsairobotics.ai/assets/images/technology/world-model.webp']]} />
        </section>
      </div>
    </motion.div>
  );
}
