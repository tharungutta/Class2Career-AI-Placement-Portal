INSERT INTO skills (id, name, category, description, created_at) VALUES
(1, 'Java', 'Backend', 'Core Java 17 syntax, collections, streams, concurrency, and OOP design.', CURRENT_TIMESTAMP(6)),
(2, 'Spring Boot', 'Backend', 'Building REST APIs, dependency injection, Spring Security, and JPA services.', CURRENT_TIMESTAMP(6)),
(3, 'MySQL', 'Database', 'Relational schema design, SQL joins, indexing, constraints, and transactions.', CURRENT_TIMESTAMP(6)),
(4, 'Git', 'Tooling', 'Branching, rebasing, pull requests, and collaborative version control workflows.', CURRENT_TIMESTAMP(6)),
(5, 'React', 'Frontend', 'Component architecture, hooks, state management, and accessible UI patterns.', CURRENT_TIMESTAMP(6)),
(6, 'TypeScript', 'Frontend', 'Static typing, interfaces, generics, and strict frontend API contracts.', CURRENT_TIMESTAMP(6)),
(7, 'REST APIs', 'Backend', 'Resource modeling, HTTP semantics, status codes, pagination, and validation.', CURRENT_TIMESTAMP(6)),
(8, 'Docker', 'DevOps', 'Containerizing services, multi-stage builds, and local compose environments.', CURRENT_TIMESTAMP(6)),
(9, 'Python', 'Backend', 'Scripting, data processing, automation, and web backend foundations.', CURRENT_TIMESTAMP(6)),
(10, 'Data Structures & Algorithms', 'Fundamentals', 'Problem solving with trees, graphs, hashing, and complexity analysis.', CURRENT_TIMESTAMP(6)),
(11, 'Hibernate & JPA', 'Backend', 'Entity mapping, fetch strategies, transactions, and query optimization.', CURRENT_TIMESTAMP(6)),
(12, 'JUnit 5', 'Testing', 'Unit and integration testing, assertions, mocking, and test coverage.', CURRENT_TIMESTAMP(6)),
(13, 'Tailwind CSS', 'Frontend', 'Utility-first styling, responsive layouts, and consistent design tokens.', CURRENT_TIMESTAMP(6)),
(14, 'Linux', 'DevOps', 'Shell scripting, process diagnostics, permissions, and server administration.', CURRENT_TIMESTAMP(6)),
(15, 'Kubernetes', 'DevOps', 'Container orchestration, deployments, services, and health probes.', CURRENT_TIMESTAMP(6)),
(16, 'System Design', 'Fundamentals', 'Caching, load balancing, database scaling, and service boundaries.', CURRENT_TIMESTAMP(6)),
(17, 'CI/CD', 'DevOps', 'Automated build, test, and deployment pipelines with GitHub Actions.', CURRENT_TIMESTAMP(6)),
(18, 'SQL Optimization', 'Database', 'Execution plans, composite indexes, and eliminating N+1 query patterns.', CURRENT_TIMESTAMP(6));

INSERT INTO learning_resources (skill_id, title, provider, resource_url, resource_type, practice_task, estimated_minutes, display_order) VALUES
(1, 'Modern Java 17 Language & Streams', 'Dev.java', 'https://dev.java/learn/', 'DOCUMENTATION', 'Build a CLI contact manager using Java records, streams, and Optional without mutable static state.', 45, 1),
(1, 'Effective Collections & Concurrency Drills', 'Oracle Java Tutorials', 'https://docs.oracle.com/javase/tutorial/collections/', 'EXERCISE', 'Refactor a nested-loop lookup into a Map-grouped summary and write 3 edge-case unit tests.', 35, 2),

(2, 'Spring Boot 3 REST & Validation Guide', 'Spring.io', 'https://spring.io/guides/gs/rest-service', 'GUIDE', 'Create a Spring Boot controller with Bean Validation DTOs, a @Service layer, and a GlobalExceptionHandler.', 50, 1),
(2, 'Spring Security & JPA Transaction Essentials', 'Spring Academy', 'https://spring.io/guides/gs/securing-web', 'COURSE', 'Configure role-based endpoint rules and verify a @Transactional service rolls back on runtime errors.', 60, 2),

(3, 'MySQL 8.0 Schema, Constraints & Joins', 'MySQL Docs', 'https://dev.mysql.com/doc/refman/8.0/en/tutorial.html', 'DOCUMENTATION', 'Design a 3-table schema with foreign keys and a composite unique constraint, then write a LEFT JOIN report.', 40, 1),
(3, 'Indexing & Query Execution Basics', 'Use The Index, Luke', 'https://use-the-index-luke.com/', 'ARTICLE', 'Run EXPLAIN on a filtered query, add a targeted index, and compare examined rows before and after.', 30, 2),

