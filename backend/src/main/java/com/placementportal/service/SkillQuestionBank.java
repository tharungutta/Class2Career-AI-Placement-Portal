package com.placementportal.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class SkillQuestionBank {

    public record QuestionDef(String prompt, List<String> options, int correctIndex, String topic, String explanation) {}
    public record KeyedQuestion(String key, QuestionDef def) {}

    private static final Map<String, List<QuestionDef>> BY_SKILL_NAME = Map.ofEntries(
        Map.entry("java", javaQuestions()),
        Map.entry("spring boot", springBootQuestions()),
        Map.entry("mysql", mysqlQuestions()),
        Map.entry("git", gitQuestions()),
        Map.entry("react", reactQuestions()),
        Map.entry("typescript", typeScriptQuestions()),
        Map.entry("rest apis", restApiQuestions()),
        Map.entry("docker", dockerQuestions()),
        Map.entry("python", pythonQuestions()),
        Map.entry("data structures & algorithms", dsaQuestions()),
        Map.entry("hibernate & jpa", hibernateQuestions()),
        Map.entry("junit 5", junitQuestions()),
        Map.entry("tailwind css", tailwindQuestions()),
        Map.entry("linux", linuxQuestions()),
        Map.entry("kubernetes", kubernetesQuestions()),
        Map.entry("system design", systemDesignQuestions()),
        Map.entry("ci/cd", cicdQuestions()),
        Map.entry("sql optimization", sqlOptimizationQuestions())
    );

    private static final Map<String, List<QuestionDef>> EXTRA_BY_SKILL_NAME = mergeExtraCatalogs();

    private SkillQuestionBank() {}

    private static Map<String, List<QuestionDef>> mergeExtraCatalogs() {
        var combined = new java.util.HashMap<String, List<QuestionDef>>();
        combined.putAll(SkillQuestionCatalogBackend.extraQuestions());
        combined.putAll(SkillQuestionCatalogFrontendData.extraQuestions());
        combined.putAll(SkillQuestionCatalogInfra.extraQuestions());
        return Map.copyOf(combined);
    }

    public static List<QuestionDef> getQuestionsForSkill(String skillName) {
        String key = skillName == null ? "java" : skillName.trim().toLowerCase(Locale.ROOT);
        List<QuestionDef> base = BY_SKILL_NAME.getOrDefault(
            key,
            genericEngineeringQuestions(skillName == null ? "Engineering" : skillName)
        );
        List<QuestionDef> extra = EXTRA_BY_SKILL_NAME.getOrDefault(key, List.of());
        List<QuestionDef> combined = new ArrayList<>(base.size() + extra.size());
        combined.addAll(base);
        combined.addAll(extra);
        return rebalanceOptions(combined, key);
    }

    public static List<KeyedQuestion> getKeyedPoolForSkill(String skillName) {
        String slug = toSlug(skillName);
        List<QuestionDef> fullPool = getQuestionsForSkill(skillName);
        List<KeyedQuestion> keyed = new ArrayList<>(fullPool.size());
        for (int i = 0; i < fullPool.size(); i++) {
            keyed.add(new KeyedQuestion(slug + "-" + String.format("%02d", i + 1), fullPool.get(i)));
        }
        return List.copyOf(keyed);
    }

    public static List<KeyedQuestion> selectQuestionsForStudent(
        String skillName,
        Set<String> previousAttemptKeys,
        Set<String> allSeenKeys,
        int count,
        Random rng
    ) {
        List<KeyedQuestion> fullPool = getKeyedPoolForSkill(skillName);
        List<KeyedQuestion> unseen = new ArrayList<>();
        List<KeyedQuestion> seenOlderThanLast = new ArrayList<>();
        List<KeyedQuestion> lastAttempt = new ArrayList<>();

        for (KeyedQuestion kq : fullPool) {
            if (!allSeenKeys.contains(kq.key())) {
                unseen.add(kq);
            } else if (!previousAttemptKeys.contains(kq.key())) {
                seenOlderThanLast.add(kq);
            } else {
                lastAttempt.add(kq);
            }
        }

        Collections.shuffle(unseen, rng);
        Collections.shuffle(seenOlderThanLast, rng);
        Collections.shuffle(lastAttempt, rng);

        List<KeyedQuestion> orderedCandidates = new ArrayList<>(fullPool.size());
        orderedCandidates.addAll(unseen);
        orderedCandidates.addAll(seenOlderThanLast);
        orderedCandidates.addAll(lastAttempt);

        int limit = Math.min(count, orderedCandidates.size());
        List<KeyedQuestion> selected = new ArrayList<>(limit);
        for (int i = 0; i < limit; i++) {
            KeyedQuestion base = orderedCandidates.get(i);
            selected.add(new KeyedQuestion(base.key(), shuffleSingleQuestionOptions(base.def(), rng)));
        }
        return List.copyOf(selected);
    }

    private static QuestionDef shuffleSingleQuestionOptions(QuestionDef orig, Random rng) {
        String correctOption = orig.options().get(orig.correctIndex());
        List<String> shuffledOptions = new ArrayList<>(orig.options());
        Collections.shuffle(shuffledOptions, rng);
        int newCorrectIndex = shuffledOptions.indexOf(correctOption);
        return new QuestionDef(orig.prompt(), List.copyOf(shuffledOptions), newCorrectIndex, orig.topic(), orig.explanation());
    }

    private static String toSlug(String skillName) {
        String raw = skillName == null ? "skill" : skillName.trim().toLowerCase(Locale.ROOT);
        String slug = raw.replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return slug.isEmpty() ? "skill" : slug;
    }

    /**
     * Deterministically distributes correct options evenly across A/B/C/D (indices 0..3)
     * so base pools never bias toward a single letter.
     */
    private static List<QuestionDef> rebalanceOptions(List<QuestionDef> raw, String seedKey) {
        long seed = 0x517cc1b727220a95L;
        for (int i = 0; i < seedKey.length(); i++) {
            seed = seed * 31 + seedKey.charAt(i);
        }
        Random rng = new Random(seed);

        List<Integer> targetIndices = new ArrayList<>(raw.size());
        for (int i = 0; i < raw.size(); i++) {
            targetIndices.add(i % 4);
        }
        Collections.shuffle(targetIndices, rng);

        List<QuestionDef> balanced = new ArrayList<>(raw.size());
        for (int i = 0; i < raw.size(); i++) {
            QuestionDef orig = raw.get(i);
            String correctOption = orig.options().get(orig.correctIndex());
            List<String> distractors = new ArrayList<>(3);
            for (int j = 0; j < orig.options().size(); j++) {
                if (j != orig.correctIndex()) {
                    distractors.add(orig.options().get(j));
                }
            }
            Collections.shuffle(distractors, rng);

            int target = targetIndices.get(i);
            List<String> reordered = new ArrayList<>(4);
            int dIdx = 0;
            for (int slot = 0; slot < 4; slot++) {
                reordered.add(slot == target ? correctOption : distractors.get(dIdx++));
            }
            balanced.add(new QuestionDef(orig.prompt(), List.copyOf(reordered), target, orig.topic(), orig.explanation()));
        }
        return List.copyOf(balanced);
    }

    static QuestionDef q(String prompt, String a, String b, String c, String d, int correctIndex, String topic, String explanation) {
        return new QuestionDef(prompt, List.of(a, b, c, d), correctIndex, topic, explanation);
    }

    private static List<QuestionDef> javaQuestions() {
        return List.of(
            q("Which Java 17 feature lets a class hierarchy explicitly list which subclasses may extend it?",
                "sealed classes", "var inference", "default interface methods", "diamond operator", 0,
                "Java 17", "Sealed classes use the 'sealed' and 'permits' keywords to restrict inheritance."),
            q("What is guaranteed about a Java 'record' type declared as 'record Point(int x, int y) {}'?",
                "Fields are mutable with generated setters", "It is implicitly final and generates canonical constructor, equals, hashCode, and toString",
                "It can extend abstract classes", "It disables pattern matching", 1,
                "Records", "Java records are immutable, implicitly final data carriers with auto-generated accessors and Object methods."),
            q("Which Stream operation is terminal rather than intermediate?",
                "filter()", "map()", "flatMap()", "collect()", 3,
                "Streams", "filter, map, and flatMap return a Stream lazily; collect() triggers evaluation and produces a result."),
            q("When should you prefer HashMap over TreeMap in Java?",
                "When keys must stay sorted in natural order", "When you need O(1) average lookup and ordering does not matter",
                "When thread synchronization on every call is mandatory", "When null keys are forbidden at compile time", 1,
                "Collections", "HashMap offers O(1) average get/put, whereas TreeMap maintains sorted keys in O(log n)."),
            q("Why does Optional exist in modern Java APIs?",
                "To replace arrays inside tight loops", "To explicitly represent a potentially absent return value instead of returning null silently",
                "To make fields serializable over HTTP", "To synchronize shared threads", 1,
                "Null Safety", "Optional signals callers that a value may be absent and encourages explicit handling."),
            q("Which statement accurately describes equals() and hashCode() in Java?",
                "Two unequal objects must have different hashCodes", "Two equal objects (a.equals(b) == true) must return the same hashCode()",
                "hashCode() is only used by ArrayList", "Overriding equals() automatically updates hashCode()", 1,
                "Object Contract", "If a.equals(b) is true, a.hashCode() == b.hashCode() is mandatory for HashMap and HashSet correctness."),
            q("What does 'try-with-resources' guarantee when an AutoCloseable stream is opened?",
                "Retries on IOException automatically", "Automatically invokes close() when leaving the try block cleanly or via exception",
                "Runs the block on a virtual thread", "Converts checked exceptions to RuntimeException", 1,
                "Resource Safety", "try-with-resources closes declared AutoCloseable resources deterministically."),
            q("Which collection preserves insertion order with O(1) random access by index?",
                "LinkedHashSet", "ArrayList", "PriorityQueue", "HashSet", 1,
                "Collections", "ArrayList is backed by a resizable array supporting O(1) indexed access."),
            q("What is the purpose of CompletableFuture in concurrent Java code?",
                "To pause the JVM garbage collector", "To compose non-blocking asynchronous stages and combine results cleanly",
                "To serialize bytecode to JSON", "To inspect classloader paths at runtime", 1,
                "Concurrency", "CompletableFuture enables chaining async computations with thenApply, thenCompose, and allOf."),
            q("Which keyword prevents visibility issues across threads by flushing reads/writes directly to main memory?",
                "transient", "volatile", "native", "strictfp", 1,
                "Memory Model", "volatile guarantees happens-before visibility across threads, though compound increments still need Atomic classes or locks.")
        );
    }

    private static List<QuestionDef> springBootQuestions() {
        return List.of(
            q("Which annotation marks a class as both a Spring MVC handler and serializes return objects directly as JSON/HTTP body?",
                "@Controller", "@RestController", "@ComponentScan", "@ConfigurationProperties", 1,
                "Web MVC", "@RestController combines @Controller and @ResponseBody."),
            q("Why is constructor injection recommended over field @Autowired injection in Spring Boot services?",
                "It allows circular dependencies without error", "It supports final immutable fields, clearer dependencies, and easy plain-JUnit testing",
                "It bypasses the Spring IoC container", "It disables proxy creation", 1,
                "Dependency Injection", "Constructor injection ensures dependencies are explicit, immutable, and testable outside Spring."),
            q("What happens by default inside a Spring @Transactional method when an unchecked RuntimeException is thrown?",
                "Transaction commits partial writes", "Spring rolls back the transaction",
                "Hibernate flushes and ignores the exception", "Only read queries are rolled back", 1,
                "Transactions", "By default, @Transactional rolls back on unchecked exceptions (RuntimeException and Error)."),
            q("Which annotation triggers Jakarta Bean Validation on a @RequestBody DTO parameter?",
                "@ValidatedBody", "@Valid", "@AssertTrue", "@ModelAttributeOnly", 1,
                "Validation", "@Valid (or @Validated) instructs Spring MVC to validate constraints like @NotBlank and @Min before invoking the handler."),
            q("Where should global REST error handling (translating exceptions to clean HTTP JSON errors) live?",
                "@RestControllerAdvice", "@EnableAutoConfiguration", "@SpringBootTest", "@Repository", 0,
                "Error Handling", "@RestControllerAdvice with @ExceptionHandler centralizes API error responses cleanly."),
            q("What does Spring Boot Starter Parent + auto-configuration primarily automate?",
                "Generating frontend React code", "Aligning compatible library versions and wiring sensible default beans based on classpath/properties",
                "Replacing SQL databases with flat files", "Compiling Java directly to WebAssembly", 1,
                "Auto-Config", "Spring Boot curates tested dependency versions and configures beans conditionally via @Conditional* annotations."),
            q("In Spring Security 6, how are stateless JWT APIs typically configured?",
                "SessionCreationPolicy.ALWAYS with formLogin", "SessionCreationPolicy.STATELESS with a custom OncePerRequestFilter validating tokens",
                "Disabling HTTPS in production", "Storing raw passwords in Session attributes", 1,
                "Security", "Stateless JWT filters authenticate each request into SecurityContextHolder without server HTTP sessions."),
            q("Which Spring Data JPA repository method cleanly derives a query finding users by email ignoring case?",
                "selectEmail(String e)", "findByEmailIgnoreCase(String email)", "getOneByField(String email)", "searchText(String email)", 1,
                "Spring Data JPA", "Spring Data derives JPQL queries from method names like findByEmailIgnoreCase."),
            q("How does Spring Boot pick up profile-specific overrides cleanly alongside application.yml?",
                "application-{profile}.yml activated via spring.profiles.active", "Creating a second pom.xml",
                "Renaming Main.java", "Editing JDK cacerts", 0,
                "Configuration", "Profile-specific files like application-demo.yml override base properties when that profile is active."),
            q("What HTTP status code does ResponseEntity.status(HttpStatus.CREATED) return on successful resource creation?",
                "200", "201", "204", "409", 1,
                "HTTP Semantics", "201 Created signals that a new resource was created by the POST request.")
        );
    }

    private static List<QuestionDef> mysqlQuestions() {
        return List.of(
            q("Which constraint guarantees a column value matches an existing primary/unique key in another table?",
                "CHECK", "FOREIGN KEY", "DEFAULT", "AUTO_INCREMENT", 1,
                "Integrity", "FOREIGN KEY enforces referential integrity between child and parent tables."),
            q("What does a LEFT JOIN between table A and table B return?",
                "Only rows matching in both A and B", "All rows from A plus matching rows from B (NULL for B columns when unmatched)",
                "Cartesian product of A and B", "Only unmatched rows from B", 1,
                "Joins", "LEFT JOIN preserves every row from the left table even if no matching row exists in the right table."),
            q("Why should passwords never be stored in plaintext in a MySQL VARCHAR column?",
                "MySQL cannot index long strings", "Database leaks would expose reusable user credentials; use salted one-way hashes like BCrypt",
                "VARCHAR trims trailing spaces", "UTF-8 corrupts ASCII letters", 1,
                "Security", "One-way adaptive hashes like BCrypt protect credentials even if database backups leak."),
            q("Which isolation level is InnoDB's default in MySQL 8.0?",
                "READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE", 2,
                "Transactions", "InnoDB defaults to REPEATABLE READ using MVCC snapshots."),
            q("When is a composite index (col_a, col_b) usable by MySQL without scanning every row?",
                "Only when filtering strictly on col_b alone", "When queries filter on col_a or (col_a AND col_b) following the leftmost prefix rule",
                "Only inside DELETE statements", "Never on VARCHAR columns", 1,
                "Indexing", "B-Tree composite indexes follow the leftmost prefix principle."),
            q("What is the difference between WHERE and HAVING in SQL?",
                "WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY",
                "HAVING runs before FROM", "WHERE works only on numbers", "They are identical", 0,
                "Aggregation", "WHERE filters pre-aggregation rows; HAVING applies conditions to GROUP BY aggregates like COUNT(*) > 1."),
            q("Which data type should store exact monetary or CGPA values like 9.45 without binary rounding error?",
                "FLOAT", "DOUBLE", "DECIMAL(4,2)", "BOOLEAN", 2,
                "Data Types", "DECIMAL stores exact base-10 fixed-point digits, avoiding floating-point precision drift."),
            q("What does ON DELETE CASCADE on a foreign key do when a parent row is deleted?",
                "Blocks deletion forever", "Automatically deletes referencing child rows in the same transaction",
                "Sets primary key to 0", "Truncates the parent table", 1,
                "Constraints", "ON DELETE CASCADE automatically removes dependent child records when the parent is deleted."),
            q("Which command shows the optimizer execution plan for a SELECT statement without modifying data?",
                "DESCRIBE TABLE", "EXPLAIN", "FLUSH PRIVILEGES", "ANALYZE TRIGGER", 1,
                "Query Plans", "EXPLAIN reveals join order, chosen indexes, and estimated examined rows."),
            q("Why use a UNIQUE constraint on (student_id, posting_id) in an applications table?",
                "To speed up LIKE '%text%' searches", "To prevent duplicate applications for the same posting even under concurrent requests",
                "To enforce alphabetic sorting", "To auto-populate timestamps", 1,
                "Schema Design", "Database unique constraints prevent race-condition duplicates atomically.")
        );
    }

    private static List<QuestionDef> gitQuestions() {
        return List.of(
            q("What does 'git status' inspect?",
                "Remote GitHub pull request reviews", "Untracked, modified, and staged changes in the working tree and index",
                "MySQL schema migrations", "Only committed tags", 1,
                "Basics", "git status reports the current branch and state of working tree vs staging area."),
            q("What is the difference between 'git fetch' and 'git pull'?",
                "git fetch downloads remote updates without merging; git pull fetches and immediately merges/rebases into the current branch",
                "git pull deletes local branches", "git fetch pushes commits", "There is no difference", 0,
                "Remotes", "git fetch safely updates remote-tracking refs without altering your checked-out branch."),
            q("What does 'git rebase main' on a feature branch do?",
                "Deletes commit history permanently", "Replays your feature commits cleanly on top of the latest main tip",
                "Creates a merge bubble commit automatically", "Reverts all files to main", 1,
                "Branching", "Rebasing re-applies feature commits sequentially on a new base for a linear history."),
            q("Which command stages only specific modified lines interactively rather than whole files?",
                "git add -p", "git commit -a", "git reset --hard", "git clean -fd", 0,
                "Staging", "git add -p walks through hunks interactively so commits stay cohesive."),
            q("How does 'git revert <commit>' safely undo a commit already pushed to a shared main branch?",
                "It rewrites shared history with force push", "It creates a brand-new commit containing the inverse changes without altering earlier history",
                "It clears the .git directory", "It deletes the remote branch", 1,
                "Undoing", "git revert preserves shared history while cleanly reversing a faulty commit."),
            q("What is stored in '.gitignore'?",
                "Secret production passwords", "Patterns of build artifacts, logs, node_modules, and local .env files Git should not track",
                "Pull request reviewers", "Java compiler flags", 1,
                "Hygiene", ".gitignore stops generated artifacts and local secrets from being committed."),
            q("Why should you avoid 'git push --force' on shared branches and prefer '--force-with-lease' when rewriting a private PR branch?",
                "--force-with-lease aborts if someone else pushed newer commits you haven't seen", "--force encrypts commits",
                "--force-with-lease merges main automatically", "--force skips hooks permanently", 0,
                "Safety", "--force-with-lease prevents accidentally overwriting teammates' pushed work."),
            q("Which command temporarily shelves uncommitted working edits so you can switch branches cleanly?",
                "git stash", "git cherry-pick", "git tag", "git bisect", 0,
                "Workflows", "git stash saves dirty tracked changes onto a stack and restores a clean working directory."),
            q("What does 'git cherry-pick <sha>' accomplish?",
                "Applies the changes from one specific commit onto the current branch", "Deletes tags from remote",
                "Merges all open branches", "Generates release notes", 0,
                "History", "cherry-pick copies a targeted commit from another branch onto HEAD."),
            q("What is 'git bisect' used for?",
                "Formatting code before commit", "Binary searching commit history to pinpoint which commit introduced a regression",
                "Splitting a repository in two", "Compressing PNG assets", 1,
                "Debugging", "git bisect uses binary search over good/bad commits to isolate bugs in O(log n) steps.")
        );
    }

    private static List<QuestionDef> reactQuestions() {
        return List.of(
            q("Why must list items rendered with Array.map() in React carry a stable, unique 'key' prop?",
                "To apply CSS Grid automatically", "So React's reconciliation identifies moved, added, or removed items without mixing up component state",
                "To convert JSX into SQL", "To skip virtual DOM diffing completely", 1,
                "Rendering", "Stable keys let React preserve item identity and DOM/state across list updates."),
            q("What happens if you mutate a state array in-place (items.push(x); setItems(items)) instead of passing a new array?",
                "React double-renders automatically", "React compares references with Object.is(), sees the same reference, and skips re-rendering",
                "TypeScript deletes the array", "Browser reloads the page", 1,
                "State", "Immutable updates create a new reference so React detects state change reliably."),
            q("When should a cleanup function be returned from useEffect?",
                "Never in TypeScript", "To cancel subscriptions, timers, event listeners, or AbortControllers when dependencies change or the component unmounts",
                "To force synchronous rendering", "To read localStorage twice", 1,
                "Effects", "Effect cleanups prevent memory leaks and stale async race conditions."),
            q("What is 'lifting state up' in React?",
                "Moving local component state to the closest common ancestor when sibling components need to stay synchronized",
                "Copying state into window globals", "Using innerHTML instead of JSX", "Deleting props", 0,
                "Architecture", "Lifting state shares a single source of truth via props and callbacks."),
            q("What makes an <input> a 'controlled component' in React?",
                "Its value is read only via document.getElementById on submit", "Its value prop is driven by React state and updated via onChange",
                "It has disabled={true}", "It uses CSS outline: none", 1,
                "Forms", "Controlled inputs derive value from React state for instant validation and sync."),
            q("When does React.useMemo genuinely help?",
                "Wrapping every single boolean variable", "Caching an expensive derived calculation (like filtering/sorting large lists) across unrelated re-renders",
                "Replacing backend REST APIs", "Preventing useEffect from running on mount", 1,
                "Performance", "useMemo memoizes expensive computations until listed dependencies change."),
            q("What common pitfall happens when you omit a referenced state/prop from a useEffect dependency array?",
                "Faster compilation", "Stale closures capturing outdated values inside the effect callback",
                "Automatic server-side rendering", "Memory compaction", 1,
                "Hooks", "Exhaustive dependencies prevent subtle stale-closure bugs."),
            q("How do you pass custom JSX markup inside a reusable Card wrapper component?",
                "Via the special 'children' prop", "Via document.write()", "Via CSS content property", "Via window.name", 0,
                "Composition", "React components accept nested elements through props.children."),
            q("Why should data fetching in React distinguish 'loading', 'error', and 'empty' states?",
                "To reduce bundle size", "To prevent blank flashes and allow clear recovery when requests fail or return 0 items",
                "To bypass CORS checks", "React throws an error if loading is omitted", 1,
                "UX", "Explicit async states keep UIs predictable and resilient."),
            q("Which React Router hook reads dynamic URL segments like ':id' from '/opportunities/:id'?",
                "useState()", "useParams()", "useRef()", "useId()", 1,
                "Routing", "useParams returns an object mapping route parameter names to current URL segment values.")
        );
    }

    private static List<QuestionDef> typeScriptQuestions() {
        return List.of(
            q("What is the main advantage of TypeScript's 'unknown' type over 'any'?",
                "'unknown' compiles away type safety completely", "'unknown' requires type narrowing/checks before accessing properties or calling methods",
                "'unknown' can only hold numbers", "'any' throws runtime exceptions automatically", 1,
                "Type Safety", "unknown forces explicit runtime narrowing, preserving strict type safety."),
            q("How does a discriminated union (e.g., { status: 'loading' } | { status: 'ready'; data: User[] }) help React components?",
                "Allows switching on the literal tag field so TypeScript automatically narrows available fields per branch",
                "Automatically fetches JSON from REST endpoints", "Disables JSX checking", "Merges all properties into optional any", 0,
                "Unions", "Discriminated unions make invalid state combinations unrepresentable."),
            q("What does the utility type 'Partial<T>' produce?",
                "Removes all string properties", "Constructs a type with every property of T set to optional",
                "Makes all properties readonly", "Excludes null from T", 1,
                "Utility Types", "Partial<T> is ideal for PATCH/update payloads or form drafts."),
            q("Why enable 'strict: true' in tsconfig.json?",
                "Forces slower runtime loops", "Enables strictNullChecks, noImplicitAny, and safer function checking to catch bugs at compile time",
                "Converts CSS to JavaScript", "Removes Vite tree-shaking", 1,
                "Config", "Strict mode catches null/undefined dereferences and implicit any errors before runtime."),
            q("What does a generic function signature 'function wrap<T>(value: T): { data: T }' express?",
                "Converts every type to string", "Preserves the caller's exact input type T into the returned wrapper object",
                "Works only with classes", "Requires eval() at runtime", 1,
                "Generics", "Generics parameterize functions and API clients without losing specific type information."),
            q("Which syntax defines a type-safe key subset Pick<Student, 'userId' | 'fullName'>?",
                "Omit<'userId'>", "Pick<Student, 'userId' | 'fullName'>", "Exclude<Student, string>", "Record<string, never>", 1,
                "Utility Types", "Pick<T, K> creates a type containing only the specified keys from T."),
            q("In TypeScript, what does 'as const' on an array or object literal accomplish?",
                "Deeply marks fields readonly and preserves narrow literal types instead of widening to string/number",
                "Moves objects to localStorage", "Prevents garbage collection", "Freezes Java classes", 0,
                "Narrowing", "'as const' yields readonly tuples and literal types for safer enums/configs."),
            q("When is 'Record<K, V>' most useful?",
                "Creating audio files", "Typing dictionaries or lookup maps with uniform key type K and value type V",
                "Connecting to JDBC drivers", "Bypassing Promise rejections", 1,
                "Mapped Types", "Record<string, number> cleanly expresses typed maps and status lookup tables."),
            q("Why prefer 'type Props = ...' or 'interface Props { ... }' on React components over untyped props?",
                "Prevents missing required props or typos when refactoring components across pages",
                "Eliminates CSS classes", "Runs Jest automatically", "Turns React into Angular", 0,
                "Components", "Typed props give IDE autocomplete and instant compile-time safety on refactors."),
            q("What does 'tsc --noEmit' verify in a build script?",
                "Uploads artifacts to AWS", "Runs full TypeScript type checking across the project without emitting JS files",
                "Starts a MySQL server", "Deletes unused node_modules", 1,
                "Tooling", "'tsc --noEmit' validates all types cleanly before Vite bundles assets.")
        );
    }

    private static List<QuestionDef> restApiQuestions() {
        return List.of(
            q("Which HTTP methods are defined as idempotent (repeating the exact request produces the same server state)?",
                "POST and CONNECT", "GET, PUT, and DELETE", "POST only", "All methods except GET", 1,
                "Idempotency", "GET, PUT, and DELETE are idempotent; POST creates new resources on repeated calls."),
            q("Which status code best represents trying to register an email or submit an application that already exists?",
                "400 Bad Request", "401 Unauthorized", "404 Not Found", "409 Conflict", 3,
                "Status Codes", "409 Conflict accurately communicates duplicate resource or state conflicts."),
            q("What is the semantic difference between 401 Unauthorized and 403 Forbidden?",
                "401 means invalid/missing authentication; 403 means authenticated user lacks permission or policy eligibility",
                "403 means server crashed", "401 means route does not exist", "They are interchangeable", 0,
                "Auth Semantics", "401 asks for valid credentials; 403 denies access even when credentials are valid."),
            q("Why should REST endpoints validate inputs with strict schemas/DTOs rather than accepting raw entity models?",
                "Prevents mass-assignment vulnerabilities (e.g. client injecting role='ADMIN') and enforces clean field rules",
                "Makes JSON responses twice as large", "Avoids using SQL", "Forces GET requests to carry bodies", 0,
                "Security", "Dedicated request DTOs prevent over-posting/mass-assignment bugs cleanly."),
            q("What does 'PUT /api/students/me/skills' typically represent in REST?",
                "Fetching read-only metrics", "Replacing or idempotently updating the authenticated student's skill set",
                "Deleting the entire database", "Opening a WebSocket stream", 1,
                "Resource Modeling", "PUT replaces or idempotently updates a target resource representation."),
            q("Why should API URLs use plural nouns (/api/postings) rather than verbs (/api/getAllPostingsNow)?",
                "Because HTTP verbs (GET, POST, PUT, PATCH, DELETE) already express the action on the resource",
                "Because browsers forbid verbs in URLs", "Because MySQL requires plural table names", "To disable browser caching", 0,
                "Conventions", "Resource-oriented URIs paired with HTTP methods keep APIs predictable and uniform."),
            q("Which HTTP header tells the client the format of a returned API payload?",
                "User-Agent", "Content-Type", "Referer", "Accept-Language", 1,
                "Headers", "Content-Type (e.g., application/json or application/pdf) specifies payload media type."),
            q("What happens when an API ignores pagination on a high-volume endpoint?",
                "Queries always run faster", "Unbounded payloads cause high DB memory pressure, slow serialization, and browser lag",
                "JWT tokens expire immediately", "CORS stops working", 1,
                "Scalability", "Bounded pages or filters protect latency and memory under growth."),
            q("Why return consistent structured JSON errors (e.g., { code, message, fieldErrors })?",
                "So frontend UIs and API consumers can show clear actionable field feedback instead of generic alerts",
                "So curl refuses to print them", "So HTTP 200 can hide errors", "To compress images", 0,
                "Error Contracts", "Predictable error envelopes improve both UX and debugging."),
            q("Which response status code suits deleting a resource cleanly with no body needed?",
                "204 No Content (or 200 OK if returning updated state)", "301 Moved Permanently", "415 Unsupported Media Type", "502 Bad Gateway", 0,
                "Status Codes", "204 No Content (or 200 with updated DTO) clearly signals deletion success.")
        );
    }

    private static List<QuestionDef> dockerQuestions() {
        return List.of(
            q("What is the difference between a Docker image and a Docker container?",
                "An image is an immutable layered template; a container is a running/isolated instance created from an image",
                "Containers are stored on Docker Hub, images run on CPU", "Images require a separate hypervisor VM each", "They are synonyms", 0,
                "Core Concepts", "Images are read-only blueprints built in layers; containers add a writable runtime layer."),
            q("Why use a multi-stage Dockerfile for Java Spring Boot or Node/Vite apps?",
                "To install two databases per container", "To compile in a full SDK stage and copy only the runtime JAR/static assets into a tiny final image",
                "To bypass .dockerignore", "To run commands without Linux namespaces", 1,
                "Builds", "Multi-stage builds shrink image size and remove build tools from production containers."),
            q("Why place dependency copy/install instructions (pom.xml / package-lock.json) BEFORE 'COPY . .' in a Dockerfile?",
                "To maximize Docker layer cache reuse when only application source code changes",
                "Otherwise containers lack root permissions", "Docker cannot read nested folders otherwise", "It makes images immutable", 0,
                "Caching", "Ordering stable dependency layers before fast-changing source code dramatically speeds rebuilds."),
            q("What is the purpose of Docker volumes (or bind mounts) for a MySQL container?",
                "Encrypting HTTP requests", "Persisting database data independently of container restarts and recreations",
                "Assigning DNS names automatically", "Compressing log lines", 1,
                "Storage", "Without a volume, container removal destroys writable database data."),
            q("In docker-compose.yml, what does a 'healthcheck' paired with 'depends_on: condition: service_healthy' solve?",
                "Avoids the backend failing at startup before MySQL is ready to accept connections",
                "Automatically opens port 8080 publicly", "Generates SSL certificates", "Replaces Flyway migrations", 0,
                "Compose", "Waiting for service_healthy avoids startup race conditions against databases."),
            q("What does a '.dockerignore' file prevent?",
                "Running containers as root", "Sending huge folders like node_modules, target/, and .git into the build daemon context",
                "Exposing container ports", "Validating Dockerfiles", 1,
                "Build Speed", "Smaller build contexts make docker build much faster and prevent leaking .env files."),
            q("Why prefer running app processes inside containers as a non-root USER?",
                "Required by Java 17 bytecode", "Limits blast radius under least-privilege security if an app vulnerability is exploited",
                "Allows container to format host disks", "Improves DNS latency", 1,
                "Security", "Non-root container users uphold defense-in-depth."),
            q("What does '-p 8080:8080' do in 'docker run'?",
                "Limits RAM to 8080 MB", "Publishes container port 8080 onto host port 8080",
                "Starts 8080 replicas", "Sets JVM heap size", 1,
                "Networking", "-p hostPort:containerPort maps traffic from host to container."),
            q("Which command opens an interactive shell inside a running container named 'app'?",
                "docker build -it app sh", "docker exec -it app /bin/sh", "docker pull app --shell", "docker logs app --edit", 1,
                "CLI", "docker exec runs a command inside an already-running container."),
            q("What is the purpose of the 'CMD' vs 'ENTRYPOINT' instruction?",
                "ENTRYPOINT sets the base executable while CMD provides default arguments that can be overridden cleanly",
                "CMD runs only during docker build", "ENTRYPOINT exposes ports", "Both run only on Windows", 0,
                "Dockerfile", "Combining ENTRYPOINT and CMD yields clean configurable container executables.")
        );
    }

    private static List<QuestionDef> pythonQuestions() {
        return List.of(
            q("What distinguishes a Python 'tuple' from a 'list'?",
                "Tuples can grow dynamically via append()", "Tuples are immutable sequences once created; lists are mutable",
                "Lists cannot store strings", "Tuples use curly braces always", 1,
                "Data Types", "Immutability makes tuples hashable (usable as dict keys when elements are hashable)."),
            q("What is the average lookup complexity of 'key in my_dict' or 'item in my_set' in Python?",
                "O(n)", "O(n log n)", "O(1)", "O(n^2)", 2,
                "Performance", "Python dicts and sets use hash tables offering O(1) average membership checks."),
            q("Why is the 'with open(...) as f:' context manager preferred for file I/O?",
                "Automatically compresses files", "Guarantees the file descriptor is closed properly even if an exception occurs",
                "Runs file reads in parallel processes", "Skips UTF-8 decoding", 1,
                "Context Managers", "with calls __exit__ reliably to release file handles."),
            q("What does a list comprehension '[x * 2 for x in nums if x > 0]' return?",
                "A generator object evaluated lazily", "A new list containing doubled positive numbers from nums",
                "A dictionary keyed by x", "None after mutating nums", 1,
                "Idioms", "Square-bracket comprehensions build a filtered/transformed list concisely."),
            q("What bug occurs if you write 'def add_item(item, target=[]):' as a default argument in Python?",
                "SyntaxError at import time", "The same mutable list object is shared across all calls that omit 'target'",
                "Python converts target into a tuple", "target becomes read-only", 1,
                "Functions", "Mutable default arguments are evaluated once at function definition; use target=None instead."),
            q("What does 'if __name__ == \"__main__\":' check?",
                "Whether Python 3 is installed", "Whether the file is being executed directly as a script rather than imported as a module",
                "Whether unit tests passed", "Whether virtual environments are active", 1,
                "Modules", "Guards script entrypoints so importing functions in tests won't trigger CLI execution."),
            q("Why use 'venv' or isolated virtual environments in Python projects?",
                "Speeds up CPU clock frequency", "Isolates per-project package versions cleanly without polluting global site-packages",
                "Compiles Python to C automatically", "Provides free cloud hosting", 1,
                "Tooling", "Virtual environments make dependencies reproducible across machines."),
            q("What does 'yield' inside a Python function create?",
                "An exception handler", "A lazy generator function that produces values on demand without holding everything in memory",
                "A thread lock", "A static class attribute", 1,
                "Generators", "Generators yield items incrementally, ideal for streaming large files or datasets."),
            q("Which standard module parses JSON strings into Python dicts and serializes them back?",
                "csv", "json", "pickle", "struct", 1,
                "Stdlib", "The built-in json module handles json.loads() and json.dumps()."),
            q("What does 'enumerate(items, start=1)' yield during iteration?",
                "Random indices", "Pairs of (index, item) starting from 1 without manual counter variables",
                "Sorted items only", "Deep copies of items", 1,
                "Iteration", "enumerate() gives clean 0- or custom-indexed loops.")
        );
    }

    private static List<QuestionDef> dsaQuestions() {
        return List.of(
            q("What is the time complexity of Binary Search on a sorted array of size n?",
                "O(1)", "O(log n)", "O(n)", "O(n log n)", 1,
                "Searching", "Each comparison halves the search space, yielding O(log n) worst-case time."),
            q("Which data structure natively supports FIFO (First-In, First-Out) processing needed for Breadth-First Search?",
                "Stack", "Queue", "Max-Heap", "Trie", 1,
                "Graphs", "BFS expands level-by-level using a Queue (ArrayDeque in Java)."),
            q("What is the worst-case time complexity of Quicksort vs Merge Sort on n elements?",
                "Both O(n log n)", "Quicksort O(n^2) with poor pivots; Merge Sort always O(n log n)",
                "Quicksort O(log n); Merge Sort O(n)", "Both O(n^2)", 1,
                "Sorting", "Merge Sort guarantees O(n log n) worst-case time using O(n) auxiliary space."),
            q("How do you find whether two strings are anagrams in O(n) time?",
                "Sort both strings in O(n^2)", "Count character frequencies using a fixed array or hash map",
                "Use BFS over characters", "Compare string lengths only", 1,
                "Hashing", "Frequency counting verifies equal multiset counts in linear time."),
            q("Which traversal of a Binary Search Tree visits keys in non-decreasing sorted order?",
                "Pre-order", "In-order (Left -> Root -> Right)", "Post-order", "Level-order", 1,
                "Trees", "In-order traversal visits all smaller left subtree nodes before root and right subtree."),
            q("When is the Sliding Window pattern applicable?",
                "Shortest path with negative edge weights", "Contiguous subarray or substring problems satisfying a monotonic expand/shrink condition",
                "Sorting linked lists in O(1) space", "Matrix multiplication", 1,
                "Patterns", "Sliding window eliminates redundant inner loops for contiguous subarrays in O(n)."),
            q("What problem does a Min-Heap / PriorityQueue solve efficiently for Top-K largest elements in a stream?",
                "Stores all elements sorted in O(1)", "Maintains a heap of size K so each element takes O(log K) instead of full O(n log n) sort",
                "Detects graph cycles", "Reverses linked lists", 1,
                "Heaps", "A Min-Heap of capacity K tracks the K largest values cleanly in O(n log K)."),
            q("How can you detect a cycle in a singly linked list using O(1) extra space?",
                "Store visited pointers in a HashSet", "Floyd's slow (1 step) and fast (2 steps) pointers meeting inside the loop",
                "Sort node values", "Convert list to array", 1,
                "Linked Lists", "Two pointers at different speeds meet iff a cycle exists, requiring only O(1) memory."),
            q("Which algorithm computes shortest paths in an unweighted graph?",
                "Depth-First Search", "Breadth-First Search", "Kruskal's MST", "Quickselect", 1,
                "Graphs", "BFS explores vertices in order of minimum edge count from the source."),
            q("What distinguishes Dynamic Programming from plain recursion?",
                "DP bans arrays", "DP caches overlapping subproblem solutions (memoization/tabulation) to avoid exponential recomputation",
                "DP only runs on trees", "Recursion cannot return integers", 1,
                "DP", "Optimal substructure + overlapping subproblems are the hallmarks of DP.")
        );
    }

    private static List<QuestionDef> hibernateQuestions() {
        return List.of(
            q("What causes the classic Hibernate 'N+1 query problem'?",
                "Using native SQL queries", "Fetching N parent entities then lazily loading a child collection for each parent inside a loop",
                "Using DECIMAL columns", "Configuring a connection pool", 1,
                "Performance", "Without JOIN FETCH or @EntityGraph, iterating lazy associations triggers 1 query + N child queries."),
            q("What does 'FetchType.LAZY' on a @ManyToOne or @OneToMany association mean?",
                "Hibernate never saves changes", "Associated entities are loaded from SQL only when accessed within an active persistence session",
                "All rows across the whole database load at startup", "Foreign keys are disabled", 1,
                "Fetching", "Lazy loading avoids fetching unnecessary related data until needed."),
            q("What is the difference between Hibernate's first-level cache and second-level cache?",
                "First-level cache is scoped per PersistenceContext/Session; second-level spans across sessions in a SessionFactory",
                "Second-level cache only exists in memory on the browser", "First-level cache persists across restarts", "They are identical", 0,
                "Caching", "EntityManager/Session caches managed entities automatically within a transaction boundary."),
            q("When is Hibernate dirty checking triggered automatically?",
                "Never on managed entities", "When a managed entity field changes inside an active @Transactional method before flush/commit",
                "Only when calling entityManager.clear()", "Only on @Transient fields", 1,
                "Lifecycle", "Hibernate tracks snapshots of managed entities and emits UPDATE statements on flush."),
            q("Why prefer 'JOIN FETCH' or '@EntityGraph' over changing associations globally to FetchType.EAGER?",
                "EAGER always uses less RAM", "EAGER forces joins on every query even when unnecessary, whereas JOIN FETCH optimizes per-use-case",
                "JOIN FETCH disables transactions", "LAZY cannot compile on Java 17", 1,
                "Optimization", "Keep relationships LAZY by default and eagerly fetch only in queries that require them."),
            q("What does '@PrePersist' on an entity lifecycle method do?",
                "Runs before INSERT SQL executes (ideal for initializing timestamps)", "Runs after DELETE commits",
                "Drops unused indexes", "Validates HTTP headers", 0,
                "Lifecycle", "@PrePersist populates fields like createdAt/updatedAt consistently before persist."),
            q("Why should JPA @Entity classes generally avoid relying on lazy associations inside toString() or Lombok @Data?",
                "May trigger unintended lazy loads or StackOverflowError on bidirectional links", "Java forbids toString() on classes",
                "MySQL reads toString()", "Flyway inspects toString()", 0,
                "Pitfalls", "Bidirectional toString/equals/hashCode on proxies can cause infinite recursion or LazyInitializationException."),
            q("What does 'hibernate.ddl-auto=validate' ensure in production alongside Flyway?",
                "Hibernate silently alters tables on every boot", "Startup fails loudly if JPA entity mappings diverge from the Flyway-migrated database schema",
                "Drops all tables after tests", "Disables SQL constraints", 1,
                "Migrations", "Flyway owns DDL changes while Hibernate validate checks schema/entity alignment safely."),
            q("What happens if you access an uninitialized LAZY proxy after the Hibernate Session/transaction closes?",
                "Loads via REST automatically", "Throws LazyInitializationException",
                "Returns empty string", "Reopens JDBC silently", 1,
                "Transactions", "Fetch required associations or map DTOs inside the @Transactional service layer."),
            q("Which annotation prevents optimistic lost updates when two concurrent requests edit the same row?",
                "@Version", "@Column(unique = true)", "@Lob", "@GeneratedValue", 0,
                "Concurrency", "@Version adds an optimistic locking counter checked in the UPDATE WHERE clause.")
        );
    }

    private static List<QuestionDef> junitQuestions() {
        return List.of(
            q("Which package provides JUnit 5 Jupiter assertions like assertEquals and assertThrows?",
                "org.junit.Assert", "org.junit.jupiter.api.Assertions", "junit.framework.TestCase", "org.springframework.Assert", 1,
                "Jupiter API", "JUnit 5 Jupiter uses org.junit.jupiter.api.Test and Assertions."),
            q("What is the difference between '@BeforeEach' and '@BeforeAll' in JUnit 5?",
                "@BeforeEach runs before every test method; @BeforeAll runs once per test class (static by default)",
                "@BeforeAll runs after every test", "@BeforeEach only runs on failures", "No difference", 0,
                "Lifecycle", "Use @BeforeEach for fresh isolated state per test and @BeforeAll for expensive shared setup."),
            q("Which assertion checks that invoking a lambda throws a specific exception type cleanly?",
                "assertNotNull(() -> ...)", "assertThrows(ForbiddenException.class, () -> ...)", "failOnException()", "assertFalse()", 1,
                "Exceptions", "assertThrows captures and returns the thrown exception so you can also assert its message."),
            q("In Spring Boot tests, what does MockMvc allow you to verify without starting a full browser?",
                "Real CSS rendering", "Full HTTP routing, status codes, Spring Security filters, JSON serialization, and validation",
                "MySQL disk defragmentation", "Vite hot module reload", 1,
                "Integration Testing", "MockMvc tests controller + filter + service + repository layers end-to-end quickly."),
            q("Why use '@ActiveProfiles(\"test\")' or an isolated test schema in automated integration tests?",
                "So tests stay fast, repeatable, and never mutate developer/production data",
                "To skip running Flyway", "To disable Spring Security completely", "To bypass Maven dependencies", 0,
                "Test Isolation", "Isolated test databases keep suites deterministic on every run."),
            q("What does '@ParameterizedTest' with '@ValueSource' or '@CsvSource' enable?",
                "Runs the same test method across multiple inputs cleanly without copy-pasting tests",
                "Connects JUnit directly to React", "Retries flaky tests 100 times", "Skips assertions", 0,
                "JUnit 5 Features", "Parameterized tests verify boundary cases concisely."),
            q("When testing with Mockito, what does 'when(repo.findById(1L)).thenReturn(Optional.empty())' do?",
                "Inserts a row into MySQL", "Stubs a mock collaborator's return value for unit testing a service in isolation",
                "Deletes records from repository", "Starts Tomcat", 1,
                "Mocking", "Stubbing isolates business logic in fast unit tests."),
            q("What does 'assertAll(...)' in JUnit 5 offer over consecutive assertEquals calls?",
                "Ignores failed assertions", "Evaluates all grouped assertions and reports every failure together in one run",
                "Runs tests on multiple threads automatically", "Restarts failed tests", 1,
                "Assertions", "assertAll avoids stopping at the first mismatch when validating multi-field DTOs."),
            q("Which Maven goal executes JUnit tests from the command line?",
                "mvn compile", "mvn test", "mvn site:clean", "mvn validate-only", 1,
                "Maven", "'./mvnw test' compiles tests and runs Surefire JUnit 5 suites."),
            q("Why prefer deterministic test data setup per test over relying on execution order?",
                "JUnit can execute tests in arbitrary order; coupled tests cause flaky CI failures",
                "Random order is forbidden", "Java randomizes array indices", "Maven deletes sequential methods", 0,
                "Best Practices", "Independent tests guarantee reliable local and CI results.")
        );
    }

    private static List<QuestionDef> tailwindQuestions() {
        return List.of(
            q("In Tailwind CSS's utility-first model, how do 'md:grid-cols-2' and 'lg:grid-cols-4' behave?",
                "Desktop-first overrides", "Mobile-first responsive breakpoints activating at min-width thresholds",
                "Print-only styles", "Dark-mode selectors", 1,
                "Responsive Design", "Unprefixed utilities apply to all screens; breakpoint prefixes apply from that min-width upward."),
            q("How does Tailwind keep production CSS bundles tiny despite offering thousands of utilities?",
                "Downloads every CSS rule dynamically from a CDN", "Scans source files at build time and emits only the utility classes actually used",
                "Compresses HTML into SVG", "Uses inline style tags only", 1,
                "Build Pipeline", "Tree-shaking content paths ensures tiny production stylesheets."),
            q("What is the difference between 'gap-4' inside a flex/grid container and 'space-y-4'?",
                "gap-4 handles wrapped grid/flex items cleanly in both axes without extra margins on edge items",
                "space-y-4 only works on <table>", "gap-4 breaks flexbox wrapping", "They emit identical CSS", 0,
                "Layout", "CSS gap prevents orphaned margin issues when flex/grid cards wrap across rows."),
            q("Which Tailwind state variant styles keyboard-only navigation focus without annoying mouse-click outlines?",
                "hover:ring-2", "focus-visible:ring-2 focus-visible:outline-none", "active:hidden", "visited:opacity-0", 1,
                "Accessibility", "focus-visible preserves crisp accessible keyboard focus rings."),
            q("When a responsive layout flexes long text beside a badge, what utility prevents text overflow pushing containers wider?",
                "min-w-0 (paired with truncate or break-words)", "fixed-top", "z-50", "scale-125", 0,
                "Flexbox Sizing", "min-w-0 lets flex/grid children shrink below content size cleanly."),
            q("What utility turns an element into a sticky right-hand summary panel below the top navbar?",
                "sticky top-6", "relative bottom-0", "float-right", "overflow-hidden", 0,
                "Positioning", "sticky top-6 keeps a summary panel visible while long audit reports scroll."),
            q("How do you configure custom brand fonts and color palette tokens cleanly in Tailwind?",
                "In tailwind.config.js under theme.extend", "Inside package.json scripts", "By renaming node_modules", "Inside spring-boot application.yml", 0,
                "Tokens", "theme.extend preserves built-in scale while adding brand surfaces, ink colors, and fonts."),
            q("Which classes create a crisp tabular-numeric column ideal for scores, CGPAs, and alignment?",
                "italic", "tabular-nums", "uppercase", "tracking-widest", 1,
                "Typography", "tabular-nums aligns digits cleanly in tables, gauges, and metric KPI cards."),
            q("What is the purpose of 'group' and 'group-hover:...'?",
                "Styles child elements when their parent container with class 'group' is hovered",
                "Combines multiple JS files", "Applies styles only on Safari", "Creates HTML <optgroup>", 0,
                "Interactions", "group/group-hover enables coordinated hover transitions inside SpotlightCards and nav cards."),
            q("Why prefer semantic tokens like 'bg-surface text-ink border-line' over ad-hoc arbitrary hex codes everywhere?",
                "Guarantees consistent contrast, easy theme maintenance, and cohesive hierarchy across pages",
                "Increases bundle size", "Prevents dark fonts", "Disables responsive layouts", 0,
                "Design Systems", "Shared design tokens prevent visual drift across a growing app.")
        );
    }

    private static List<QuestionDef> linuxQuestions() {
        return List.of(
            q("What do permissions 'chmod 750 deploy.sh' grant?",
                "Read/write/execute for owner, read/execute for group, no access for others",
                "Full write access for everyone", "Read-only for root", "Deletes file on execution", 0,
                "Permissions", "7 = rwx (4+2+1), 5 = r-x (4+1), 0 = ---."),
            q("Which command shows live appended lines of a running application log file?",
                "cat app.log", "tail -f app.log", "ls -la app.log", "touch app.log", 1,
                "Logs", "tail -f follows file growth in real time."),
            q("How can you inspect which process is currently listening on TCP port 8080 on Linux?",
                "df -h", "ss -tulpn | grep 8080", "uname -a", "chmod 8080", 1,
                "Networking", "ss -tulpn (or lsof -i :8080) lists listening sockets and owning PIDs."),
            q("What does the pipe operator '|' accomplish in 'ps aux | grep java'?",
                "Runs both commands concurrently ignoring output", "Feeds stdout of the left command into stdin of the right command",
                "Saves output to /dev/null", "Escalates to sudo", 1,
                "Shell", "Pipelines compose small focused Unix utilities cleanly."),
            q("What is the difference between '>' and '>>' shell redirection?",
                "'>' truncates/overwrites the target file while '>>' appends to its end",
                "'>>' redirects stderr only", "'>' sorts lines alphabetically", "They are identical", 0,
                "Redirection", "Always be careful with '>' because it overwrites existing file contents."),
            q("Which signal does a plain 'kill <pid>' send by default (allowing graceful Spring Boot shutdown)?",
                "SIGKILL (9)", "SIGTERM (15)", "SIGHUP (1)", "SIGINT (2)", 1,
                "Processes", "SIGTERM allows JVM shutdown hooks and active DB pools to close cleanly; SIGKILL cannot be caught."),
            q("Which directory traditionally holds system-wide configuration files on Linux?",
                "/var/tmp", "/etc", "/home", "/proc", 1,
                "Filesystem", "/etc stores configuration files; /var holds logs/state; /proc exposes kernel process info."),
            q("What does 'df -h' report?",
                "Active RAM per thread", "Mounted disk filesystem usage in human-readable units (GB/MB)",
                "Kernel module versions", "Firewall rules", 1,
                "Storage", "df -h quickly confirms whether disk exhaustion is causing write failures."),
            q("How do you set an environment variable only for a single invoked command?",
                "PORT=9090 java -jar app.jar", "rm -rf PORT", "echo PORT >> /etc/passwd", "alias PORT=9090", 0,
                "Environment", "Prefixing VAR=value scopes the environment variable to that child process."),
            q("Why check exit status '$?' in shell scripts or use 'set -e'?",
                "To abort pipelines cleanly as soon as any step returns a non-zero failure code",
                "To hide error output", "To compress binaries", "To elevate permissions", 0,
                "Scripting", "Checking exit codes prevents broken builds from continuing silently.")
        );
    }

    private static List<QuestionDef> kubernetesQuestions() {
        return List.of(
            q("What is the smallest deployable computing unit managed by Kubernetes?",
                "Node", "Pod (wrapping one or more tightly coupled containers)", "Ingress", "ConfigMap", 1,
                "Architecture", "A Pod shares network namespace/IP and volumes across its container(s)."),
            q("Why should a Deployment configure both a 'readinessProbe' and a 'livenessProbe' for Spring Boot?",
                "readinessProbe keeps traffic off a Pod until it is ready; livenessProbe restarts deadlocked containers",
                "Both delete databases", "They compile Dockerfiles inside etcd", "They scale disk sizes", 0,
                "Probes", "Readiness avoids 502s during JVM warm-up/migrations; liveness recovers wedged processes."),
            q("Which Kubernetes object gives Pods a stable virtual IP and DNS name across Pod restarts?",
                "Secret", "Service", "ReplicaSet", "Job", 1,
                "Networking", "Pod IPs are ephemeral; Services select Pods by label and load-balance cleanly."),
            q("What belongs in a Kubernetes Secret vs a ConfigMap?",
                "Non-sensitive config flags in ConfigMap; DB passwords and JWT signing keys in Secret",
                "Passwords in ConfigMap; Java source in Secret", "Both store container images", "Neither supports environment injection", 0,
                "Config", "Keep credentials out of plain ConfigMaps and container images."),
            q("What does a ReplicaSet ensure when a Worker Node crashes?",
                "Deletes the entire cluster", "Schedules replacement Pods to maintain the desired replica count on healthy nodes",
                "Rewrites Spring Boot code", "Locks YAML files", 1,
                "Self-Healing", "Kubernetes reconciliation loops converge actual state back toward desired spec."),
            q("What happens during a default RollingUpdate on a Kubernetes Deployment?",
                "Terminates every Pod simultaneously causing downtime", "Gradually spins up new version Pods and waits for readiness before terminating old Pods",
                "Deletes PersistentVolumeClaims", "Downgrades API versions", 1,
                "Deployments", "Rolling updates allow zero-downtime releases when apps remain backward-compatible."),
            q("What does 'kubectl logs <pod> --previous' show?",
                "Hardware temperature", "Logs from the container instance before its most recent CrashLoopBackOff restart",
                "Cluster billing", "SSH keys", 1,
                "Debugging", "--previous is essential for diagnosing startup crashes before a Pod restarts."),
            q("Why set 'resources.requests' and 'resources.limits' on container specs?",
                "Allows scheduler capacity planning (requests) and prevents runaway memory leaks starving co-located Pods (limits)",
                "Disables CPU throttling forever", "Creates DNS records", "Exposes LoadBalancers", 0,
                "Scheduling", "Proper requests/limits stabilize multi-tenant cluster scheduling."),
            q("What is an Ingress in Kubernetes?",
                "An SSH tunnel", "An HTTP/HTTPS routing layer exposing cluster Services under hostnames and path rules with TLS",
                "A local SQLite cache", "A container runtime", 1,
                "Routing", "Ingress controllers terminate TLS and route external HTTP paths to internal Services."),
            q("What solves stateful storage persistence when a StatefulSet Pod restarts?",
                "emptyDir volume", "PersistentVolumeClaim (PVC)", "Dockerfile COPY", "Pod annotations", 1,
                "Storage", "PVCs bind durable storage volumes independently of Pod lifecycle.")
        );
    }

    private static List<QuestionDef> systemDesignQuestions() {
        return List.of(
            q("When introducing a Redis cache in front of MySQL (Cache-Aside), what happens on a cache miss?",
                "Return HTTP 500 immediately", "Read from MySQL, populate the cache with a sensible TTL, and return the data",
                "Delete the database table", "Write straight to CDN edge logs", 1,
                "Caching", "Cache-Aside populates entries lazily on miss and invalidates/expires on updates."),
            q("Why prefer a Message Queue (like Kafka or RabbitMQ) for sending placement notification emails or heavy PDF processing?",
                "To increase HTTP request blocking", "To decouple slow/retryable background work from fast user-facing API latency",
                "To replace primary keys", "To skip TLS encryption", 1,
                "Async Architecture", "Asynchronous queues absorb traffic spikes and enable retries without timing out API calls."),
            q("What is the difference between horizontal scaling and vertical scaling?",
                "Horizontal adds more application nodes behind a load balancer; vertical adds CPU/RAM to one machine",
                "Vertical supports infinite stateless throughput alone", "Horizontal means adding columns to SQL", "They are identical", 0,
                "Scaling", "Stateless services scale horizontally behind load balancers easily."),
            q("Why must an API server stay stateless (storing auth in signed JWT or external Redis rather than local JVM memory) behind a load balancer?",
                "So any server instance can handle subsequent requests cleanly without sticky-session failures",
                "Because JVM cannot instantiate HashMaps", "To slow down authentication", "Because HTTP has no headers", 0,
                "Load Balancing", "Stateless nodes allow seamless horizontal scaling and zero-downtime rolling deploys."),
            q("What problem does Rate Limiting (e.g., Token Bucket) protect against?",
                "Slow SQL schema migrations", "Brute-force login attempts, scraping bots, and cascading overload from burst traffic",
                "CSS layout shifts", "Browser history loss", 1,
                "Resilience", "Rate limiting protects availability and prevents abuse on auth/search endpoints."),
            q("What is database read-replica architecture used for?",
                "Accelerating massive write-heavy single transactions", "Scaling read-heavy workloads (dashboards, search, listings) off the primary writer node",
                "Replacing foreign keys", "Eliminating indexes", 1,
                "Database Scaling", "Directing read traffic to replicas frees primary capacity while watching replication lag."),
            q("In distributed systems, what does the CAP theorem state during a network partition?",
                "A store can optimize both absolute Consistency and total Availability at once", "During a network partition (P), a system must choose between Consistency (C) or Availability (A)",
                "Caching removes partitions", "Partition tolerance is optional on WANs", 1,
                "Distributed Systems", "Because network partitions occur in real networks, systems trade off C vs A during faults."),
            q("Why store uploaded resumes or photos in object storage (S3/Blob) in large scale systems instead of huge single-row DB dumps?",
                "Object stores scale binary bandwidth cheaply with CDN caching and keep relational DB backups lean",
                "MySQL cannot store integers alongside BLOBs", "Object storage enforces SQL joins", "HTTP does not support multipart uploads", 0,
                "Storage Architecture", "Separating metadata in RDBMS and large binaries in object storage scales smoothly."),
            q("What does a Circuit Breaker pattern prevent between microservices?",
                "Database index creation", "Repeatedly hanging threads on an unhealthy downstream service, failing fast instead to stop cascading outages",
                "Frontend routing", "Unit test assertions", 1,
                "Fault Tolerance", "Circuit breakers trip open on repeated failures and periodically probe recovery."),
            q("Why add idempotency keys on payment or critical submit endpoints?",
                "To avoid duplicate charges/actions if mobile clients retry after a dropped response",
                "To skip JSON parsing", "To allow GET requests to delete records", "To bypass SSL", 0,
                "Reliability", "Idempotency keys make retries safe across unreliable networks.")
        );
    }

    private static List<QuestionDef> cicdQuestions() {
        return List.of(
            q("What is the primary goal of Continuous Integration (CI)?",
                "Deploying unverified commits straight to users", "Automatically building and running tests/linters on every commit/PR to catch regressions early",
                "Eliminating Git branches", "Writing documentation after release", 1,
                "CI", "CI gives fast feedback on build and test health on every pull request."),
            q("In GitHub Actions, what triggers a workflow whenever someone opens or updates a pull request to 'main'?",
                "on: schedule", "on: pull_request: branches: [main]", "on: manual_only", "on: release: deleted", 1,
                "Workflows", "pull_request triggers validate proposed changes before merge."),
            q("Why separate CI checks (compile, unit tests, typecheck) cleanly before CD deployment jobs?",
                "Slows down developers intentionally", "Ensures failing tests or TypeScript errors block broken artifacts from reaching production",
                "Saves YAML lines only", "Disables Docker caches", 1,
                "Quality Gates", "Automated gates prevent bad builds from shipping."),
            q("How should API keys, DB credentials, and signing secrets be supplied to CI/CD pipelines?",
                "Committed inside .github/workflows/*.yml", "Stored in encrypted CI/CD Secrets and injected at runtime",
                "Hardcoded in README.md", "Printed via echo in build logs", 1,
                "Security", "Encrypted secrets keep credentials out of repository history and masked from logs."),
            q("Why pin Maven Wrapper (./mvnw) and lockfiles (package-lock.json) in CI?",
                "To guarantee reproducible builds with deterministic tool and dependency versions across local & CI runners",
                "To force upgrading to alpha packages daily", "To bypass compilation", "Because Linux lacks npm", 0,
                "Reproducibility", "Lockfiles and wrappers prevent 'works on my machine' drift."),
            q("What is the difference between Continuous Delivery and Continuous Deployment?",
                "Delivery keeps every commit deployable with manual approval to prod; Deployment automatically ships passing builds to prod",
                "Continuous Deployment forbids automated tests", "Continuous Delivery skips staging", "No difference", 0,
                "CD", "Automated tests + staging pipelines underpin both practices cleanly."),
            q("Why cache '~/.m2' and npm cache directories in CI runners?",
                "To avoid re-downloading hundreds of megabytes of unchanged dependencies on every run",
                "To skip running JUnit tests", "To share secrets between public repos", "To persist test database mutations", 0,
                "Pipeline Speed", "Dependency caching cuts CI feedback time significantly."),
            q("What is a Blue/Green or Canary deployment strategy?",
                "Renaming CSS classes", "Shifting traffic safely from old version (Blue) to verified new version (Green/Canary) with fast rollback",
                "Deleting backups before deploy", "Editing production code over SSH", 1,
                "Release Safety", "Gradual traffic shifting and instant rollback minimize user impact."),
            q("Why run database schema migrations (like Flyway) carefully to be backward-compatible during rolling deploys?",
                "Because old and new app instances run briefly side-by-side while traffic transitions",
                "Because Flyway cannot run twice", "Because MySQL refuses ALTER TABLE", "To avoid primary keys", 0,
                "Zero-Downtime DB", "Expand-and-contract migrations prevent running old instances from crashing mid-deploy."),
            q("What should happen immediately if a post-deploy smoke test or health check fails?",
                "Ignore logs for a week", "Halt rollout / roll back cleanly and alert the owning team",
                "Truncate user tables", "Disable HTTPS", 1,
                "Observability", "Automated verification + fast rollback protect production reliability.")
        );
    }

    private static List<QuestionDef> sqlOptimizationQuestions() {
        return List.of(
            q("Which type in MySQL EXPLAIN output usually indicates an unindexed full table scan needing attention on large tables?",
                "const", "eq_ref", "ref", "ALL", 3,
                "EXPLAIN Plans", "type = ALL means MySQL scans every row in the table rather than using an index."),
            q("Why can wrapping an indexed column in a function like 'WHERE YEAR(applied_at) = 2026' prevent index usage?",
                "MySQL refuses dates in WHERE", "Applying a function to the column makes the condition non-sargable, forcing a full scan instead of a range lookup",
                "YEAR() crashes InnoDB", "Dates cannot be indexed", 1,
                "Sargable Queries", "Rewrite as 'applied_at >= \"2026-01-01\" AND applied_at < \"2027-01-01\"' to leverage the index."),
            q("What is a 'covering index' (shown as 'Using index' in EXPLAIN Extra)?",
                "An index that includes all columns needed by a SELECT so MySQL answers the query without touching table heap rows",
                "An index placed on every column blindly", "A temporary disk table", "A disabled foreign key", 0,
                "Indexing", "Covering indexes eliminate secondary table lookups for read-heavy queries."),
            q("Why can leading wildcard patterns like \"WHERE title LIKE '%engineer'\" bypass standard B-Tree indexes?",
                "B-Trees are ordered by prefix; an unknown leading character prevents binary tree navigation",
                "Strings longer than 10 chars never index", "LIKE is case-sensitive always", "MySQL disables UTF-8 on LIKE", 0,
                "Text Search", "Prefix patterns ('eng%') use indexes; arbitrary substring searches benefit from FULLTEXT indexes."),
            q("What is the hidden cost of adding too many redundant indexes on a write-heavy table?",
                "SELECT queries become corrupted", "Every INSERT, UPDATE, and DELETE must update every affected B-Tree index, increasing write latency and disk usage",
                "Primary keys stop incrementing", "Joins stop returning rows", 1,
                "Trade-offs", "Indexes accelerate reads at the expense of write amplification and storage."),
            q("Why replace 'SELECT *' in hot paths with explicit column projections or targeted DTO queries?",
                "Returns useless large BLOB/TEXT payloads, wastes network bandwidth, and prevents covering index optimization",
                "SELECT * returns random order", "SQL standard bans *", "SELECT * bypasses WHERE", 0,
                "Projections", "Fetching only needed columns (especially skipping photo/resume BLOBs!) drastically cuts latency."),
            q("When a slow query performs 'Using filesort' on an ORDER BY, what helps eliminate the sort step?",
                "Increasing max_connections", "Matching the ORDER BY columns cleanly with the trailing columns of the active B-Tree index",
                "Replacing INNER JOIN with CROSS JOIN", "Deleting primary keys", 1,
                "Sorting", "Pre-sorted B-Tree index traversal avoids expensive memory/disk filesorts."),
            q("Why is keyset/cursor pagination ('WHERE id < :lastId LIMIT 20') faster than deep 'OFFSET 50000 LIMIT 20'?",
                "OFFSET still scans and discards the first 50,000 rows, whereas cursor seeks directly via index in O(log n)",
                "LIMIT is ignored without OFFSET", "MySQL caches OFFSET forever", "Cursor deletes older rows", 0,
                "Pagination", "Keyset pagination stays fast regardless of page depth."),
            q("What does InnoDB's Buffer Pool store in RAM?",
                "Compiled Java classes", "Hot table data and index pages to minimize slow disk I/O",
                "HTTP JWT secrets", "Browser cookies", 1,
                "Engine Internals", "High buffer pool hit ratios keep OLTP queries sub-millisecond."),
            q("How do you eliminate N+1 SQL round trips when rendering a list of 50 job postings with required skills?",
                "Run 50 individual queries inside a controller loop", "Batch-load skills with 'WHERE posting_id IN (:ids)' or JOIN FETCH in one query",
                "Store skills as comma strings only", "Disable Flyway", 1,
                "Batching", "Batch IN queries or JOIN FETCH turns 51 round trips into 1-2 efficient queries.")
        );
    }

    private static List<QuestionDef> genericEngineeringQuestions(String skillName) {
        return List.of(
            q("What is the primary purpose of verifying proficiency in " + skillName + " before technical interviews?",
                "Memorizing trivia only", "Applying core principles reliably in production design and debugging",
                "Avoiding code reviews", "Skipping automated tests", 1, skillName, "Hands-on engineering mastery pairs theory with debugging."),
            q("Which practice improves maintainability when building modules using " + skillName + "?",
                "Duplicating business logic across files", "Writing small cohesive units with clear contracts and tests",
                "Ignoring error paths", "Hardcoding credentials", 1, skillName, "Clear boundaries and tests make systems safe to evolve."),
            q("How should unexpected input errors be surfaced in backend or UI integrations?",
                "Silently swallowed without logs", "Validated early with clear actionable error states",
                "Displayed as raw stack traces to end users", "Retried infinitely", 1, skillName, "Early validation improves security and user clarity."),
            q("What makes peer code reviews most effective for " + skillName + " changes?",
                "Checking only whitespace", "Reviewing correctness, edge cases, readability, and security boundaries",
                "Merging without tests", "Rewriting unrelated files", 1, skillName, "Focused diffs and edge-case checks catch bugs before production."),
            q("When troubleshooting a production regression in " + skillName + ", what is the best first step?",
                "Change random config lines blindly", "Reproduce cleanly and inspect logs/metrics to isolate root cause",
                "Delete historical data", "Turn off monitoring", 1, skillName, "Measurement and reproduction beat guesswork."),
            q("Why decouple configuration (hosts, ports, credentials) from source code?",
                "To let the same artifact run cleanly across dev, staging, and production",
                "To make compilation slower", "To disable CI/CD", "To hide dependencies", 0, skillName, "Environment separation supports safe deploys."),
            q("What characterizes automated regression tests?",
                "Require manual clicking on every build", "Deterministic, repeatable, and fast to run before merge",
                "Depend on external random websites", "Skip assertions", 1, skillName, "Reliable tests provide rapid confidence."),
            q("Why prefer simple, direct implementations before premature abstraction?",
                "Simple code is easier to read, test, and refactor once real patterns emerge",
                "Abstractions cannot compile", "Performance is always slower with functions", "Version control breaks", 0, skillName, "Simplicity reduces bug surface area."),
            q("How does documentation alongside " + skillName + " code stay valuable?",
                "By repeating obvious variable names", "By explaining non-obvious design constraints, invariants, and setup steps",
                "By duplicating code lines in comments", "Never updating READMEs", 1, skillName, "Documenting 'why' saves future engineers hours."),
            q("Which habit completes a feature safely before marking a task done?",
                "Assume compilation equals correctness", "Run full unit/integration checks and verify end-to-end behavior in the target environment",
                "Skip negative test cases", "Leave temp files behind", 1, skillName, "End-to-end verification closes the loop cleanly.")
        );
    }
}
