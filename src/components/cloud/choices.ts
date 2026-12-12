import type { Service, services } from "./services";

type Stop = (typeof services)[Service];
type Choice = {
  title: string;
  task: string;
  from: string;
  to: string;
  why: string;
  contrast: string;
  related: string;
  docs: string;
  // Only services that actually appear in the example have a map destination.
  map?: { view: "overview" | "lifecycle"; node: Service };
};

const classes = "storage/docs/storage-classes";

export const choices = {
  bq: {
    title:"BigQuery", task:"Compare prices across every town",
    from:"Sales history", to:"Town trends",
    why:"I want the median price by town and flat type for the last ten years. I’d load the sales into BigQuery and use SQL to aggregate a lot of rows in one go.",
    contrast:"If I already know the block ID and need its latest readings in milliseconds, I’d look at Bigtable.",
    related:"bt", docs:"bigquery/docs/introduction", map:{view:"lifecycle",node:"bq"}
  },
  pubsub: {
    title:"Pub/Sub", task:"Tell several apps about a new sale",
    from:"New sale", to:"Subscribers",
    why:"A sale comes in. I want to update a dashboard and notify people with a saved search. I’d publish one event and give each consumer its own subscription.",
    contrast:"If I need to group those events into five-minute windows, I’d pass them to Dataflow.",
    related:"flow", docs:"pubsub/docs/overview"
  },
  flow: {
    title:"Dataflow", task:"Clean up a stream of events",
    from:"Pub/Sub", to:"BigQuery",
    why:"Say the site gets thousands of searches a minute. I’d use an Apache Beam pipeline to clean the events and count searches by town in five-minute windows.",
    contrast:"For the actual HDB CSV I can just load the file into BigQuery and do the sums there.",
    related:"bq", docs:"dataflow/docs/overview"
  },
  sql: {
    title:"Cloud SQL", task:"Save estimates in a relational app",
    from:"Website", to:"Saved estimate",
    why:"I need tables for users, flats and estimates. I already know PostgreSQL, and Google can handle backups and patching. Cloud SQL also supports MySQL and SQL Server.",
    contrast:"If my PostgreSQL app gets busy enough to need a dedicated pool of readers, I’d benchmark AlloyDB.",
    related:"alloy", docs:"sql/docs/introduction", map:{view:"overview",node:"db"}
  },
  alloy: {
    title:"AlloyDB", task:"Scale reads on a busy Postgres app",
    from:"Search API", to:"Matching flats",
    why:"Imagine the search page is swamped while new listings are still coming in. AlloyDB is PostgreSQL-compatible. I can send read traffic to a read pool and keep writes on the primary.",
    contrast:"I’d check my indexes and test Cloud SQL first. A slow query alone wouldn’t convince me to migrate.",
    related:"sql", docs:"alloydb/docs/overview"
  },
  spanner: {
    title:"Spanner", task:"Keep transactions consistent across regions",
    from:"Booking API", to:"One booking",
    why:"Now imagine a global booking site. Two people try to reserve the last viewing slot. I need one transaction to win, even as writes grow across regions. Spanner distributes strongly consistent transactions across machines.",
    contrast:"Cloud SQL can handle the booking too. It’s the scale and geographic distribution that change my choice.",
    related:"sql", docs:"spanner/docs/overview"
  },
  bt: {
    title:"Bigtable", task:"Fetch a block’s readings by key",
    from:"Block + time", to:"Recent readings",
    why:"Imagine sensors on thousands of blocks sending readings every second. I’d design the row key around the block and time range so the app can fetch a small slice of a huge table quickly.",
    contrast:"To compare all those blocks over a year, I’d use BigQuery for the analysis.",
    related:"bq", docs:"bigtable/docs/overview"
  },
  firestore: {
    title:"Firestore", task:"Sync a shortlist across devices",
    from:"Save a flat", to:"Live shortlist",
    why:"I save a listing on my phone and want it to appear on my laptop. Firestore stores documents in collections and lets my app listen for changes.",
    contrast:"If most of my queries join several related tables, I’d start with Cloud SQL.",
    related:"sql", docs:"firestore/native/docs/overview"
  },
  cache: {
    title:"Memorystore", task:"Cache the most popular searches",
    from:"Search query", to:"Cached matches",
    why:"If everyone keeps searching for the same flats, I could cache the results in Redis with a short expiry. A cache hit saves a trip to the database.",
    contrast:"I’d keep the original listings in Cloud SQL. If a cache entry disappears, I can recreate it.",
    related:"sql", docs:"memorystore/docs/redis/memorystore-for-redis-overview"
  },
  run: {
    title:"Cloud Run", task:"Deploy a container as an API",
    from:"Price request", to:"Estimate",
    why:"For this site I’d put the prediction code in a container and deploy it as a service. Cloud Run can scale to zero when nobody’s using it. The first request after that might take longer.",
    contrast:"If I needed Kubernetes scheduling or already had a cluster to deploy to, I’d consider GKE.",
    related:"gke", docs:"run/docs/overview/what-is-cloud-run", map:{view:"lifecycle",node:"run"}
  },
  gke: {
    title:"GKE", task:"Run workloads with Kubernetes",
    from:"Container image", to:"Running Pods",
    why:"Google Kubernetes Engine gives me a managed Kubernetes cluster. I’d choose it if I needed control over how Pods are scheduled and rolled out across a fleet of services.",
    contrast:"For one stateless prediction API, I’d happily let Cloud Run handle the scaling.",
    related:"run", docs:"kubernetes-engine/docs/concepts/kubernetes-engine-overview", map:{view:"overview",node:"gke"}
  },
  vm: {
    title:"Compute Engine", task:"Control the operating system",
    from:"VM image", to:"Running VM",
    why:"Suppose the search software needs a specific OS and a background process I manage myself. I can configure a virtual machine for it. I also have to keep that machine patched.",
    contrast:"If all I need is a place to run an HTTP container, I’d try Cloud Run first.",
    related:"run", docs:"compute/docs/overview", map:{view:"overview",node:"vm"}
  },
  storage: {
    title:"Cloud Storage", task:"Keep CSVs, photos and models",
    from:"Sales CSV", to:"BigQuery",
    why:"A CSV is an object in a bucket. I can keep the original download here, load it into BigQuery and come back to the exact file when a number looks odd.",
    contrast:"How often will I read the file? That’s how I’d start choosing a storage class.",
    related:"standard", docs:"storage/docs/introduction", map:{view:"lifecycle",node:"files"}
  },
  filestore: {
    title:"Filestore", task:"Mount a folder on several machines",
    from:"Shared files", to:"Multiple VMs",
    why:"An older program expects a shared directory and ordinary file operations. I’d mount a managed NFS file share on the machines that run it.",
    contrast:"If I just need somewhere to upload and download whole files, I’d use a Cloud Storage bucket.",
    related:"storage", docs:"filestore/docs/overview"
  },
  disk: {
    title:"Hyperdisk", task:"Attach a disk to a VM",
    from:"Block storage", to:"Compute Engine",
    why:"I need a disk I can format and put a filesystem on. Hyperdisk and Persistent Disk both provide block storage. I’d check which disk types my VM supports.",
    contrast:"For a directory shared over the network using NFS, I’d reach for Filestore.",
    related:"filestore", docs:"compute/docs/disks/hyperdisks"
  },
  standard: {
    title:"Standard", task:"Read the current dataset daily",
    from:"Frequent reads", to:"No minimum",
    why:"This is the bucket I keep going back to while I’m working. Standard has no minimum storage duration and no retrieval fee. Operations and network traffic can still cost money.",
    contrast:"For a backup I read once a month or less, I’d also price out Nearline.",
    related:"nearline", docs:classes
  },
  nearline: {
    title:"Nearline", task:"Read a backup about once a month",
    from:"Monthly", to:"30 days",
    why:"For a monthly backup I rarely open, I’d compare the lower cost of storing it with the fee for reading it. Deleting it early can still mean paying for 30 days.",
    contrast:"If I’m opening the file every few days, I’d go back to Standard.",
    related:"standard", docs:classes
  },
  coldline: {
    title:"Coldline", task:"Check a snapshot once a quarter",
    from:"Quarterly", to:"90 days",
    why:"I’d consider Coldline for quarterly snapshots I rarely touch. There’s a retrieval fee and a 90-day minimum storage charge, even if I delete a snapshot sooner.",
    contrast:"If a project starts reading those snapshots monthly, I’d compare Nearline.",
    related:"nearline", docs:classes
  },
  archive: {
    title:"Archive", task:"Keep records I almost never read",
    from:"Less than yearly", to:"365 days",
    why:"For an old export I might need in a few years, Archive keeps it online. I can still read it immediately. The trade-off is retrieval charges and a 365-day minimum storage charge.",
    contrast:"If I expect to open those records every quarter, I’d compare Coldline.",
    related:"coldline", docs:classes
  },
  rapid: {
    title:"Rapid", task:"Feed a latency-sensitive job in one zone",
    from:"Zonal compute", to:"No minimum",
    why:"This one is about latency. Rapid is a dedicated zonal bucket for workloads that need very fast object access close to compute. It isn’t a colder tier I can move my backups into.",
    contrast:"For the HDB data I’d stick with Standard. I don’t need the job and the data in the same zone.",
    related:"standard", docs:"storage/docs/rapid/rapid-bucket"
  }
} satisfies Record<string,Choice>;

export type ChoiceId = keyof typeof choices;
export type Category = {
  id: string;
  label: string;
  icon: Stop["icon"];
  color: Stop["color"];
  items: ChoiceId[];
};

export const categories:Category[] = [
  { id:"analytics", label:"Analytics & events", icon:"bars", color:"blue", items:["bq","pubsub","flow"] },
  { id:"sql", label:"SQL databases", icon:"database", color:"teal", items:["sql","alloy","spanner"] },
  { id:"nosql", label:"NoSQL & cache", icon:"key", color:"violet", items:["bt","firestore","cache"] },
  { id:"compute", label:"Compute", icon:"play", color:"orange", items:["run","gke","vm"] },
  { id:"storage", label:"Storage", icon:"files", color:"teal", items:["storage","filestore","disk"] },
  { id:"classes", label:"Storage classes", icon:"box", color:"blue", items:["standard","nearline","coldline","archive","rapid"] }
];

// Both model buckets lead to the same object storage decision.
export const mapChoices: Partial<Record<Service,ChoiceId>> = { weights:"storage" };
for (const id of Object.keys(choices) as ChoiceId[]) {
  const choice:Choice = choices[id];
  if (choice.map) mapChoices[choice.map.node] = id;
}
