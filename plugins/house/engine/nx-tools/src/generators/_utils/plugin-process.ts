// A WORKSPACE'S NX PLUGIN, ASKED IN A PROCESS OF ITS OWN — so it is loaded as what is installed on disk now, the way
// Nx itself would load it.
//
// The generator process cannot answer that. A generator that needs a package the workspace lacks has Nx fetch it into
// a temporary folder (`ensurePackage`), put that folder on NODE_PATH and resolve from it; Node keeps the resolution, so
// the same process goes on loading the temporary copy after the install put a real one in the workspace — a copy whose
// `import()` of its peers (which ignores NODE_PATH) then fails. This file is both halves: the caller, and the process it
// forks.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

export interface PluginResult {
  projects?: Record<string, { targets?: Record<string, unknown> }>;
}

/** A plugin loaded in its own process: what it looks for, and what it infers from the files found. */
export interface WorkspacePlugin {
  pattern: string;
  createNodes(files: string[], options: unknown, context: unknown): Promise<Array<[string, PluginResult]>>;
}

type Request = { load: { root: string; name: string } } | { createNodes: { files: string[]; options: unknown; context: unknown } };
interface Reply {
  value?: unknown;
  /** The load or the run threw: its message, and for Nx's aggregate error the first inner ones. */
  error?: string;
}

/** Why loading failed, apart from why a run did: the two are reported differently. */
export class PluginLoadError extends Error {}

const INNER_SHOWN = 2;
const INNER_LENGTH = 300;

/** An error in one line. Nx's `AggregateCreateNodesError` says only "Failed to create nodes"; what failed is in `errors`. */
function explain(error: unknown): string {
  const { message, errors } = error as { message?: string; errors?: Array<[string | null, Error]> };
  const inner = (errors ?? [])
    .slice(0, INNER_SHOWN)
    .map(([, cause]) => String(cause?.message ?? cause).trim().split('\n')[0].slice(0, INNER_LENGTH));
  const more = (errors?.length ?? 0) > INNER_SHOWN ? `; and ${errors!.length - INNER_SHOWN} more` : '';
  return `${message ?? String(error)}${inner.length ? ` (${inner.join('; ')}${more})` : ''}`;
}

/** Run `use` against the plugin `name` as the workspace at `root` has it installed. */
export async function withWorkspacePlugin<T>(root: string, name: string, use: (plugin: WorkspacePlugin) => Promise<T>): Promise<T> {
  // NODE_PATH is where Nx's temporary fetches are; what the workspace installed needs none of it.
  const { NODE_PATH: _fetched, ...env } = process.env;
  const child = fork(__filename, [], { cwd: root, env, execArgv: [] });
  const ask = (request: Request): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const gone = (code: number | null, signal: string | null) =>
        reject(new Error(`the process that ran it ended without an answer (${signal ?? `exit ${code}`})`));
      child.once('exit', gone);
      child.once('message', (reply: Reply) => {
        child.removeListener('exit', gone);
        if (reply.error === undefined) resolve(reply.value);
        else reject(new Error(reply.error));
      });
      child.send(request);
    });
  try {
    let pattern: string;
    try {
      pattern = (await ask({ load: { root, name } })) as string;
    } catch (error) {
      throw new PluginLoadError((error as Error).message);
    }
    return await use({
      pattern,
      createNodes: (files, options, context) => ask({ createNodes: { files, options, context } }) as Promise<Array<[string, PluginResult]>>,
    });
  } finally {
    // A plugin may leave watchers or servers open; the answer is in, so the process is done.
    child.kill();
  }
}

type CreateNodes = [string, (files: string[], options: unknown, context: unknown) => Promise<unknown>];

/** The forked half: load once, then run. */
function serve(): void {
  let createNodes: CreateNodes;
  let root: string;
  const answer = async (request: Request): Promise<unknown> => {
    if ('load' in request) {
      root = request.load.root;
      const require = createRequire(join(root, 'package.json'));
      // Where Nx looks for a plugin: its own installation (a wrapper-hosted repo), then the workspace.
      const loaded = require(require.resolve(request.load.name, { paths: [join(root, '.nx', 'installation'), root] }));
      createNodes = loaded.createNodesV2 ?? loaded.createNodes;
      if (!createNodes) throw new Error('it exports no createNodes, so what it infers cannot be read');
      return createNodes[0];
    }
    const { files, options, context } = request.createNodes;
    // From the workspace root, as Nx runs a plugin: @nx/vitest resolves the specs it splits against the working directory.
    if (files.length) process.chdir(root);
    return createNodes[1](files, options, context);
  };
  process.on('message', (request: Request) => {
    answer(request).then(
      (value) => process.send!({ value } satisfies Reply),
      (error) => process.send!({ error: explain(error) } satisfies Reply),
    );
  });
}

if (require.main === module) serve();
