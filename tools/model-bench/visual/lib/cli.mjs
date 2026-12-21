// The bench scripts' shared command-line reading: positional arguments, `--name=value` flags, the --finished list.
import { readFileSync } from 'node:fs';

export const positionals = (argv = process.argv) => argv.slice(2).filter((a) => !a.startsWith('--'));
/** The value of `--name=value` (everything after the first '=', so a value may itself hold '='), else `fallback`. */
export const flag = (name, fallback, argv = process.argv) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
/** The run ids named in --finished=<file> (one per line), or null when the flag is absent: every run counts. */
export const readFinished = (argv = process.argv) => {
  const file = flag('finished', undefined, argv);
  return file ? new Set(readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)) : null;
};
