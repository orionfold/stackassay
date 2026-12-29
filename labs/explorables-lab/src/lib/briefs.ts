/**
 * Eight system-design concepts, each with four facts a correct explainer must convey. The brief the model sees names
 * the concept and its scope only; the facts are held back for the judge. Facts are textbook-level and stated so a
 * reader can check them against any standard reference (e.g. the AWS Builders' Library, Kleppmann's DDIA).
 */
export interface Fact {
  id: string
  text: string
}
export interface Brief {
  id: string
  title: string
  /** What the model is asked to explain. */
  prompt: string
  facts: Fact[]
}

export const BRIEFS: Brief[] = [
  {
    id: 'round-robin',
    title: 'Round-robin load balancing',
    prompt: 'Explain round-robin load balancing in front of three application servers, including what happens when one server is much slower than the others.',
    facts: [
      { id: 'rotation', text: 'The balancer sends successive requests to the servers in a fixed rotation (A, B, C, A, …).' },
      { id: 'equal-share', text: 'Each server receives about the same number of requests, regardless of its current load or capacity.' },
      { id: 'slow-server', text: 'A slow or overloaded server still gets its turn, so its requests queue up and get slower; strategies such as least-connections avoid this.' },
      { id: 'health-checks', text: 'Health checks let the balancer stop sending requests to a server that is down.' },
    ],
  },
  {
    id: 'sticky-sessions',
    title: 'Sticky sessions and shared session state',
    prompt: 'Explain why web servers that keep user sessions in memory need sticky sessions, what goes wrong when one of those servers fails, and how teams fix it.',
    facts: [
      { id: 'pinned', text: 'Session data held in one server’s memory ties the user to that server.' },
      { id: 'sticky', text: 'Sticky sessions make the balancer route each user back to the same server, usually with a cookie.' },
      { id: 'failure', text: 'When that server fails, the users pinned to it lose their sessions (signed out, cart emptied).' },
      { id: 'externalise', text: 'Moving session state to a shared store (e.g. Redis) or into signed tokens makes servers interchangeable.' },
    ],
  },
  {
    id: 'cache-aside',
    title: 'Cache-aside caching',
    prompt: 'Explain the cache-aside pattern for an application that reads product data from a database, including what happens when the data changes.',
    facts: [
      { id: 'hit', text: 'The application checks the cache first; on a hit it returns the cached value without touching the database.' },
      { id: 'miss', text: 'On a miss it reads from the database and then writes the value into the cache for next time.' },
      { id: 'hit-rate', text: 'As repeated reads hit the cache, latency and database load fall; the hit rate measures this.' },
      { id: 'staleness', text: 'Cached values can be stale after the data changes until they expire (TTL) or are invalidated on write.' },
    ],
  },
  {
    id: 'queue-spike',
    title: 'A queue absorbing a traffic spike',
    prompt: 'Explain how a message queue between a web tier and a pool of workers handles a sudden spike in orders.',
    facts: [
      { id: 'depth-grows', text: 'During the spike, messages arrive faster than workers process them, so the queue depth grows.' },
      { id: 'steady-rate', text: 'Workers keep processing at a steady rate, which protects the downstream systems from the spike.' },
      { id: 'latency', text: 'Work is delayed rather than dropped: the time each message waits in the queue rises with depth.' },
      { id: 'drain', text: 'Adding workers drains the backlog faster; a bounded queue that fills up must apply backpressure or reject work.' },
    ],
  },
  {
    id: 'read-replicas',
    title: 'Read replicas and replication lag',
    prompt: 'Explain how a database with one primary and two read replicas scales reads, and the consistency problem this introduces.',
    facts: [
      { id: 'writes-primary', text: 'All writes go to the primary.' },
      { id: 'reads-scale', text: 'Reads can be served by the replicas, so adding replicas increases read capacity.' },
      { id: 'lag', text: 'Replication is usually asynchronous, so a replica can lag and return stale data, e.g. a read right after a write may not see it.' },
      { id: 'read-your-writes', text: 'Reading from the primary after a user’s own write (read-your-writes) avoids showing them stale data.' },
    ],
  },
  {
    id: 'cdn',
    title: 'Content delivery networks',
    prompt: 'Explain how a CDN serves a website’s images to users in London and Sydney when the origin server is in Virginia.',
    facts: [
      { id: 'edge', text: 'Edge servers near users store copies of content and serve them directly.' },
      { id: 'first-miss', text: 'The first request at an edge misses and is fetched from the origin; later requests there are hits.' },
      { id: 'benefit', text: 'Serving from the edge lowers latency for distant users and reduces load on the origin.' },
      { id: 'invalidation', text: 'An update at the origin is not seen at the edge until the cached copy expires (TTL) or is purged.' },
    ],
  },
  {
    id: 'token-bucket',
    title: 'Token-bucket rate limiting',
    prompt: 'Explain how a token-bucket rate limiter protects an API from a client that sends bursts of requests.',
    facts: [
      { id: 'refill', text: 'The bucket holds up to a fixed number of tokens and refills at a constant rate.' },
      { id: 'spend', text: 'Each request spends one token.' },
      { id: 'reject', text: 'When the bucket is empty, requests are rejected (e.g. HTTP 429) or delayed until a token is available.' },
      { id: 'burst', text: 'Bucket capacity allows short bursts, while the refill rate caps the average rate.' },
    ],
  },
  {
    id: 'circuit-breaker',
    title: 'Circuit breakers',
    prompt: 'Explain how a circuit breaker protects a checkout service that depends on a payment service that starts timing out.',
    facts: [
      { id: 'closed', text: 'Closed: calls pass through to the dependency and failures are counted.' },
      { id: 'open', text: 'After failures cross a threshold the breaker opens and calls fail fast without contacting the dependency.' },
      { id: 'half-open', text: 'After a cool-down it goes half-open and lets trial calls through; success closes it, failure opens it again.' },
      { id: 'protects', text: 'Failing fast stops callers waiting on timeouts and prevents the failure from cascading.' },
    ],
  },
]

export const briefById = (id: string) => BRIEFS.find((b) => b.id === id)!
