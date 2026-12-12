// Each stop has a short label for the diagram and a longer explanation for the reader.
export const services = {
  org: {
    title:"Organization", sub:"Company", icon:"office", color:"violet",
    note:"Imagine I work for a company with ten teams. This is the root of its Google Cloud resource tree. Access granted here can reach projects several levels down.",
    docs:"resource-manager/docs/cloud-platform-resource-hierarchy"
  },
  folder: {
    title:"Folder", sub:"Data team", icon:"folder", color:"violet",
    note:"I can group the data team’s projects here and give the team access once. Folders are optional. A personal project might have neither a folder nor an organization above it.",
    docs:"resource-manager/docs/creating-managing-folders"
  },
  project: {
    title:"Project", sub:"Production", icon:"box", color:"violet",
    note:"I’d keep production in a different project from my experiments. A project groups resources and ties them to enabled APIs, permissions and billing. Try the two buttons to see what happens inside this one.",
    docs:"resource-manager/docs/creating-managing-projects"
  },
  client: {
    title:"Browser", sub:"HTTPS request", icon:"client", color:"orange",
    note:"Someone opens a website and searches for a flat. Their browser sends a request to /search. Asking for a price estimate sends a different request to /predict. The browser is outside Google Cloud.",
    docs:"load-balancing/docs/https"
  },
  lb: {
    title:"Load balancer", sub:"Global external", icon:"branch", color:"orange",
    note:"This external Application Load Balancer accepts HTTPS. Its URL map sends /search to one backend service and /predict to another. A request takes one of the two routes below.",
    docs:"load-balancing/docs/https"
  },
  armor: {
    title:"Cloud Armor", sub:"Security policy", icon:"shield", color:"orange",
    note:"I’ve attached a Cloud Armor policy to both backend services. It can rate-limit requests or block unwanted traffic before it reaches the app. The dotted line shows where the policy applies.",
    docs:"armor/docs/security-policy-overview"
  },
  vpc: {
    title:"VPC network", sub:"Global", icon:"network", color:"blue",
    note:"A virtual private cloud is a network, with routes and firewall rules. Its subnets can span several regions. I’ve drawn two in Singapore. A project can also own resources outside the VPC, like this load balancer.",
    docs:"vpc/docs/vpc"
  },
  subnetA: {
    title:"Subnet A", sub:"10.0.1.0/24", icon:"subnet", color:"blue",
    note:"A subnet is a regional slice of the network’s address space. Here a VM in a Singapore zone gets an internal IP from this range. The subnet can serve VMs across zones in the same region.",
    docs:"vpc/docs/subnets"
  },
  subnetB: {
    title:"Subnet B", sub:"10.0.2.0/24", icon:"subnet", color:"blue",
    note:"The GKE nodes get addresses from this subnet’s primary range. In a VPC-native cluster the Pods use a secondary range, omitted here. Both subnets are in asia-southeast1, Singapore.",
    docs:"kubernetes-engine/docs/concepts/alias-ips"
  },
  vm: {
    title:"Compute Engine", sub:"/search · VMs", icon:"files", color:"blue",
    note:"The search API runs on a group of virtual machines. I pick the operating system and machine size, and I’m responsible for patching them. The app queries Cloud SQL for recent sales.",
    docs:"compute/docs/overview"
  },
  gke: {
    title:"GKE", sub:"/predict · Pods", icon:"wheel", color:"blue",
    note:"Google Kubernetes Engine runs my prediction containers in Pods. Here the load balancer can reach the Pods through a network endpoint group. Google manages the control plane, which sits outside the subnet.",
    docs:"kubernetes-engine/docs/concepts/container-native-load-balancing"
  },
  psc: {
    title:"Private Service Connect", sub:"Endpoint", icon:"plug", color:"blue",
    note:"I create an endpoint with an internal IP in subnet A. Both apps can use it to reach the managed database privately. The endpoint lives in my network. The database itself runs in a Google-managed network.",
    docs:"sql/docs/postgres/private-ip"
  },
  db: {
    title:"Cloud SQL", sub:"PostgreSQL", icon:"database", color:"teal",
    note:"A managed relational database holds the flat sales and the app’s saved estimates. I need a route to the instance and valid database credentials. Sorting out one doesn’t give me the other.",
    docs:"sql/docs/introduction"
  },
  iam: {
    title:"IAM", sub:"Access", icon:"key", color:"violet",
    note:"Identity and Access Management answers who can do what on which resource. A developer deploying a service and the service account reading its model files can have very different permissions.",
    docs:"iam/docs/overview"
  },
  logs: {
    title:"Cloud Logging", sub:"Request logs", icon:"lines", color:"teal",
    note:"I’d record the request ID, response time and version of the app that answered. That gives me a starting point when someone asks why their estimate changed. I’d leave private inputs out of the logs.",
    docs:"logging/docs/overview"
  },
  files: {
    title:"Cloud Storage", sub:"Raw files", icon:"files", color:"blue",
    note:"A bucket holds the original exports of flat sales. A load job brings those files into BigQuery. Keeping the originals means I can go back and check a surprising number.",
    docs:"storage/docs/introduction"
  },
  bq: {
    title:"BigQuery", sub:"Training table", icon:"bars", color:"blue",
    note:"I use SQL to join, filter and check large tables before training. In this example the website uses Cloud SQL for individual transactions and I use BigQuery for analysis across many sales.",
    docs:"bigquery/docs/introduction"
  },
  train: {
    title:"Managed training", sub:"Gemini platform", icon:"model", color:"blue",
    note:"You’ll see this called Vertex AI Training in older material. I can run my own training code here, save the model to a bucket and check its estimates against sales it hasn’t seen.",
    docs:"vertex-ai/docs/start/introduction-unified-platform"
  },
  build: {
    title:"Cloud Build", sub:"Test API code", icon:"code", color:"violet",
    note:"When the prediction code changes, run the tests and build a container image. That packages the API and the libraries it needs to run.",
    docs:"build/docs/overview"
  },
  registry: {
    title:"Artifact Registry", sub:"Container image", icon:"box", color:"violet",
    note:"Keep the built image here. At deployment I’d specify its digest so I can find the exact build later, even if someone updates a tag.",
    docs:"artifact-registry/docs/overview"
  },
  weights: {
    title:"Cloud Storage", sub:"Model files", icon:"files", color:"blue",
    note:"A second bucket holds the trained weights. The app loads one specific version at startup. A new set of weights can change the estimates even when the code is identical.",
    docs:"storage/docs/object-versioning"
  },
  run: {
    title:"Cloud Run", sub:"Prediction API", icon:"play", color:"orange",
    note:"Here I deploy the container to Cloud Run instead of running the prediction service on GKE. It scales instances for me. The image and model meet here when the service starts.",
    docs:"run/docs/overview/what-is-cloud-run"
  },
  egress: {
    title:"VPC network", sub:"Direct VPC egress", icon:"network", color:"orange",
    note:"Cloud Run can send traffic into the VPC through a subnet using Direct VPC egress. That gives the application a path to the database’s private endpoint.",
    docs:"run/docs/configuring/vpc-direct-vpc"
  },
  metrics: {
    title:"Monitoring", sub:"Latency & errors", icon:"pulse", color:"teal",
    note:"Watch latency and errors, then use the logs to investigate. A fast response can still be a terrible estimate. I’d compare the estimates with actual sale prices as they come in.",
    docs:"monitoring/docs/monitoring-overview"
  },
} as const;

export type Service = keyof typeof services;
