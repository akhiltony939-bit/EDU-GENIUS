import type { DatabaseSchema } from './types.ts';
import { hashPassword } from './security.ts';

export function buildSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
  const dateAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

  // NOTE: Zero hardcoded public admin password! Admin is claimed securely via first-run Admin Setup
  // or via the ADMIN_SETUP_PASSWORD environment variable.
  const demoStudentHash = hashPassword('DemoStudentOnly-NotAdmin-2026!');

  const users: DatabaseSchema['users'] = [
    {
      id: 'usr_demo_ananya',
      name: 'Ananya Sharma',
      email: 'ananya.demo@edugenius.edu',
      passwordHash: demoStudentHash,
      role: 'student',
      bio: 'Final-year Computer Science undergraduate exploring distributed networks and applied machine learning.',
      department: 'Computer Science & Engineering',
      semester: 'Semester 6',
      points: 485,
      streak: 6,
      lastActiveDate: dateAgo(0),
      isDemo: true,
      createdAt: daysAgo(28),
    },
    {
      id: 'usr_demo_rohan',
      name: 'Rohan Kulkarni',
      email: 'rohan.demo@edugenius.edu',
      passwordHash: demoStudentHash,
      role: 'student',
      bio: 'Systems enthusiast focused on database internals and operating system scheduling.',
      department: 'Information Technology',
      semester: 'Semester 5',
      points: 610,
      streak: 9,
      lastActiveDate: dateAgo(0),
      isDemo: true,
      createdAt: daysAgo(35),
    },
    {
      id: 'usr_demo_priya',
      name: 'Priya Nair',
      email: 'priya.demo@edugenius.edu',
      passwordHash: demoStudentHash,
      role: 'student',
      bio: 'Full-stack developer building accessible web applications and AI tutoring tools.',
      department: 'Computer Science & Engineering',
      semester: 'Semester 6',
      points: 340,
      streak: 4,
      lastActiveDate: dateAgo(1),
      isDemo: true,
      createdAt: daysAgo(21),
    },
  ];

  const courses: DatabaseSchema['courses'] = [
    {
      id: 'crs_networks',
      title: 'Computer Networks',
      slug: 'computer-networks',
      category: 'Systems & Infrastructure',
      level: 'Intermediate',
      description:
        'Master layered networking from the OSI reference model and TCP/IP congestion control to IPv4 subnetting and dynamic routing algorithms.',
      instructor: 'Prof. Vikram Deshmukh',
      duration: '8 Weeks',
      thumbnail: '/src/assets/images/course_computer_networks_1797963452670.jpg',
      published: true,
      isDemo: true,
      createdAt: daysAgo(45),
      updatedAt: daysAgo(2),
    },
    {
      id: 'crs_dbms',
      title: 'Database Management Systems',
      slug: 'database-management-systems',
      category: 'Data & Storage',
      level: 'Intermediate',
      description:
        'Design resilient relational schemas with ER modeling, normalization through BCNF, query indexing, and ACID transaction concurrency.',
      instructor: 'Dr. Meera Iyer',
      duration: '7 Weeks',
      thumbnail: '/src/assets/images/course_dbms_1797963456800.jpg',
      published: true,
      isDemo: true,
      createdAt: daysAgo(42),
      updatedAt: daysAgo(3),
    },
    {
      id: 'crs_os',
      title: 'Operating Systems',
      slug: 'operating-systems',
      category: 'Systems & Infrastructure',
      level: 'Intermediate',
      description:
        'Explore kernel fundamentals: process lifecycles, CPU scheduling, deadlock avoidance, virtual memory paging, and modern file systems.',
      instructor: 'Prof. Arjun Menon',
      duration: '8 Weeks',
      thumbnail: '/src/assets/images/course_operating_systems_1797963453471.jpg',
      published: true,
      isDemo: true,
      createdAt: daysAgo(40),
      updatedAt: daysAgo(4),
    },
    {
      id: 'crs_ai',
      title: 'Artificial Intelligence',
      slug: 'artificial-intelligence',
      category: 'AI & Machine Learning',
      level: 'Advanced',
      description:
        'Build intelligent reasoning systems covering heuristic search, propositional logic, supervised learning evaluation, and neural architectures.',
      instructor: 'Dr. Kavita Rao',
      duration: '9 Weeks',
      thumbnail: '/src/assets/images/course_ai_1797963456670.jpg',
      published: true,
      isDemo: true,
      createdAt: daysAgo(38),
      updatedAt: daysAgo(1),
    },
    {
      id: 'crs_webdev',
      title: 'Web Development',
      slug: 'web-development',
      category: 'Software Engineering',
      level: 'Beginner',
      description:
        'Architect modern full-stack web apps with semantic HTML, responsive React & TypeScript interfaces, RESTful Express APIs, and OWASP-aware security.',
      instructor: 'Prof. Siddharth Verma',
      duration: '6 Weeks',
      thumbnail: '/src/assets/images/course_web_dev_1797963455773.jpg',
      published: true,
      isDemo: true,
      createdAt: daysAgo(34),
      updatedAt: daysAgo(2),
    },
  ];

  const chapters: DatabaseSchema['chapters'] = [
    // Computer Networks
    { id: 'ch_cn_1', courseId: 'crs_networks', title: 'Network Models & Protocols', description: 'Compare the 7-layer OSI model with the practical TCP/IP suite.', order: 1 },
    { id: 'ch_cn_2', courseId: 'crs_networks', title: 'Addressing & Routing', description: 'CIDR subnetting, forwarding tables, and routing protocols.', order: 2 },
    // DBMS
    { id: 'ch_db_1', courseId: 'crs_dbms', title: 'Relational Design & Normalization', description: 'Eliminate update anomalies with functional dependencies and normal forms.', order: 1 },
    { id: 'ch_db_2', courseId: 'crs_dbms', title: 'Indexing & Transactions', description: 'B+ trees, ACID guarantees, isolation levels, and locking.', order: 2 },
    // OS
    { id: 'ch_os_1', courseId: 'crs_os', title: 'Processes, Threads & Scheduling', description: 'Context switching and preemptive CPU scheduling policies.', order: 1 },
    { id: 'ch_os_2', courseId: 'crs_os', title: 'Deadlocks & Memory Management', description: 'Resource allocation graphs, Banker algorithm, and paging.', order: 2 },
    // AI
    { id: 'ch_ai_1', courseId: 'crs_ai', title: 'Search & Knowledge Reasoning', description: 'A* heuristic search and logical inference fundamentals.', order: 1 },
    { id: 'ch_ai_2', courseId: 'crs_ai', title: 'Machine Learning & Neural Nets', description: 'Model evaluation, regularization, and backpropagation.', order: 2 },
    // Web Dev
    { id: 'ch_web_1', courseId: 'crs_webdev', title: 'Frontend Architecture', description: 'Component composition, hooks, and responsive design systems.', order: 1 },
    { id: 'ch_web_2', courseId: 'crs_webdev', title: 'REST APIs & Web Security', description: 'Express API design, input validation, and auth boundaries.', order: 2 },
  ];

  const topics: DatabaseSchema['topics'] = [
    // CN
    { id: 'top_cn_osi', courseId: 'crs_networks', chapterId: 'ch_cn_1', title: 'OSI Reference Model', summary: 'Understand the 7 abstract layers, encapsulation, and PDUs from Physical to Application.', order: 1, estimatedMinutes: 20, difficulty: 'Beginner', conceptTag: 'OSI Model' },
    { id: 'top_cn_tcpip', courseId: 'crs_networks', chapterId: 'ch_cn_1', title: 'TCP/IP Protocols & Handshake', summary: 'Explore TCP 3-way handshake, flow control, congestion windows, and UDP trade-offs.', order: 2, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'TCP/IP Protocols' },
    { id: 'top_cn_subnet', courseId: 'crs_networks', chapterId: 'ch_cn_2', title: 'IPv4 Subnetting & CIDR', summary: 'Calculate network addresses, broadcast ranges, subnet masks, and usable hosts.', order: 3, estimatedMinutes: 30, difficulty: 'Intermediate', conceptTag: 'Subnetting & CIDR' },
    { id: 'top_cn_routing', courseId: 'crs_networks', chapterId: 'ch_cn_2', title: 'Routing Algorithms', summary: 'Compare Distance Vector (Bellman-Ford / RIP) and Link State (Dijkstra / OSPF).', order: 4, estimatedMinutes: 25, difficulty: 'Advanced', conceptTag: 'Routing Algorithms' },
    // DBMS
    { id: 'top_db_er', courseId: 'crs_dbms', chapterId: 'ch_db_1', title: 'ER Modeling & Keys', summary: 'Model entities, relationships, cardinality ratios, and candidate/primary keys.', order: 1, estimatedMinutes: 20, difficulty: 'Beginner', conceptTag: 'ER Modeling' },
    { id: 'top_db_norm', courseId: 'crs_dbms', chapterId: 'ch_db_1', title: 'Normalization (1NF to BCNF)', summary: 'Apply functional dependencies to remove redundancy and preserve lossless joins.', order: 2, estimatedMinutes: 30, difficulty: 'Intermediate', conceptTag: 'Normalization' },
    { id: 'top_db_index', courseId: 'crs_dbms', chapterId: 'ch_db_2', title: 'SQL Joins & B+ Tree Indexing', summary: 'Accelerate query plans and understand clustered vs secondary indexes.', order: 3, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'Indexing & SQL' },
    { id: 'top_db_acid', courseId: 'crs_dbms', chapterId: 'ch_db_2', title: 'Transactions & ACID Properties', summary: 'Ensure atomicity, isolation, serializability, and crash recovery with WAL.', order: 4, estimatedMinutes: 30, difficulty: 'Advanced', conceptTag: 'ACID Transactions' },
    // OS
    { id: 'top_os_sched', courseId: 'crs_os', chapterId: 'ch_os_1', title: 'CPU Scheduling Algorithms', summary: 'Evaluate FCFS, SJF, Round Robin, and MLFQ using turnaround and waiting time.', order: 1, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'CPU Scheduling' },
    { id: 'top_os_deadlock', courseId: 'crs_os', chapterId: 'ch_os_2', title: 'Deadlocks & Banker Algorithm', summary: 'Analyze the four Coffman conditions and safe state avoidance sequences.', order: 2, estimatedMinutes: 30, difficulty: 'Advanced', conceptTag: 'Deadlocks' },
    { id: 'top_os_paging', courseId: 'crs_os', chapterId: 'ch_os_2', title: 'Virtual Memory & Page Replacement', summary: 'Understand TLB hits, page faults, LRU vs FIFO, and thrashing prevention.', order: 3, estimatedMinutes: 30, difficulty: 'Intermediate', conceptTag: 'Virtual Memory' },
    // AI
    { id: 'top_ai_search', courseId: 'crs_ai', chapterId: 'ch_ai_1', title: 'Heuristic Search & A* Algorithm', summary: 'Balance path cost g(n) and admissible heuristics h(n) for optimal graph search.', order: 1, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'Heuristic Search' },
    { id: 'top_ai_ml', courseId: 'crs_ai', chapterId: 'ch_ai_2', title: 'Supervised Learning & Bias-Variance', summary: 'Evaluate precision, recall, F1, cross-validation, and overfitting remedies.', order: 2, estimatedMinutes: 30, difficulty: 'Intermediate', conceptTag: 'Bias-Variance & ML' },
    { id: 'top_ai_nn', courseId: 'crs_ai', chapterId: 'ch_ai_2', title: 'Neural Networks & Backpropagation', summary: 'Follow activation functions, gradient descent, and chain-rule weight updates.', order: 3, estimatedMinutes: 35, difficulty: 'Advanced', conceptTag: 'Neural Networks' },
    // Web Dev
    { id: 'top_web_react', courseId: 'crs_webdev', chapterId: 'ch_web_1', title: 'React Components & State Flow', summary: 'Master unidirectional data flow, hooks, controlled forms, and clean decomposition.', order: 1, estimatedMinutes: 20, difficulty: 'Beginner', conceptTag: 'React State' },
    { id: 'top_web_rest', courseId: 'crs_webdev', chapterId: 'ch_web_2', title: 'RESTful APIs & Express Middleware', summary: 'Design predictable HTTP resources, status codes, validation, and error handlers.', order: 2, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'REST APIs' },
    { id: 'top_web_sec', courseId: 'crs_webdev', chapterId: 'ch_web_2', title: 'Web Security & Authentication', summary: 'Protect routes with password hashing, XSS escaping, and role-based access control.', order: 3, estimatedMinutes: 25, difficulty: 'Intermediate', conceptTag: 'Web Security' },
  ];

  const learningMaterials: DatabaseSchema['learningMaterials'] = [
    {
      id: 'mat_cn_osi_1',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_1',
      topicId: 'top_cn_osi',
      title: 'The Seven Layers & Encapsulation Guide',
      type: 'text',
      content: `The Open Systems Interconnection (OSI) model standardizes network communication into seven modular layers so hardware and software vendors can innovate independently.

1. Physical Layer (Bits): Electrical voltages, fiber pulses, radio frequencies, and connectors.
2. Data Link Layer (Frames): Node-to-node delivery, MAC addressing, framing, and CRC error detection.
3. Network Layer (Packets): Logical IP addressing and best-path routing across interconnected networks.
4. Transport Layer (Segments): End-to-end reliability, port addressing, flow control, and segmentation (TCP/UDP).
5. Session Layer: Manages dialogue control, checkpoints, and session teardown.
6. Presentation Layer: Data translation, encryption (TLS context), and compression.
7. Application Layer: Interfaces directly consumed by applications (HTTP, DNS, SMTP).

Key Encapsulation Rule: As data moves down the sender stack, each layer wraps the previous layer's Protocol Data Unit (PDU) with its own header. The receiver strips headers in reverse order.`,
      order: 1,
    },
    {
      id: 'mat_cn_osi_2',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_1',
      topicId: 'top_cn_osi',
      title: 'OSI Quick-Reference Cheat Sheet',
      type: 'resource',
      content: `EDU GENIUS STUDY SHEET — OSI REFERENCE MODEL

Layer | Name         | PDU      | Key Protocols / Hardware
------+--------------+----------+-------------------------
  7   | Application  | Data     | HTTP, DNS, FTP, SMTP
  6   | Presentation | Data     | JSON, TLS/SSL, JPEG
  5   | Session      | Data     | RPC, NetBIOS
  4   | Transport    | Segment  | TCP, UDP (Ports)
  3   | Network      | Packet   | IPv4, IPv6, ICMP, Router
  2   | Data Link    | Frame    | Ethernet, Wi-Fi, Switch
  1   | Physical     | Bit      | Fiber, RJ45, Hub

Mnemonic (Bottom-Up): Please Do Not Throw Sausage Pizza Away.`,
      downloadName: 'osi-reference-model-sheet.txt',
      order: 2,
    },
    {
      id: 'mat_cn_tcpip_1',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_1',
      topicId: 'top_cn_tcpip',
      title: 'TCP Three-Way Handshake & Congestion Control',
      type: 'text',
      content: `TCP guarantees reliable, ordered, byte-stream delivery over an unreliable IP network.

Three-Way Handshake (Connection Setup):
- Step 1 (SYN): Client sends SYN=1, seq=x to announce its initial sequence number.
- Step 2 (SYN-ACK): Server replies SYN=1, ACK=1, seq=y, ack=x+1.
- Step 3 (ACK): Client sends ACK=1, ack=y+1. Both peers now agree on sequence tracking.

Flow Control vs. Congestion Control:
- Flow Control protects a slow receiver using the advertised Receive Window (rwnd).
- Congestion Control protects the network core using the Congestion Window (cwnd), managed through Slow Start (exponential growth), Congestion Avoidance (linear AIMD growth), Fast Retransmit (3 duplicate ACKs), and Fast Recovery.

When to choose UDP instead: Real-time voice/video, DNS lookups, and online multiplayer where low latency outweighs guaranteed retransmission.`,
      order: 1,
    },
    {
      id: 'mat_cn_tcpip_2',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_1',
      topicId: 'top_cn_tcpip',
      title: 'TCP Handshake & Congestion Summary PDF Notes',
      type: 'pdf',
      content: `Downloadable revision pack covering TCP header flags (SYN, ACK, FIN, RST, PSH, URG), sliding window efficiency formulas, and AIMD sawtooth congestion graphs.`,
      url: 'https://datatracker.ietf.org/doc/html/rfc9293',
      downloadName: 'tcp-ip-revision-notes.txt',
      order: 2,
    },
    {
      id: 'mat_cn_subnet_1',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_2',
      topicId: 'top_cn_subnet',
      title: 'CIDR Calculation Worked Example',
      type: 'text',
      content: `Classless Inter-Domain Routing (CIDR) divides an IPv4 address into a network prefix and a host suffix using /n notation.

Example: 192.168.10.65 /26
- Host bits = 32 - 26 = 6 bits
- Block size = 2^6 = 64 addresses
- Usable hosts = 64 - 2 = 62 hosts (excluding network & broadcast)
- Network Address: 192.168.10.64
- Usable Range: 192.168.10.65 to 192.168.10.126
- Broadcast Address: 192.168.10.127
- Subnet Mask: 255.255.255.192`,
      order: 1,
    },
    {
      id: 'mat_cn_routing_1',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_2',
      topicId: 'top_cn_routing',
      title: 'Distance Vector vs Link State Routing',
      type: 'text',
      content: `Dynamic routing lets routers adapt automatically when links fail or traffic shifts.

Distance Vector (RIP, Bellman-Ford):
- Each router shares its entire distance table only with immediate neighbors.
- Simple to configure, but suffers from slow convergence and the count-to-infinity problem (mitigated via Split Horizon and Poison Reverse).

Link State (OSPF, Dijkstra):
- Each router floods link-state advertisements (LSAs) so every router builds an identical topology map.
- Faster convergence and loop-free shortest paths at the cost of higher memory and CPU overhead.`,
      order: 1,
    },
    // DBMS
    {
      id: 'mat_db_er_1',
      courseId: 'crs_dbms',
      chapterId: 'ch_db_1',
      topicId: 'top_db_er',
      title: 'Entities, Attributes & Key Constraints',
      type: 'text',
      content: `An Entity-Relationship diagram captures business rules before writing DDL statements.

- Super Key: Any set of attributes that uniquely identifies a tuple.
- Candidate Key: A minimal super key with no redundant attribute.
- Primary Key: The single candidate key chosen to identify rows and disallow NULLs.
- Foreign Key: References a primary/unique key in another table to enforce referential integrity.
- Weak Entity: Depends on an owner entity and uses a partial key plus owner key to identify rows uniquely.`,
      order: 1,
    },
    {
      id: 'mat_db_norm_1',
      courseId: 'crs_dbms',
      chapterId: 'ch_db_1',
      topicId: 'top_db_norm',
      title: 'Step-by-Step Guide to 1NF, 2NF, 3NF & BCNF',
      type: 'text',
      content: `Normalization systematically removes insertion, update, and deletion anomalies:

- 1NF: Every attribute holds atomic (indivisible) values; no repeating groups.
- 2NF: In 1NF and no partial dependency (no non-prime attribute depends on only part of a composite candidate key).
- 3NF: In 2NF and no transitive dependency (for every X -> Y, either X is a superkey or Y is a prime attribute).
- BCNF: Stricter than 3NF — for every non-trivial functional dependency X -> Y, X MUST be a superkey.

Exam Tip: BCNF always guarantees lossless-join decomposition, though occasionally it may sacrifice dependency preservation.`,
      order: 1,
    },
    {
      id: 'mat_db_index_1',
      courseId: 'crs_dbms',
      chapterId: 'ch_db_2',
      topicId: 'top_db_index',
      title: 'Why Databases Prefer B+ Trees',
      type: 'text',
      content: `A B+ Tree keeps all actual record pointers (or row data) in the leaf nodes linked together as a doubly-linked list. Internal nodes store only separator keys, dramatically maximizing branching factor and keeping tree height tiny (often 3–4 disk reads even for millions of rows). Range queries like BETWEEN and ORDER BY become fast sequential leaf scans.`,
      order: 1,
    },
    {
      id: 'mat_db_acid_1',
      courseId: 'crs_dbms',
      chapterId: 'ch_db_2',
      topicId: 'top_db_acid',
      title: 'ACID Guarantees & Isolation Anomalies',
      type: 'text',
      content: `Every reliable OLTP database implements ACID:
- Atomicity: All operations succeed together or roll back cleanly (Undo Log).
- Consistency: Transactions move the database from one valid invariant state to another.
- Isolation: Concurrent execution behaves equivalently to a serial schedule (2PL / MVCC).
- Durability: Committed changes survive crashes (Write-Ahead Logging / Redo Log).

Common concurrency anomalies: Dirty Read, Non-Repeatable Read, and Phantom Read.`,
      order: 1,
    },
    // OS
    {
      id: 'mat_os_sched_1',
      courseId: 'crs_os',
      chapterId: 'ch_os_1',
      topicId: 'top_os_sched',
      title: 'Comparing CPU Scheduling Policies',
      type: 'text',
      content: `Key metrics: Turnaround Time (Completion - Arrival), Waiting Time (Turnaround - Burst), and Response Time.

- FCFS: Simple queue, vulnerable to the Convoy Effect when long jobs block short jobs.
- SJF / SRTF: Provably minimizes average waiting time, though burst length must be predicted.
- Round Robin (RR): Preemptive time quantum q gives strong interactive responsiveness. Too small q causes excessive context-switch overhead; too large q degrades into FCFS.
- Multilevel Feedback Queue (MLFQ): Rewards interactive I/O-bound tasks dynamically while preventing starvation via aging.`,
      order: 1,
    },
    {
      id: 'mat_os_deadlock_1',
      courseId: 'crs_os',
      chapterId: 'ch_os_2',
      topicId: 'top_os_deadlock',
      title: 'Coffman Conditions & Banker Safety Check',
      type: 'text',
      content: `A deadlock occurs if and only if all four Coffman conditions hold simultaneously:
1. Mutual Exclusion
2. Hold and Wait
3. No Preemption
4. Circular Wait

Banker's Algorithm avoids deadlock by simulating each resource request before granting it. If there exists at least one Safe Sequence of processes that can finish using currently available plus released resources, the state is safe; otherwise the process waits.`,
      order: 1,
    },
    {
      id: 'mat_os_paging_1',
      courseId: 'crs_os',
      chapterId: 'ch_os_2',
      topicId: 'top_os_paging',
      title: 'Demand Paging, TLB & Thrashing',
      type: 'text',
      content: `Virtual memory separates logical address space from physical RAM frames using page tables accelerated by the Translation Lookaside Buffer (TLB).

Effective Access Time (EAT) = α(TLB + Mem) + (1 - α)(TLB + 2×Mem).

Page replacement policies include FIFO (can suffer Belady's Anomaly), Optimal (theoretical benchmark), and LRU (practical temporal locality). When a system spends more time swapping pages than executing instructions, it enters Thrashing — solved by adjusting the working set allocation.`,
      order: 1,
    },
    // AI
    {
      id: 'mat_ai_search_1',
      courseId: 'crs_ai',
      chapterId: 'ch_ai_1',
      topicId: 'top_ai_search',
      title: 'A* Search & Heuristic Admissibility',
      type: 'text',
      content: `A* ranks frontier nodes using f(n) = g(n) + h(n), where g(n) is exact cost from start and h(n) is estimated remaining cost to goal.

- Admissible heuristic: Never overestimates the true minimum cost (h(n) <= h*(n)). Guarantees optimality in Tree Search.
- Consistent (monotonic) heuristic: Satisfies triangle inequality h(n) <= c(n, n') + h(n'). Guarantees optimality in Graph Search without re-expanding nodes.`,
      order: 1,
    },
    {
      id: 'mat_ai_ml_1',
      courseId: 'crs_ai',
      chapterId: 'ch_ai_2',
      topicId: 'top_ai_ml',
      title: 'Bias-Variance Trade-off & Evaluation Metrics',
      type: 'text',
      content: `Underfitting reflects high bias (model too simple). Overfitting reflects high variance (model memorizes training noise). Combat overfitting with cross-validation, more data, dropout, or L1/L2 regularization.

For imbalanced classification (like fraud or disease detection), accuracy is misleading. Track Precision (TP / (TP + FP)), Recall (TP / (TP + FN)), and the F1 score (harmonic mean of Precision and Recall).`,
      order: 1,
    },
    {
      id: 'mat_ai_nn_1',
      courseId: 'crs_ai',
      chapterId: 'ch_ai_2',
      topicId: 'top_ai_nn',
      title: 'Backpropagation & Gradient Descent',
      type: 'text',
      content: `Neural networks learn by minimizing a loss function L(y, ŷ). During backpropagation, the chain rule propagates partial derivatives backward from output to input weights so every parameter updates opposite the gradient: w <- w - η · (∂L/∂w). ReLU activations mitigate vanishing gradients compared to saturating sigmoid functions.`,
      order: 1,
    },
    // Web Dev
    {
      id: 'mat_web_react_1',
      courseId: 'crs_webdev',
      chapterId: 'ch_web_1',
      topicId: 'top_web_react',
      title: 'Designing Predictable React Components',
      type: 'text',
      content: `Keep components focused, lift shared state to the nearest common ancestor, derive computed values directly during render instead of duplicating state, and pass explicit callbacks rather than mutating props. Always include stable keys when rendering lists.`,
      order: 1,
    },
    {
      id: 'mat_web_rest_1',
      courseId: 'crs_webdev',
      chapterId: 'ch_web_2',
      topicId: 'top_web_rest',
      title: 'REST Conventions & Error Contracts',
      type: 'text',
      content: `Use noun-based plural endpoints (/api/courses, /api/quizzes/:id/submit), map verbs semantically (GET read, POST create, PATCH partial update, DELETE remove), validate every input payload on the server with Zod, and return consistent HTTP status codes (200, 201, 400, 401, 403, 404, 409, 500).`,
      order: 1,
    },
    {
      id: 'mat_web_sec_1',
      courseId: 'crs_webdev',
      chapterId: 'ch_web_2',
      topicId: 'top_web_sec',
      title: 'Core Security Habits for Full-Stack Apps',
      type: 'text',
      content: `Never trust client-side state for authorization, pricing, or quiz grading. Always hash passwords with salted scrypt/bcrypt, verify role permissions on every protected route, validate dynamic URLs against safe schemes, escape user content to prevent XSS, and keep API keys strictly in server-side environment variables.`,
      order: 1,
    },
  ];

  const quizzes: DatabaseSchema['quizzes'] = [
    {
      id: 'qz_cn_core',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_1',
      topicId: 'top_cn_tcpip',
      title: 'OSI Model & TCP/IP Protocols Assessment',
      description: 'Tests layered encapsulation, OSI responsibilities, TCP 3-way handshake, congestion control, and UDP trade-offs.',
      difficulty: 'Intermediate',
      durationMinutes: 10,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(25),
    },
    {
      id: 'qz_cn_routing',
      courseId: 'crs_networks',
      chapterId: 'ch_cn_2',
      topicId: 'top_cn_subnet',
      title: 'Subnetting & Routing Challenge',
      description: 'Practice CIDR block calculations, broadcast ranges, Distance Vector, and Link State routing.',
      difficulty: 'Advanced',
      durationMinutes: 12,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(18),
    },
    {
      id: 'qz_dbms_norm',
      courseId: 'crs_dbms',
      chapterId: 'ch_db_1',
      topicId: 'top_db_norm',
      title: 'Normalization & ACID Mastery Quiz',
      description: 'Evaluate your understanding of 2NF/3NF/BCNF decomposition, B+ Tree indexes, and transaction isolation.',
      difficulty: 'Intermediate',
      durationMinutes: 12,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(20),
    },
    {
      id: 'qz_os_core',
      courseId: 'crs_os',
      chapterId: 'ch_os_2',
      topicId: 'top_os_deadlock',
      title: 'Scheduling, Deadlocks & Paging Quiz',
      description: 'Covers Round Robin trade-offs, Coffman deadlock conditions, and virtual memory replacement.',
      difficulty: 'Intermediate',
      durationMinutes: 10,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(16),
    },
    {
      id: 'qz_ai_core',
      courseId: 'crs_ai',
      chapterId: 'ch_ai_2',
      topicId: 'top_ai_ml',
      title: 'Search & Machine Learning Foundations',
      description: 'Assesses A* admissibility, precision/recall metrics, overfitting control, and backpropagation.',
      difficulty: 'Advanced',
      durationMinutes: 12,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(12),
    },
    {
      id: 'qz_web_core',
      courseId: 'crs_webdev',
      chapterId: 'ch_web_2',
      topicId: 'top_web_sec',
      title: 'Full-Stack Web Engineering Check',
      description: 'Verify knowledge of React state architecture, REST APIs, and essential security safeguards.',
      difficulty: 'Beginner',
      durationMinutes: 10,
      passingPercentage: 60,
      published: true,
      isAiGenerated: false,
      createdAt: daysAgo(10),
    },
  ];

  const questions: DatabaseSchema['questions'] = [
    // qz_cn_core (4 OSI + 4 TCP/IP)
    {
      id: 'q_cn_1', quizId: 'qz_cn_core', topicId: 'top_cn_osi', conceptTag: 'OSI Model', order: 1, difficulty: 'Beginner',
      prompt: 'Which layer of the OSI model is responsible for logical addressing (IP) and routing packets across networks?',
      options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
      correctIndex: 1,
      explanation: 'The Network Layer (Layer 3) handles logical IP addressing and determines the best route for packets between different networks.',
    },
    {
      id: 'q_cn_2', quizId: 'qz_cn_core', topicId: 'top_cn_osi', conceptTag: 'OSI Model', order: 2, difficulty: 'Beginner',
      prompt: 'What is the Protocol Data Unit (PDU) at the Data Link Layer?',
      options: ['Packet', 'Segment', 'Frame', 'Bit'],
      correctIndex: 2,
      explanation: 'Layer 2 (Data Link) encapsulates packets into Frames containing source/destination MAC addresses and CRC trailers.',
    },
    {
      id: 'q_cn_3', quizId: 'qz_cn_core', topicId: 'top_cn_osi', conceptTag: 'OSI Model', order: 3, difficulty: 'Intermediate',
      prompt: 'Which OSI layer primarily handles data compression, translation, and encryption formatting?',
      options: ['Presentation Layer', 'Physical Layer', 'Transport Layer', 'Network Layer'],
      correctIndex: 0,
      explanation: 'The Presentation Layer (Layer 6) ensures data is in a readable, compressed, or encrypted format for the receiving application.',
    },
    {
      id: 'q_cn_4', quizId: 'qz_cn_core', topicId: 'top_cn_osi', conceptTag: 'OSI Model', order: 4, difficulty: 'Intermediate',
      prompt: 'When a sender transmits data down the OSI stack, what happens to the data at each layer?',
      options: ['Headers are stripped off', 'Headers are added via encapsulation', 'IP addresses are deleted', 'Packets are merged into raw bits at Layer 6'],
      correctIndex: 1,
      explanation: 'During transmission, each layer performs encapsulation by prepending its own header (and trailer at Layer 2).',
    },
    {
      id: 'q_cn_5', quizId: 'qz_cn_core', topicId: 'top_cn_tcpip', conceptTag: 'TCP/IP Protocols', order: 5, difficulty: 'Intermediate',
      prompt: 'What is the exact sequence of control flags in a standard TCP three-way handshake?',
      options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'SYN → ACK → FIN-ACK', 'FIN → ACK → SYN'],
      correctIndex: 1,
      explanation: 'TCP establishes a reliable connection using SYN from client, SYN-ACK from server, and final ACK from client.',
    },
    {
      id: 'q_cn_6', quizId: 'qz_cn_core', topicId: 'top_cn_tcpip', conceptTag: 'TCP/IP Protocols', order: 6, difficulty: 'Intermediate',
      prompt: 'During TCP Slow Start, how does the congestion window (cwnd) grow every round-trip time (RTT) when ACKs arrive normally?',
      options: ['Increases by 1 bit per RTT', 'Remains fixed until FIN', 'Doubles roughly every RTT (exponential growth)', 'Halves every RTT'],
      correctIndex: 2,
      explanation: 'In Slow Start, cwnd increases by 1 MSS per ACK, effectively doubling every RTT until reaching ssthresh.',
    },
    {
      id: 'q_cn_7', quizId: 'qz_cn_core', topicId: 'top_cn_tcpip', conceptTag: 'TCP/IP Protocols', order: 7, difficulty: 'Advanced',
      prompt: 'Which mechanism protects a slow receiver from being overwhelmed by a fast TCP sender?',
      options: ['Advertised Receive Window (rwnd) flow control', 'ARP caching', 'BGP route reflection', 'DNS TTL expiration'],
      correctIndex: 0,
      explanation: 'Flow control uses the receiver-advertised window (rwnd) so the sender never pushes more unacknowledged bytes than the receiver buffer can hold.',
    },
    {
      id: 'q_cn_8', quizId: 'qz_cn_core', topicId: 'top_cn_tcpip', conceptTag: 'TCP/IP Protocols', order: 8, difficulty: 'Beginner',
      prompt: 'Why is UDP often preferred over TCP for live voice calls and multiplayer game state updates?',
      options: ['UDP guarantees zero packet loss', 'UDP avoids handshake and retransmission latency', 'UDP encrypts payloads automatically', 'UDP uses 64-byte fixed routes'],
      correctIndex: 1,
      explanation: 'UDP is connectionless and lightweight, prioritizing low latency over guaranteed retransmission of stale packets.',
    },
    // qz_cn_routing
    {
      id: 'q_cnr_1', quizId: 'qz_cn_routing', topicId: 'top_cn_subnet', conceptTag: 'Subnetting & CIDR', order: 1, difficulty: 'Intermediate',
      prompt: 'How many usable host IPv4 addresses are available inside a /26 subnet?',
      options: ['30', '62', '126', '254'],
      correctIndex: 1,
      explanation: 'A /26 leaves 6 host bits: 2^6 = 64 total addresses minus 2 (network and broadcast) = 62 usable hosts.',
    },
    {
      id: 'q_cnr_2', quizId: 'qz_cn_routing', topicId: 'top_cn_subnet', conceptTag: 'Subnetting & CIDR', order: 2, difficulty: 'Intermediate',
      prompt: 'What is the dotted-decimal subnet mask for a /26 prefix?',
      options: ['255.255.255.128', '255.255.255.192', '255.255.255.224', '255.255.255.240'],
      correctIndex: 1,
      explanation: 'Two borrowed bits in the last octet equal 128 + 64 = 192, giving 255.255.255.192.',
    },
    {
      id: 'q_cnr_3', quizId: 'qz_cn_routing', topicId: 'top_cn_routing', conceptTag: 'Routing Algorithms', order: 3, difficulty: 'Advanced',
      prompt: 'Which graph algorithm powers Link State routing protocols such as OSPF?',
      options: ['Kruskal Minimum Spanning Tree', 'Dijkstra Shortest Path First', 'Floyd-Warshall', 'Binary Search'],
      correctIndex: 1,
      explanation: 'Each OSPF router builds a full topology map and executes Dijkstra’s algorithm to compute shortest loop-free paths.',
    },
    {
      id: 'q_cnr_4', quizId: 'qz_cn_routing', topicId: 'top_cn_routing', conceptTag: 'Routing Algorithms', order: 4, difficulty: 'Advanced',
      prompt: 'What classic instability problem affects Distance Vector protocols like RIP when a link fails?',
      options: ['Count-to-infinity problem', 'Page thrashing', 'Lost update anomaly', 'TLS downgrade'],
      correctIndex: 0,
      explanation: 'Because routers exchange only summaries with neighbors, bad routing news propagates slowly, causing count-to-infinity loops.',
    },
    // qz_dbms_norm
    {
      id: 'q_db_1', quizId: 'qz_dbms_norm', topicId: 'top_db_norm', conceptTag: 'Normalization', order: 1, difficulty: 'Intermediate',
      prompt: 'Which normal form strictly requires that for every non-trivial dependency X → Y, X must be a superkey?',
      options: ['1NF', '2NF', '3NF', 'BCNF'],
      correctIndex: 3,
      explanation: 'Boyce-Codd Normal Form (BCNF) requires every non-trivial functional dependency determinant X to be a superkey.',
    },
    {
      id: 'q_db_2', quizId: 'qz_dbms_norm', topicId: 'top_db_norm', conceptTag: 'Normalization', order: 2, difficulty: 'Intermediate',
      prompt: '2NF eliminates which specific type of functional dependency?',
      options: ['Partial dependency on a composite candidate key', 'Multivalued dependency', 'Atomic value constraint', 'Foreign key cascade'],
      correctIndex: 0,
      explanation: 'A relation in 1NF enters 2NF when no non-prime attribute depends on only a proper subset of a composite candidate key.',
    },
    {
      id: 'q_db_3', quizId: 'qz_dbms_norm', topicId: 'top_db_index', conceptTag: 'Indexing & SQL', order: 3, difficulty: 'Intermediate',
      prompt: 'Why are B+ Trees favored over standard B-Trees for relational database range queries?',
      options: ['Leaf nodes form a linked list for sequential scans', 'B+ Trees store no keys at all', 'B+ Trees allow duplicate primary keys', 'B+ Trees cannot run on SSDs'],
      correctIndex: 0,
      explanation: 'Linking all leaf nodes enables fast ordered range scans after finding the starting key in O(log n) height.',
    },
    {
      id: 'q_db_4', quizId: 'qz_dbms_norm', topicId: 'top_db_acid', conceptTag: 'ACID Transactions', order: 4, difficulty: 'Advanced',
      prompt: 'Which ACID property guarantees that committed transactions survive sudden power loss?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      correctIndex: 3,
      explanation: 'Durability ensures committed data persists reliably, typically via Write-Ahead Logging (WAL) flushed to stable storage.',
    },
    // qz_os_core
    {
      id: 'q_os_1', quizId: 'qz_os_core', topicId: 'top_os_sched', conceptTag: 'CPU Scheduling', order: 1, difficulty: 'Intermediate',
      prompt: 'What happens in Round Robin scheduling if the time quantum is made extremely small?',
      options: ['Context-switch overhead dominates CPU time', 'It behaves strictly like FCFS', 'Starvation of short processes occurs', 'Disk cache doubles in size'],
      correctIndex: 0,
      explanation: 'A tiny quantum triggers frequent context switches, wasting CPU cycles on saving and restoring registers.',
    },
    {
      id: 'q_os_2', quizId: 'qz_os_core', topicId: 'top_os_deadlock', conceptTag: 'Deadlocks', order: 2, difficulty: 'Advanced',
      prompt: 'Which of the following is NOT one of the four necessary Coffman conditions for deadlock?',
      options: ['Mutual Exclusion', 'Hold and Wait', 'Preemptive Priority', 'Circular Wait'],
      correctIndex: 2,
      explanation: 'Deadlock requires No Preemption (not preemptive priority), alongside Mutual Exclusion, Hold and Wait, and Circular Wait.',
    },
    {
      id: 'q_os_3', quizId: 'qz_os_core', topicId: 'top_os_paging', conceptTag: 'Virtual Memory', order: 3, difficulty: 'Intermediate',
      prompt: 'Which page replacement algorithm can exhibit Belady’s Anomaly (more frames leading to more page faults)?',
      options: ['LRU', 'Optimal', 'FIFO', 'Working Set'],
      correctIndex: 2,
      explanation: 'First-In First-Out (FIFO) lacks the stack property, so adding more frames can counterintuitively increase faults.',
    },
    {
      id: 'q_os_4', quizId: 'qz_os_core', topicId: 'top_os_paging', conceptTag: 'Virtual Memory', order: 4, difficulty: 'Intermediate',
      prompt: 'What hardware cache dramatically speeds up virtual-to-physical page table translations?',
      options: ['TLB (Translation Lookaside Buffer)', 'NIC Buffer', 'BIOS ROM', 'ALU Register'],
      correctIndex: 0,
      explanation: 'The TLB is a fast associative cache storing recent page-number-to-frame-number mappings.',
    },
    // qz_ai_core
    {
      id: 'q_ai_1', quizId: 'qz_ai_core', topicId: 'top_ai_search', conceptTag: 'Heuristic Search', order: 1, difficulty: 'Intermediate',
      prompt: 'What makes a heuristic function h(n) admissible in A* search?',
      options: ['It always returns a negative number', 'It never overestimates the true cost to the goal', 'It ignores path cost g(n)', 'It grows exponentially with depth'],
      correctIndex: 1,
      explanation: 'An admissible heuristic satisfies 0 ≤ h(n) ≤ h*(n), ensuring A* never skips an optimal solution path.',
    },
    {
      id: 'q_ai_2', quizId: 'qz_ai_core', topicId: 'top_ai_ml', conceptTag: 'Bias-Variance & ML', order: 2, difficulty: 'Intermediate',
      prompt: 'A classifier achieves 99% accuracy on training data but only 61% on unseen validation data. What is the diagnosis?',
      options: ['High variance (overfitting)', 'High bias (underfitting)', 'Zero noise ceiling', 'Optimal generalization'],
      correctIndex: 0,
      explanation: 'A large gap between training and validation performance indicates overfitting (high variance).',
    },
    {
      id: 'q_ai_3', quizId: 'qz_ai_core', topicId: 'top_ai_ml', conceptTag: 'Bias-Variance & ML', order: 3, difficulty: 'Intermediate',
      prompt: 'Which metric balances Precision and Recall via their harmonic mean?',
      options: ['Mean Squared Error', 'F1 Score', 'R-squared', 'Perplexity'],
      correctIndex: 1,
      explanation: 'F1 = 2 × (Precision × Recall) / (Precision + Recall), ideal when classes are imbalanced.',
    },
    {
      id: 'q_ai_4', quizId: 'qz_ai_core', topicId: 'top_ai_nn', conceptTag: 'Neural Networks', order: 4, difficulty: 'Advanced',
      prompt: 'Which calculus rule allows backpropagation to compute weight gradients through stacked neural layers?',
      options: ['Chain Rule', 'Simpson Rule', 'Bayes Theorem', 'Pigeonhole Principle'],
      correctIndex: 0,
      explanation: 'Backpropagation repeatedly applies the chain rule from the output loss backward through each layer.',
    },
    // qz_web_core
    {
      id: 'q_web_1', quizId: 'qz_web_core', topicId: 'top_web_react', conceptTag: 'React State', order: 1, difficulty: 'Beginner',
      prompt: 'In React, how should two sibling components reliably share and synchronize mutable state?',
      options: ['Mutate a global DOM attribute directly', 'Lift the state up to their nearest common parent', 'Duplicate independent useState hooks', 'Reload the window on every click'],
      correctIndex: 1,
      explanation: 'Lifting state up keeps a single source of truth flowing predictably down through props.',
    },
    {
      id: 'q_web_2', quizId: 'qz_web_core', topicId: 'top_web_rest', conceptTag: 'REST APIs', order: 2, difficulty: 'Beginner',
      prompt: 'Which HTTP status code properly indicates that a request requires valid user authentication?',
      options: ['200 OK', '304 Not Modified', '401 Unauthorized', '503 Service Unavailable'],
      correctIndex: 2,
      explanation: '401 Unauthorized signals missing or invalid authentication credentials, while 403 Forbidden indicates insufficient permissions.',
    },
    {
      id: 'q_web_3', quizId: 'qz_web_core', topicId: 'top_web_sec', conceptTag: 'Web Security', order: 3, difficulty: 'Intermediate',
      prompt: 'Where must quiz answer keys be stored and evaluated in a secure LMS architecture?',
      options: ['Hidden inside React component state', 'Base64-encoded in localStorage', 'Exclusively on the backend server', 'Inside HTML data attributes'],
      correctIndex: 2,
      explanation: 'Answer keys must stay strictly on the server so students cannot inspect network payloads or manipulate scores.',
    },
    {
      id: 'q_web_4', quizId: 'qz_web_core', topicId: 'top_web_sec', conceptTag: 'Web Security', order: 4, difficulty: 'Intermediate',
      prompt: 'Why should passwords be hashed with a per-user random salt using scrypt or bcrypt?',
      options: ['To prevent rainbow-table lookups and slow down brute-force attacks', 'To shorten database strings', 'To allow sending plaintext passwords in URLs', 'To compress HTML bundles'],
      correctIndex: 0,
      explanation: 'Salted slow key-derivation functions defeat precomputed rainbow tables and make cracking prohibitively expensive.',
    },
  ];

  const enrollments: DatabaseSchema['enrollments'] = [
    { id: 'enr_1', userId: 'usr_demo_ananya', courseId: 'crs_networks', enrolledAt: daysAgo(20) },
    { id: 'enr_2', userId: 'usr_demo_ananya', courseId: 'crs_dbms', enrolledAt: daysAgo(15) },
    { id: 'enr_3', userId: 'usr_demo_ananya', courseId: 'crs_ai', enrolledAt: daysAgo(8) },
    { id: 'enr_4', userId: 'usr_demo_rohan', courseId: 'crs_dbms', enrolledAt: daysAgo(25), completedAt: daysAgo(5) },
    { id: 'enr_5', userId: 'usr_demo_rohan', courseId: 'crs_os', enrolledAt: daysAgo(18) },
    { id: 'enr_6', userId: 'usr_demo_priya', courseId: 'crs_webdev', enrolledAt: daysAgo(14), completedAt: daysAgo(2) },
    { id: 'enr_7', userId: 'usr_demo_priya', courseId: 'crs_networks', enrolledAt: daysAgo(9) },
  ];

  const learningProgress: DatabaseSchema['learningProgress'] = [
    // Ananya completed OSI & TCP/IP in Networks, ER & Norm in DBMS
    { id: 'lp_1', userId: 'usr_demo_ananya', courseId: 'crs_networks', topicId: 'top_cn_osi', completed: true, completedAt: daysAgo(18) },
    { id: 'lp_2', userId: 'usr_demo_ananya', courseId: 'crs_networks', topicId: 'top_cn_tcpip', completed: true, completedAt: daysAgo(14) },
    { id: 'lp_3', userId: 'usr_demo_ananya', courseId: 'crs_dbms', topicId: 'top_db_er', completed: true, completedAt: daysAgo(12) },
    { id: 'lp_4', userId: 'usr_demo_ananya', courseId: 'crs_dbms', topicId: 'top_db_norm', completed: true, completedAt: daysAgo(9) },
    { id: 'lp_5', userId: 'usr_demo_ananya', courseId: 'crs_ai', topicId: 'top_ai_search', completed: true, completedAt: daysAgo(4) },
    // Rohan completed DBMS
    { id: 'lp_6', userId: 'usr_demo_rohan', courseId: 'crs_dbms', topicId: 'top_db_er', completed: true, completedAt: daysAgo(22) },
    { id: 'lp_7', userId: 'usr_demo_rohan', courseId: 'crs_dbms', topicId: 'top_db_norm', completed: true, completedAt: daysAgo(18) },
    { id: 'lp_8', userId: 'usr_demo_rohan', courseId: 'crs_dbms', topicId: 'top_db_index', completed: true, completedAt: daysAgo(12) },
    { id: 'lp_9', userId: 'usr_demo_rohan', courseId: 'crs_dbms', topicId: 'top_db_acid', completed: true, completedAt: daysAgo(5) },
    { id: 'lp_10', userId: 'usr_demo_rohan', courseId: 'crs_os', topicId: 'top_os_sched', completed: true, completedAt: daysAgo(3) },
    // Priya completed Web Dev
    { id: 'lp_11', userId: 'usr_demo_priya', courseId: 'crs_webdev', topicId: 'top_web_react', completed: true, completedAt: daysAgo(12) },
    { id: 'lp_12', userId: 'usr_demo_priya', courseId: 'crs_webdev', topicId: 'top_web_rest', completed: true, completedAt: daysAgo(7) },
    { id: 'lp_13', userId: 'usr_demo_priya', courseId: 'crs_webdev', topicId: 'top_web_sec', completed: true, completedAt: daysAgo(2) },
  ];

  const quizAttempts: DatabaseSchema['quizAttempts'] = [
    // Ananya excels in OSI Model (100%) and struggles in TCP/IP Protocols (25%) — perfect exhibition showcase!
    {
      id: 'att_1',
      userId: 'usr_demo_ananya',
      quizId: 'qz_cn_core',
      courseId: 'crs_networks',
      answers: { q_cn_1: 1, q_cn_2: 2, q_cn_3: 0, q_cn_4: 1, q_cn_5: 1, q_cn_6: 0, q_cn_7: 2, q_cn_8: 0 },
      score: 5,
      totalQuestions: 8,
      percentage: 63,
      passed: true,
      timeSpentSeconds: 342,
      topicBreakdown: [
        { conceptTag: 'OSI Model', topicId: 'top_cn_osi', correct: 4, total: 4, percentage: 100 },
        { conceptTag: 'TCP/IP Protocols', topicId: 'top_cn_tcpip', correct: 1, total: 4, percentage: 25 },
      ],
      submittedAt: daysAgo(11),
    },
    {
      id: 'att_2',
      userId: 'usr_demo_ananya',
      quizId: 'qz_dbms_norm',
      courseId: 'crs_dbms',
      answers: { q_db_1: 3, q_db_2: 0, q_db_3: 0, q_db_4: 1 },
      score: 3,
      totalQuestions: 4,
      percentage: 75,
      passed: true,
      timeSpentSeconds: 265,
      topicBreakdown: [
        { conceptTag: 'Normalization', topicId: 'top_db_norm', correct: 2, total: 2, percentage: 100 },
        { conceptTag: 'Indexing & SQL', topicId: 'top_db_index', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'ACID Transactions', topicId: 'top_db_acid', correct: 0, total: 1, percentage: 0 },
      ],
      submittedAt: daysAgo(6),
    },
    {
      id: 'att_3',
      userId: 'usr_demo_ananya',
      quizId: 'qz_ai_core',
      courseId: 'crs_ai',
      answers: { q_ai_1: 1, q_ai_2: 0, q_ai_3: 1, q_ai_4: 0 },
      score: 4,
      totalQuestions: 4,
      percentage: 100,
      passed: true,
      timeSpentSeconds: 298,
      topicBreakdown: [
        { conceptTag: 'Heuristic Search', topicId: 'top_ai_search', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'Bias-Variance & ML', topicId: 'top_ai_ml', correct: 2, total: 2, percentage: 100 },
        { conceptTag: 'Neural Networks', topicId: 'top_ai_nn', correct: 1, total: 1, percentage: 100 },
      ],
      submittedAt: daysAgo(2),
    },
    // Rohan
    {
      id: 'att_4',
      userId: 'usr_demo_rohan',
      quizId: 'qz_dbms_norm',
      courseId: 'crs_dbms',
      answers: { q_db_1: 3, q_db_2: 0, q_db_3: 0, q_db_4: 3 },
      score: 4,
      totalQuestions: 4,
      percentage: 100,
      passed: true,
      timeSpentSeconds: 210,
      topicBreakdown: [
        { conceptTag: 'Normalization', topicId: 'top_db_norm', correct: 2, total: 2, percentage: 100 },
        { conceptTag: 'Indexing & SQL', topicId: 'top_db_index', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'ACID Transactions', topicId: 'top_db_acid', correct: 1, total: 1, percentage: 100 },
      ],
      submittedAt: daysAgo(5),
    },
    {
      id: 'att_5',
      userId: 'usr_demo_rohan',
      quizId: 'qz_os_core',
      courseId: 'crs_os',
      answers: { q_os_1: 0, q_os_2: 2, q_os_3: 2, q_os_4: 1 },
      score: 3,
      totalQuestions: 4,
      percentage: 75,
      passed: true,
      timeSpentSeconds: 254,
      topicBreakdown: [
        { conceptTag: 'CPU Scheduling', topicId: 'top_os_sched', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'Deadlocks', topicId: 'top_os_deadlock', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'Virtual Memory', topicId: 'top_os_paging', correct: 1, total: 2, percentage: 50 },
      ],
      submittedAt: daysAgo(1),
    },
    // Priya
    {
      id: 'att_6',
      userId: 'usr_demo_priya',
      quizId: 'qz_web_core',
      courseId: 'crs_webdev',
      answers: { q_web_1: 1, q_web_2: 2, q_web_3: 2, q_web_4: 0 },
      score: 4,
      totalQuestions: 4,
      percentage: 100,
      passed: true,
      timeSpentSeconds: 189,
      topicBreakdown: [
        { conceptTag: 'React State', topicId: 'top_web_react', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'REST APIs', topicId: 'top_web_rest', correct: 1, total: 1, percentage: 100 },
        { conceptTag: 'Web Security', topicId: 'top_web_sec', correct: 2, total: 2, percentage: 100 },
      ],
      submittedAt: daysAgo(2),
    },
  ];

  const achievements: DatabaseSchema['achievements'] = [
    { id: 'ach_1', userId: 'usr_demo_ananya', code: 'first_enroll', title: 'First Step', description: 'Enrolled in your first adaptive course.', pointsAwarded: 25, earnedAt: daysAgo(20) },
    { id: 'ach_2', userId: 'usr_demo_ananya', code: 'quiz_ace', title: 'Perfect Score', description: 'Achieved 100% on an assessment.', pointsAwarded: 100, earnedAt: daysAgo(2) },
    { id: 'ach_3', userId: 'usr_demo_rohan', code: 'course_complete', title: 'Course Finisher', description: 'Completed every topic inside a course.', pointsAwarded: 100, earnedAt: daysAgo(5) },
    { id: 'ach_4', userId: 'usr_demo_priya', code: 'course_complete', title: 'Course Finisher', description: 'Completed every topic inside a course.', pointsAwarded: 100, earnedAt: daysAgo(2) },
  ];

  const notifications: DatabaseSchema['notifications'] = [
    {
      id: 'noti_1',
      userId: 'usr_demo_ananya',
      title: 'Revision Recommended: TCP/IP Protocols',
      message: 'You aced OSI Model (100%) but scored 25% in TCP/IP Protocols. Open the chapter to revise before retrying.',
      type: 'warning',
      read: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'noti_2',
      userId: 'usr_demo_ananya',
      title: 'Perfect Score on AI Foundations!',
      message: 'You earned +100 bonus points for scoring 100% on Search & Machine Learning Foundations.',
      type: 'success',
      read: false,
      createdAt: daysAgo(2),
    },
  ];

  return {
    users,
    courses,
    enrollments,
    chapters,
    topics,
    learningMaterials,
    quizzes,
    questions,
    quizAttempts,
    learningProgress,
    recommendations: [],
    achievements,
    notifications,
  };
}