(4, 'Pro Git Branching & Rebasing Lab', 'Git SCM', 'https://git-scm.com/book/en/v2', 'GUIDE', 'Create a feature branch, make two clean atomic commits, rebase onto main, and resolve a simulated conflict.', 30, 1),
(4, 'Learn Git Branching Interactive Drills', 'Learn Git Branching', 'https://learngitbranching.js.org/', 'EXERCISE', 'Complete the main ramping-up and cherry-pick levels to practice clean commit histories.', 25, 2),

(5, 'React Thinking in Components & State', 'React.dev', 'https://react.dev/learn/thinking-in-react', 'GUIDE', 'Build a filterable job list component with lifted filter state, empty states, and keyboard-accessible controls.', 45, 1),
(5, 'React Effects & Async Data Fetching', 'React.dev', 'https://react.dev/learn/synchronizing-with-effects', 'DOCUMENTATION', 'Implement an AbortController-safe fetch hook that renders loading, error retry, and populated views.', 40, 2),

(6, 'TypeScript for JavaScript & Java Engineers', 'TypeScript Lang', 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html', 'DOCUMENTATION', 'Type an API client and discriminated union response state so invalid property access fails tsc.', 35, 1),
(6, 'TypeScript Generics & Utility Types', 'TypeScript Handbook', 'https://www.typescriptlang.org/docs/handbook/2/generics.html', 'EXERCISE', 'Write a reusable typed PaginatedResult<T> helper and convert a form validator to strict types.', 30, 2),

(7, 'RESTful API Design & HTTP Semantics', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', 'GUIDE', 'Map CRUD and state-transition actions to proper HTTP verbs and return 201, 400, 403, 404, and 409 responses.', 30, 1),
(7, 'OpenAPI Contract & Validation Checklist', 'Swagger Guide', 'https://swagger.io/docs/specification/about/', 'ARTICLE', 'Document request/response schemas and error payloads for 4 core endpoints before writing controllers.', 25, 2),

(8, 'Docker Getting Started & Compose', 'Docker Docs', 'https://docs.docker.com/get-started/', 'GUIDE', 'Write a docker-compose.yml with a MySQL 8.0 healthcheck and verify a clean cold start.', 45, 1),
(8, 'Multi-Stage Java & Node Dockerfiles', 'Docker Docs', 'https://docs.docker.com/build/building/multi-stage/', 'EXERCISE', 'Build a multi-stage Dockerfile that compiles a JAR and runs it on a slim JRE image.', 40, 2),

(9, 'Python Data Structures & Scripting', 'Python.org', 'https://docs.python.org/3/tutorial/', 'DOCUMENTATION', 'Write a Python script that parses a CSV of applications and outputs grouped status counts.', 40, 1),
(10, 'NeetCode Core Algorithms Roadmap', 'NeetCode', 'https://neetcode.io/roadmap', 'EXERCISE', 'Solve two hash-map problems and two BFS/DFS graph traversal problems with written complexity notes.', 60, 1),
(11, 'JPA Entity Relationships & Fetch Tuning', 'Baeldung', 'https://www.baeldung.com/hibernate-one-to-many', 'GUIDE', 'Identify an N+1 query in a repository call and resolve it using @EntityGraph or JOIN FETCH.', 40, 1),
(12, 'JUnit 5 & Spring Boot MockMvc Testing', 'JUnit 5 User Guide', 'https://junit.org/junit5/docs/current/user-guide/', 'DOCUMENTATION', 'Write integration tests verifying 201 creation, 403 cross-owner rejection, and 409 duplicate detection.', 45, 1),
(13, 'Tailwind CSS Layout, Grid & Accessibility', 'Tailwind Docs', 'https://tailwindcss.com/docs/responsive-design', 'GUIDE', 'Build a responsive sidebar shell and data table using 4px spacing tokens and visible focus rings.', 35, 1),
(14, 'Linux Command Line & Process Inspection', 'Linux Journey', 'https://linuxjourney.com/', 'GUIDE', 'Practice inspecting listening ports, tailing service logs, and configuring executable shell scripts.', 30, 1),
(15, 'Kubernetes Pods, Services & Deployments', 'Kubernetes.io', 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', 'DOCUMENTATION', 'Define a Deployment manifest with liveness and readiness HTTP probes for a Spring Boot service.', 45, 1),
(16, 'System Design Primer: Scaling & Caching', 'System Design Primer', 'https://github.com/donnemartin/system-design-primer', 'ARTICLE', 'Draft an architecture note covering read replicas, cache invalidation, and rate limiting for a job portal.', 50, 1),
(17, 'GitHub Actions CI/CD for Java & Vite', 'GitHub Docs', 'https://docs.github.com/en/actions', 'GUIDE', 'Configure a workflow that runs Maven tests, TypeScript check, and Vite build on every pull request.', 35, 1),
(18, 'SQL Indexing & Slow Query Diagnostics', 'MySQL Performance', 'https://dev.mysql.com/doc/refman/8.0/en/optimization-indexes.html', 'GUIDE', 'Benchmark a filter query with 10,000 rows and tune composite indexes to remove full table scans.', 40, 1);
