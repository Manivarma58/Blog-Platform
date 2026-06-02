const db = require('./db');
const bcrypt = require('bcryptjs');

async function setup() {
  console.log('Starting database setup and seeding 22+ premium articles...');

  try {
    // Enable foreign keys
    await db.run('PRAGMA foreign_keys = ON');

    // Drop existing tables to ensure a clean slate
    await db.run('DROP TABLE IF EXISTS comments');
    await db.run('DROP TABLE IF EXISTS posts');
    await db.run('DROP TABLE IF EXISTS users');
    console.log('Old tables dropped.');

    // 1. Create Users Table
    await db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Users table created.');

    // 2. Create Posts Table
    await db.run(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        cover_image TEXT,
        tags TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Posts table created.');

    // 3. Create Comments Table
    await db.run(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Comments table created.');

    // 4. Seed Initial Users
    const johnPassword = await bcrypt.hash('author123', 10);
    const janePassword = await bcrypt.hash('blogger123', 10);
    const readerPassword = await bcrypt.hash('reader123', 10);

    await db.run(`INSERT INTO users (username, email, password) VALUES (?, ?, ?)`, ['johndoe', 'john@example.com', johnPassword]);
    await db.run(`INSERT INTO users (username, email, password) VALUES (?, ?, ?)`, ['janesmith', 'jane@example.com', janePassword]);
    await db.run(`INSERT INTO users (username, email, password) VALUES (?, ?, ?)`, ['reader', 'reader@example.com', readerPassword]);

    console.log('Seeded users.');

    const john = await db.get('SELECT id FROM users WHERE username = ?', ['johndoe']);
    const jane = await db.get('SELECT id FROM users WHERE username = ?', ['janesmith']);
    const reader = await db.get('SELECT id FROM users WHERE username = ?', ['reader']);

    // 5. Seed Initial Posts (22 articles)
    const initialPosts = [
      {
        user_id: john.id,
        title: 'The Future of Web Development in 2026',
        summary: 'An in-depth look at how edge runtimes, component frameworks, AI pair programmers, and modern CSS are reshaping the web ecosystem.',
        content: `<h2>The Paradigm Shift is Here</h2>
<p>Web development has entered an era where responsiveness, server-side caching at the edge, and AI co-creation are standard. As we build interfaces that must feel immediate and interactive, the lines between backend server logic and frontend execution continue to blur.</p>
<h3>1. Edge-First Runtimes</h3>
<p>Running code closer to users is no longer optional. Deployments now target edge environments globally, providing zero-latency API responses. With frameworks compiling into highly optimized edge functions, data hydration happens seamlessly before it even hits the browser.</p>
<h3>2. The Rise of AI-Collaborative Engineering</h3>
<p>AI tools have moved beyond simple auto-complete suggestions. They now help developers architect complete layouts, write schema migrations, and generate test assertions in real-time. The developer's focus has elevated from writing boilerplate syntax to refining system architecture and designing gorgeous user flows.</p>
<h3>3. Vanilla Resurgence with Modern CSS</h3>
<p>Thanks to features like CSS Nesting, Grid, Container Queries, and HSL color manipulation, building premium layouts doesn't require massive Tailwind bundles or style-in-JS configurations. Clean vanilla stylesheets allow for extreme customization, hardware-accelerated animations, and responsive components.</p>
<p>The developer who masters these three areas will be uniquely positioned to build the next generation of digital products.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1000&auto=format&fit=crop&q=80',
        tags: 'WebDev,AI,Technology'
      },
      {
        user_id: jane.id,
        title: 'Mastering CSS Grid and Flexbox Layouts',
        summary: 'Stop guessing layout behavior. Learn the visual models, sizing options, and clean layouts to build premium interfaces.',
        content: `<h2>Mastering the Modern Layout System</h2>
<p>For years, frontend developers struggled with complex floats and table layouts. Modern CSS offers Flexbox and CSS Grid—two powerful systems designed specifically to build robust, modern layouts with absolute control.</p>
<h3>Flexbox: One-Dimensional Layouts</h3>
<p>Flexbox excels at distributing space and aligning items along a single axis (either row or column). It's ideal for navigation bars, buttons, and simple columns where element sizing is dynamic and content-driven.</p>
<h3>Grid: Two-Dimensional Control</h3>
<p>CSS Grid is a powerhouse for structured layouts. It works in both rows and columns simultaneously. With layout features like <code>grid-template-areas</code>, <code>minmax()</code>, and <code>fit-content</code>, you can build responsive dashboard views that would otherwise require hundreds of lines of media queries.</p>
<h3>The Golden Rule of CSS Layouts</h3>
<ul>
  <li>Use <strong>Flexbox</strong> when you care about the alignment of items and their sizing relative to one another.</li>
  <li>Use <strong>Grid</strong> when you want to define a structured, responsive template and place elements into slots.</li>
</ul>
<p>By nesting Flexbox elements inside a CSS Grid, you get the absolute best of both worlds. Experiment with glassmorphic borders and linear gradients to elevate your design aesthetics to a premium grade!</p>`,
        cover_image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1000&auto=format&fit=crop&q=80',
        tags: 'CSS,Design,Frontend'
      },
      {
        user_id: john.id,
        title: 'Building Scalable REST APIs with Express & SQLite',
        summary: "A developer's guide to creating robust, lightweight backends with high-performance query execution and zero-configuration databases.",
        content: `<h2>Why Express and SQLite form a Killer Stack</h2>
<p>While large applications often reach for Postgres or MongoDB, SQLite remains one of the most reliable and high-performance choices for lightweight, containerized backends, side-projects, and edge-like environments.</p>
<h3>Understanding SQLite's Strengths</h3>
<p>SQLite is a self-contained, serverless database engine. It stores data in a single file on disk, removing connection delays and server administration overhead. When wrapped in Node.js Promise structures, query operations run at local file-system speeds.</p>
<h3>Designing Your REST Endpoints</h3>
<p>In Express, maintain clean design rules by separating routers, middlewares, and database controllers. Key best practices include:</p>
<ul>
  <li><strong>Validation</strong>: Always validate payload parameters before making DB insertions.</li>
  <li><strong>Authentication Middleware</strong>: Verify JWT tokens in header request payloads and append the decrypted user identifier to the request context.</li>
  <li><strong>Standard Error Handling</strong>: Implement a global error handler middleware to intercept db constraints and return appropriate HTTP status codes (e.g., 409 for conflicts, 400 for bad parameters).</li>
</ul>
<p>Combine Express routing with SQLite's simple, file-backed storage, and you get a database setup that deploys instantly and executes in milliseconds.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=1000&auto=format&fit=crop&q=80',
        tags: 'NodeJS,Backend,SQLite'
      },
      {
        user_id: jane.id,
        title: 'A Deep Dive into React Server Components',
        summary: 'Understand the architectural differences between Client and Server Components and how they optimize web performance.',
        content: `<h2>The Era of React Server Components (RSC)</h2>
<p>React Server Components represent a paradigm shift in how we build React applications. By allowing components to render exclusively on the server, RSCs dramatically reduce the JavaScript bundle size sent to the client.</p>
<h3>Server vs. Client Components</h3>
<p>By default, in modern React frameworks, components are Server Components. They have direct access to backend data sources (databases, file systems) and do not send their implementation details to the browser.</p>
<p>Client Components, marked with the <code>"use client"</code> directive, are hydration-based and can utilize client-side interactivity like <code>useState</code> and <code>useEffect</code>.</p>
<h3>Key Benefits</h3>
<ul>
  <li>Zero impact on bundle size for static dependencies.</li>
  <li>Secure database queries directly inside the component body.</li>
  <li>Better SEO and faster First Contentful Paint (FCP).</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1000&auto=format&fit=crop&q=80',
        tags: 'React,Frontend,WebDev'
      },
      {
        user_id: john.id,
        title: 'TypeScript Advanced Types and Patterns',
        summary: 'Unlock the full power of TypeScript with generics, conditional types, mapped types, and template literal types.',
        content: `<h2>Going Beyond Basic Types</h2>
<p>TypeScript is much more than a linting tool for variables. It contains a fully functional type system capable of transforming and computing complex data structures statically.</p>
<h3>Conditional and Mapped Types</h3>
<p>Conditional types allow you to declare types that choose their path based on generic relations (e.g., <code>T extends string ? A : B</code>). Combining these with mapped types enables the creation of highly flexible utility types.</p>
<pre><code>type ReadonlyNullable&lt;T&gt; = {
  readonly [P in keyof T]: T[P] | null;
};</code></pre>
<h3>Template Literal Types</h3>
<p>Template literal types allow type definitions to manipulate strings inside type space, providing auto-complete for dynamically concatenated strings like CSS classes or API routes.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1516116211223-5c359a36298a?w=1000&auto=format&fit=crop&q=80',
        tags: 'TypeScript,Programming'
      },
      {
        user_id: jane.id,
        title: 'Optimizing SQL Queries for Large Datasets',
        summary: 'Learn indexing strategies, query execution plans, and query structuring tips to improve query speeds by 100x.',
        content: `<h2>Diagnosing Slow Database Queries</h2>
<p>A fast backend relies heavily on database efficiency. As your data grows from thousands to millions of rows, unoptimized queries will degrade user experience.</p>
<h3>1. Indexing Strategies</h3>
<p>Indexes are lookup tables that help SQLite and other SQL databases find records without doing full table scans. Always index columns used frequently in <code>WHERE</code> clauses and join keys.</p>
<h3>2. Analyzing Execution Plans</h3>
<p>Use the prefix <code>EXPLAIN QUERY PLAN</code> in front of your query to see how the engine plans to retrieve data. Look for keywords like "SCAN TABLE" (indicating slow scans) and replace them with indexed lookups.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1544383835-3da2bc66a55d?w=1000&auto=format&fit=crop&q=80',
        tags: 'Databases,SQL,Backend'
      },
      {
        user_id: john.id,
        title: 'Introduction to WebAssembly and Rust',
        summary: 'Learn how to compile high-performance Rust modules to WebAssembly and run them directly in the browser.',
        content: `<h2>Next-Gen Browser Performance</h2>
<p>WebAssembly (Wasm) allows compiled languages like Rust and C++ to execute in the browser at near-native speeds. It does not replace JavaScript, but rather acts as a co-processor for computationally heavy tasks.</p>
<h3>Why Rust?</h3>
<p>Rust is ideal for Wasm because it has no garbage collector, providing lightweight binaries and predictable execution times. It is perfect for image processing, simulations, and encryption inside the client.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1627399270231-7d36245355a9?w=1000&auto=format&fit=crop&q=80',
        tags: 'Wasm,Rust,Performance'
      },
      {
        user_id: jane.id,
        title: 'A Developer Guide to Docker and Containerization',
        summary: 'Learn Docker core concepts: images, containers, volumes, networking, and docker-compose for multi-container apps.',
        content: `<h2>Write Once, Run Anywhere</h2>
<p>Docker solves the age-old "it works on my machine" problem by packaging code, libraries, and system dependencies into portable, isolated containers.</p>
<h3>Core Concepts</h3>
<ul>
  <li><strong>Images</strong>: Blueprint of the application containing all configurations.</li>
  <li><strong>Containers</strong>: Live, running instances of an image.</li>
  <li><strong>Volumes</strong>: Persistent data storage that resides outside the container lifecycle.</li>
</ul>
<p>Using <code>docker-compose</code>, you can spin up your Node API, SQLite cache, and frontend server with a single command.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1605745341112-85968b19335b?w=1000&auto=format&fit=crop&q=80',
        tags: 'DevOps,Docker,Cloud'
      },
      {
        user_id: john.id,
        title: 'Securing Node.js REST APIs in Production',
        summary: 'Essential security measures including CORS setup, Helmet integration, rate-limiting, and JWT best practices.',
        content: `<h2>Securing the Gateway</h2>
<p>Deploying a REST API exposes it to the open web, inviting automated vulnerability scans and malicious traffic. Security should be baked into the application structure from day one.</p>
<h3>Key Security Middleware</h3>
<ul>
  <li><strong>Helmet</strong>: Automatically sets secure HTTP headers (XSS filters, referrer policy).</li>
  <li><strong>Express Rate Limit</strong>: Prevents brute force and denial of service (DoS) attacks by limiting requests per IP window.</li>
  <li><strong>CORS configuration</strong>: Explicitly allow access only from whitelisted client domains.</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=1000&auto=format&fit=crop&q=80',
        tags: 'Security,NodeJS,Backend'
      },
      {
        user_id: jane.id,
        title: 'Exploring Graph Databases and Neo4j',
        summary: 'Understand when to transition from tabular SQL databases to graph-relational structures for highly connected data.',
        content: `<h2>Relationships as First-Class Citizens</h2>
<p>While relational databases use foreign keys and JOIN tables to represent relationships, graph databases store relationships directly on nodes. This provides lightning-fast traversal speeds for social networks and recommendation systems.</p>
<h3>Cypher Query Language</h3>
<p>Instead of complex SQL joins, Neo4j uses Cypher, a visual query language based on ASCII art representing nodes and directed arrows.</p>
<pre><code>MATCH (u:User)-[:LIKES]-&gt;(p:Post) RETURN u, p</code></pre>`,
        cover_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1000&auto=format&fit=crop&q=80',
        tags: 'Databases,Graph,Backend'
      },
      {
        user_id: john.id,
        title: 'Tailwind CSS Best Practices for Component Libraries',
        summary: 'How to structure design systems, avoid class bloat, and manage dynamic class injection in Tailwind configurations.',
        content: `<h2>Writing Maintainable Tailwind CSS</h2>
<p>Tailwind CSS provides extreme agility by using utility classes. However, without solid guidelines, markup files can quickly become cluttered and unreadable.</p>
<h3>Strategies for Clean Layouts</h3>
<ul>
  <li><strong>Component Abstraction</strong>: Extract repeated patterns (like buttons or cards) into React/HTML component files rather than copying class lists.</li>
  <li><strong>Prettier Plugin Tailwind</strong>: Automatically order utility classes sequentially (layout, spacing, typography, colors).</li>
  <li><strong>Tailwind Merge</strong>: Dynamically merge class conflicts without breaks.</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1000&auto=format&fit=crop&q=80',
        tags: 'CSS,Tailwind,Design'
      },
      {
        user_id: jane.id,
        title: 'Serverless Architectures on AWS Lambda',
        summary: 'Design zero-maintenance backend architectures with API Gateway, AWS Lambda, and DynamoDB.',
        content: `<h2>The Rise of No-Ops</h2>
<p>Serverless computing allows developers to deploy code directly without provisioning or managing servers. You pay strictly for execution time, down to the millisecond.</p>
<h3>The Core Trio</h3>
<ul>
  <li><strong>API Gateway</strong>: Routes incoming HTTP requests to specific handler functions.</li>
  <li><strong>AWS Lambda</strong>: Runs stateless computing functions triggered by events.</li>
  <li><strong>DynamoDB</strong>: NoSQL key-value store offering single-digit millisecond latency.</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1000&auto=format&fit=crop&q=80',
        tags: 'Cloud,AWS,Serverless'
      },
      {
        user_id: john.id,
        title: 'State Management in React: Redux vs Context',
        summary: 'A detailed architectural comparison to help you choose the right state container for your React workspace.',
        content: `<h2>Choosing Your State Store</h2>
<p>Managing global state in React is a source of continuous architectural debate. Choosing the wrong tool can lead to excessive re-renders or unneeded file structures.</p>
<h3>React Context API</h3>
<p>Best for low-frequency updates like UI theme configurations or login state. Context does not have built-in selectors, meaning any consumer will re-render when any part of the context changes.</p>
<h3>Zustand / Redux</h3>
<p>Zustand and Redux provide selector-based subscriptions and optimized diff structures. They are ideal for high-frequency updates, transaction logs, and gaming states.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1000&auto=format&fit=crop&q=80',
        tags: 'React,Frontend,State'
      },
      {
        user_id: jane.id,
        title: 'Understanding OAuth 2.0 and OIDC Protocols',
        summary: 'Learn how modern authentication and authorization work, including authorization code flows, access tokens, and ID tokens.',
        content: `<h2>The Identity Layer of the Web</h2>
<p>OAuth 2.0 is an authorization protocol, while OpenID Connect (OIDC) is an authentication layer built directly on top of it. Together, they power "Log in with Google/GitHub" integrations.</p>
<h3>The Grant Types</h3>
<p>Modern SPAs utilize the <strong>Authorization Code Flow with PKCE</strong>. This secure flow eliminates client-secret exposure in browser source files, replacing it with a dynamically generated code verifier.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1509822929063-6b6cfc9b42f2?w=1000&auto=format&fit=crop&q=80',
        tags: 'Security,Auth,WebDev'
      },
      {
        user_id: john.id,
        title: 'CSS Container Queries: The Next Layout Frontier',
        summary: 'Shift your responsive design mindset from viewport width (media queries) to component container dimensions.',
        content: `<h2>True Component-Driven Design</h2>
<p>For a decade, developers relied on Media Queries (<code>@media</code>) to adjust layouts based on the browser viewport width. However, this model breaks down when a component needs to adapt its layout based on the sidebar width or container block size.</p>
<h3>Enter Container Queries</h3>
<p>Using <code>container-type: inline-size</code> on parent elements, you can target styles relative to container dimensions:</p>
<pre><code>@container (min-width: 400px) {
  .card-layout { display: flex; }
}</code></pre>
<p>This allows components to be truly reusable anywhere on the page without depending on global layouts.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1000&auto=format&fit=crop&q=80',
        tags: 'CSS,Design,Responsive'
      },
      {
        user_id: jane.id,
        title: 'Kubernetes for Frontend & Node.js Developers',
        summary: 'Learn the essentials of Kubernetes: Pods, Services, Deployments, and Ingress to run your applications at scale.',
        content: `<h2>Scaling Beyond Single Instances</h2>
<p>Kubernetes (K8s) is an open-source container orchestration engine. It automates deployment, scaling, and load-balancing of containerized applications.</p>
<h3>Core Resources</h3>
<ul>
  <li><strong>Pods</strong>: The smallest deployable units containing one or more Docker containers.</li>
  <li><strong>Deployments</strong>: Declares the desired state of pods (replicated numbers, rolling update logic).</li>
  <li><strong>Services</strong>: Exposes pods to internal network traffic or external requests.</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=1000&auto=format&fit=crop&q=80',
        tags: 'DevOps,K8s,Cloud'
      },
      {
        user_id: john.id,
        title: 'The Rise of Edge Databases',
        summary: 'A look at D1, Turso, and Supabase Edge databases and how they achieve low latency globally.',
        content: `<h2>Data Close to the Compute</h2>
<p>Running serverless edge functions solved latency for calculations, but data fetches still suffered if the database lived in a single cloud region. Edge databases resolve this by replicating SQLite or Postgres read replicas globally.</p>
<h3>Turso and libsql</h3>
<p>Turso leverages SQLite forks to run databases at the edge, offering micro-second query times. Combined with edge compute nodes, page loads feel immediate regardless of the user's location.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1000&auto=format&fit=crop&q=80',
        tags: 'Databases,Edge,Performance'
      },
      {
        user_id: jane.id,
        title: 'Mastering Git: Rebase vs. Merge Workflows',
        summary: 'Keep a clean commit history. Learn the precise mechanics of rebasing and fast-forward merging.',
        content: `<h2>Clean Git Architecture</h2>
<p>Collaborating on Git repositories often leads to cluttered commit histories. Choosing between Git Merge and Git Rebase affects how your commit logs appear to reviewers.</p>
<h3>Git Merge</h3>
<p>Keeps the complete, non-destructive history of branching sequences. It adds a "Merge commit" at the end of the history tree.</p>
<h3>Git Rebase</h3>
<p>Moves the base of your branch commits forward onto a target base. It rewrites history to create a linear sequence of clean commits. Use rebasing on local features before merging to main.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
        tags: 'Git,DevTools,Workflow'
      },
      {
        user_id: john.id,
        title: 'GraphQL vs REST API: A Pragmatic Comparison',
        summary: 'Determine when to leverage the schema-driven GraphQL environment or stick with traditional REST endpoints.',
        content: `<h2>Data Fetching Tradeoffs</h2>
<p>REST APIs return fixed structures per endpoint, occasionally leading to over-fetching (retrieving data you do not need) or under-fetching (making multiple HTTP requests for dependencies).</p>
<h3>GraphQL Query Flexibility</h3>
<p>GraphQL allows clients to request exactly what they need in a single round-trip. However, it adds caching complexities and authorization overhead. REST remains the standard for simple architectures and public webhook payloads.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
        tags: 'API,Backend,WebDev'
      },
      {
        user_id: jane.id,
        title: 'Web Performance Optimization: 2026 Edition',
        summary: 'Deep dive into Core Web Vitals (LCP, INP, CLS) and modern browser rendering bottlenecks.',
        content: `<h2>Speed is a Business Metric</h2>
<p>Page load speed directly impacts conversion rates. Modern optimization targets new Core Web Vitals metrics, moving beyond simple load events.</p>
<h3>Interaction to Next Paint (INP)</h3>
<p>INP measures the time from user click/keypress to when the browser actually redraws the page. High INP is usually caused by long-running synchronous JavaScript executing on the main thread.</p>
<h3>Optimization Strategies</h3>
<ul>
  <li>Yield main thread tasks using <code>scheduler.yield()</code>.</li>
  <li>Lazy load off-screen media.</li>
  <li>Optimize caching headers and pre-render critical HTML pathways.</li>
</ul>`,
        cover_image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1000&auto=format&fit=crop&q=80',
        tags: 'Performance,Frontend,SEO'
      },
      {
        user_id: john.id,
        title: 'Building Accessible Web Applications (a11y)',
        summary: 'Implement correct semantic HTML markup, ARIA properties, keyboard accessibility, and screen reader tests.',
        content: `<h2>Inclusive Web Design</h2>
<p>Web accessibility ensures that everyone, including people with visual, auditory, motor, or cognitive disabilities, can use your website.</p>
<h3>Semantic HTML & ARIA</h3>
<p>Use correct tags like <code>&lt;button&gt;</code>, <code>&lt;nav&gt;</code>, and <code>&lt;main&gt;</code>. Refrain from styling random divs as buttons, or if you must, add role="button" and handle keyboard navigation trigger listeners explicitly.</p>`,
        cover_image: 'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?w=1000&auto=format&fit=crop&q=80',
        tags: 'Accessibility,Frontend,Design'
      },
      {
        user_id: jane.id,
        title: 'Introduction to CI/CD Automation Pipelines',
        summary: 'Automate build runs, test suites, vulnerability checks, and container deployments using modern actions.',
        content: `<h2>Continuous Integration & Deployment</h2>
<p>CI/CD pipelines automate the tedious work of building, testing, and deploying updates. It removes manual deployment steps, reducing errors.</p>
<h3>Pipeline Stages</h3>
<ol>
  <li><strong>Lint & Format</strong>: Run checks to ensure style guidelines are met.</li>
  <li><strong>Test</strong>: Run unit and integration tests automatically on code push.</li>
  <li><strong>Build & Release</strong>: Build assets, compile containers, and push to cloud registry.</li>
</ol>`,
        cover_image: 'https://images.unsplash.com/photo-1618401471353-b98aedd07871?w=1000&auto=format&fit=crop&q=80',
        tags: 'DevOps,Workflow,Automation'
      }
    ];

    for (const p of initialPosts) {
      await db.run(`
        INSERT INTO posts (user_id, title, summary, content, cover_image, tags)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [p.user_id, p.title, p.summary, p.content, p.cover_image, p.tags]);
    }
    console.log('Seeded 22 blog posts.');

    // Retrieve post IDs to attach some comments
    const post1 = await db.get('SELECT id FROM posts WHERE title LIKE ?', ['%Future%']);
    const post2 = await db.get('SELECT id FROM posts WHERE title LIKE ?', ['%CSS Grid%']);

    // Seed Comments
    const initialComments = [
      {
        post_id: post1.id,
        user_id: jane.id,
        content: 'Excellent summary, John! I totally agree that AI pair programming is shifting our focus towards high-level architectural design and styling details.'
      },
      {
        post_id: post1.id,
        user_id: reader.id,
        content: 'This got me really excited about 2026! Can you write more about edge runtimes and cold start optimizations in your next post?'
      },
      {
        post_id: post2.id,
        user_id: john.id,
        content: 'CSS Grid template areas changed my life. Excellent breakdown, Jane! I like pairing it with custom HSL transitions.'
      }
    ];

    for (const c of initialComments) {
      await db.run(`
        INSERT INTO comments (post_id, user_id, content)
        VALUES (?, ?, ?)
      `, [c.post_id, c.user_id, c.content]);
    }
    console.log('Seeded comments.');

    console.log('Database setup completed successfully.');
  } catch (error) {
    console.error('Database setup failed:', error);
  } finally {
    await db.close();
  }
}

setup();
