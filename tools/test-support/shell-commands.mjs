/**
 * The COMMANDS a POSIX/bash script runs: every word in command position, with its arguments — what the test of
 * `.devcontainer/house.runs.json` compares the declaration against, so a generated script cannot start a program the
 * manifest does not list.
 *
 * A small reader, not a shell: it follows quotes, comments, `$( … )`, heredocs, `case` patterns, redirections,
 * function definitions and the prefixes that run another command (`sudo`, `env`, `$as_root`). That is the grammar the
 * house's templates use. Text inside quotes is never a command, so a message that SAYS `curl …` is not one.
 * (A command string handed to another interpreter — `node -e`, `awk` — is that interpreter's, not the shell's.)
 */

const KEEPS_COMMAND_POSITION = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', 'time']);
const CLOSES = new Set(['fi', 'done', 'esac', '}']);
/** Words that run the word after them. */
const PREFIXES = new Set(['sudo', 'env', 'exec', '$as_root']);

/** @returns {{ commands: { name: string, args: string[] }[], functions: Set<string> }} */
export function shellCommands(script) {
  const commands = [];
  const functions = new Set();
  const heredocs = [];
  let i = 0;
  const at = (s) => script.startsWith(s, i);

  const skipHeredocs = () => {
    while (heredocs.length) {
      const end = heredocs.shift();
      while (i < script.length) {
        const nl = script.indexOf('\n', i);
        const line = script.slice(i, nl === -1 ? script.length : nl);
        i = nl === -1 ? script.length : nl + 1;
        if (line.trim() === end) break;
      }
    }
  };
  const singleQuoted = () => {
    const end = script.indexOf("'", i + 1);
    i = end === -1 ? script.length : end + 1;
  };
  const dollar = () => {
    if (at('$((')) {
      let depth = 0;
      for (i += 1; i < script.length; i++) {
        if (script[i] === '(') depth++;
        else if (script[i] === ')' && --depth === 0) break;
      }
      i++;
    } else if (at('$(')) {
      i += 2;
      list(')');
    } else if (at('${')) {
      i += 2;
      while (i < script.length && script[i] !== '}') piece();
      i++;
    } else i++;
  };
  const doubleQuoted = () => {
    i++;
    while (i < script.length && script[i] !== '"') {
      if (script[i] === '\\') i += 2;
      else if (script[i] === '$') dollar();
      else if (script[i] === '`') backticks();
      else i++;
    }
    i++;
  };
  const backticks = () => {
    i++;
    list('`');
  };
  /** One unit of a word. */
  const piece = () => {
    if (script[i] === '\\') i += 2;
    else if (script[i] === "'") singleQuoted();
    else if (script[i] === '"') doubleQuoted();
    else if (script[i] === '$') dollar();
    else if (script[i] === '`') backticks();
    else i++;
  };
  const word = () => {
    const start = i;
    while (i < script.length && !/[\s;&|()<>]/.test(script[i])) {
      if (script[i] === '`') break;
      piece();
    }
    return script.slice(start, i);
  };
  const blanks = () => {
    while (script[i] === ' ' || script[i] === '\t' || at('\\\n')) i += at('\\\n') ? 2 : 1;
  };
  const unquote = (w) => w.replace(/^"(.*)"$/s, '$1').replace(/^'(.*)'$/s, '$1');

  /** A list of commands, up to `close` (`)`, a backtick, or the end). */
  function list(close) {
    let commandPosition = true;
    let current;
    let cases = 0;
    let pattern = false;
    const separate = () => {
      commandPosition = true;
      current = undefined;
    };
    while (i < script.length) {
      blanks();
      const c = script[i];
      if (c === undefined) break;
      if (c === close && (c !== ')' || !pattern)) {
        i++;
        return;
      }
      if (c === '#') {
        while (i < script.length && script[i] !== '\n') i++;
      } else if (c === '\n') {
        i++;
        skipHeredocs();
        if (!pattern) separate();
      } else if (pattern) {
        if (c === ')') {
          i++;
          pattern = false;
          separate();
        } else if (c === '|' || c === '(') i++;
        else if (word() === 'esac') {
          cases--;
          pattern = false;
          commandPosition = false;
        }
      } else if (at(';;')) {
        i += 2;
        separate();
        pattern = cases > 0;
      } else if (c === ';' || c === '|' || (c === '&' && script[i + 1] !== '>')) {
        i++;
        separate();
      } else if (c === '(') {
        i++;
        list(')');
        commandPosition = false;
      } else if (c === ')') {
        i++;
      } else if (c === '<' || c === '>' || at('&>')) {
        if (at('<<') && !at('<<<')) {
          i += at('<<-') ? 3 : 2;
          blanks();
          heredocs.push(word().replace(/['"\\]/g, ''));
        } else {
          while (/[<>&]/.test(script[i] ?? '')) i++;
          blanks();
          word();
        }
      } else {
        const text = word();
        if (text === '') {
          i++;
          continue;
        }
        if (/^\d+$/.test(text) && /[<>]/.test(script[i] ?? '')) continue;
        if (!commandPosition) {
          current?.args.push(unquote(text));
          continue;
        }
        const name = unquote(text);
        if (script.slice(i).match(/^[ \t]*\(\)/)) {
          functions.add(name);
          i = script.indexOf(')', i) + 1;
        } else if (KEEPS_COMMAND_POSITION.has(name)) continue;
        else if (CLOSES.has(name)) {
          if (name === 'esac') cases--;
          commandPosition = false;
        } else if (name === 'for') {
          while (i < script.length && script[i] !== ';' && script[i] !== '\n') {
            blanks();
            if (script[i] !== ';' && script[i] !== '\n') piece();
          }
        } else if (name === 'case') {
          blanks();
          word();
          blanks();
          word(); // in
          cases++;
          pattern = true;
        } else if (/^[A-Za-z_]\w*\+?=/.test(text)) continue;
        else {
          current = { name, args: [] };
          commands.push(current);
          // A prefix runs the next word (past its own flags and assignments).
          if (PREFIXES.has(name)) {
            for (;;) {
              blanks();
              const next = script.slice(i).match(/^(-\w+|[A-Za-z_]\w*=\S*)/);
              if (!next) break;
              i += next[0].length;
            }
          } else commandPosition = false;
        }
      }
    }
  }

  list(undefined);
  // `find … -exec <program>` starts it too.
  for (const { name, args } of [...commands]) {
    if (name === 'find') args.forEach((arg, index) => arg === '-exec' && commands.push({ name: args[index + 1], args: args.slice(index + 2) }));
  }
  return { commands, functions };
}
