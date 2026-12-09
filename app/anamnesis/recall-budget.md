# Exact recall budgets and the operator tokenizer

`limit` is an integer 0..64 (default 10). Budget limits are nonnegative safe
integers. UTF-8 bytes and Unicode scalar counts apply to the exact canonical
JSON-lines `context_text`, including escaped content and record separators.
Malformed Unicode and unknown units reject. Token budgets require an installed
version/digest-pinned encoder. No encoder or model vocabulary ships enabled;
unconfigured/unknown IDs reject, never estimate. A trusted core caller can
supply a registry; the Node daemon loads the explicit operator installation
below. Requests select only an installed ID, never code, paths or assets.

The default output budget is 65536 UTF-8 bytes; set
`ANAMNESIS_RECALL_DEFAULT_BYTES` (0..1048576) to override it. Whole prospective
bundles must fit both that budget and the 1 MiB serialized RPC cap, including
duplicated structured/context fields and reserved envelope space. Final wire
encoding checks the actual cap again. Zero budget or zero limit yields an empty
context and a durable, empty Usage selection.

### Operator-installed exact tokenizer (Node)

Install one self-contained CommonJS **script bundle** and every required
vocabulary/WASM/data asset in operator-controlled local files. No dependencies
are added or downloaded by this loader. Bundle any JS dependencies ahead of
time using the operator's existing tools. Native addons, Node module imports,
network access and asynchronous encoder initialization are not supported.
The ABI is:

```js
module.exports.createEncoder = function (assets) {
  // assets is a name -> Uint8Array map of verified startup snapshots.
  // Initialize the actual exact tokenizer from its vocabulary/WASM assets here.
  // All required assets must be present; throw otherwise.
  return function encode(contextText) { return exactEncoder.encode(contextText).length; };
};
```

`exactEncoder` above denotes the operator's bundled implementation, not an
included library. Standard JS globals (including synchronous WebAssembly),
TextEncoder and TextDecoder are available. No require/import resolver, process,
filesystem or fetch API is provided. The VM is **not a security sandbox**: only
trusted deterministic operator code is allowed. Pin special-token behavior,
normalization and all encoder options in the executable, not mutable environment
or remote data. Empty context must count as zero. Output must be a synchronous,
nonnegative safe integer; negative, fractional, nonfinite, unsafe, string and
Promise counts reject without a Usage. No fallback units are allowed.

Set the server environment variable (not an RPC field):

```json
{"id":"my-encoder-v1@sha256:<manifest digest>","path":"/absolute/encoder.cjs","assets":[{"name":"vocabulary","path":"/absolute/vocabulary.bin"}]}
```

Both object shapes are strict. `assets` is mandatory (use `[]` when all data is
embedded), maximum 64 entries with unique ASCII names matching
`[A-Za-z0-9._-]{1,128}`; every path must be absolute. Missing files, omitted
assets under the old pin, unknown fields, unpinned IDs and digest mismatches
abort startup before the listening event. With no environment variable the
registry is empty. One configured encoder per daemon is supported.

Compute the lowercase SHA-256 manifest digest exactly as follows, using the
installed bytes, not paths or a claimed provider identity:

```js
const H = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = assets.slice().sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
  .map(asset => [asset.name, H(readFileSync(asset.path))]);
const digest = H(Buffer.from(JSON.stringify([
  'anamnesis-tokenizer-v1', H(readFileSync(encoderPath)), manifest
])));
```

`createHash` and `readFileSync` come from `node:crypto` and `node:fs` in this
operator-side snippet. Append this digest to the versioned name as `@sha256:`.
The aggregate pins the executable and named asset bytes; changing either
requires a new ID. Paths may relocate without changing identity. Startup reads
and hashes snapshots, then executes those same code bytes and supplies those
same asset bytes; changing disk files afterward does not change the running
registry. Restart to apply a new installation. The operator is responsible for
matching the claimed model vocabulary and keeping code/assets deterministic.

Limits: script 16 MiB, total assets 256 MiB, script/factory initialization 5 s
each, each count invocation 1 s. Oversized files, initialization errors and
runtime failures reject, never estimate. Counting receives only the complete
prospective canonical JSON-lines text, maximum 1 MiB UTF-8, never raw payloads
or a nominal-budget-sized allocation. Cross-record merges therefore work.
The unchanged full serialized RPC cap also applies. The synchronous provider
must fit these bounds; this is not a general native-tokenizer hosting service.

`tokenizer.fixture.cjs` and its vocabulary are an exact **synthetic byte-token
vocabulary with explicit merges**, including `}\n{` across record boundaries.
They prove loader/packing contracts only, not any real model vocabulary or
semantic quality. No production vocabulary conformance claim is made.
