#!/usr/bin/env node
// Mechanical checks on the lines a story added or changed. REVIEW sent half of its web stories
// back for exactly these (EPIC-03, EPIC-04); here they cost one command instead of a review loop.
//
//   - web: the mechanical part of apps/web/docs/patterns/08-file-roles.md and 09-styles.md;
//   - every layer, tests included: a comment line past the Prettier print width (Prettier
//     rewraps code, never comments);
//   - api and web, tests included: a lint warning or error on a line the story added or changed
//     (lint exits 0 with warnings, so nothing else stops them before REVIEW).
//
//   node scripts/pattern-check.mjs            lines changed since the active story's base_commit
//   node scripts/pattern-check.mjs <commit>   lines changed since <commit>
//   node scripts/pattern-check.mjs --all      every line of apps/web/src (existing code included)
//   node scripts/pattern-check.mjs --width    the comment width only
//   node scripts/pattern-check.mjs --gate     the comment width and the lint lines: what has no
//                                             exception (scripts/harness.mjs runs this after
//                                             TEST_FIRST and IMPLEMENTATION)
//
// It reads text, not types: a §8 or §9 line it prints is a breach unless the topic states the
// exception (e.g. the imperative API of a components/ui primitive, §8); a width or lint line has
// no exception. Exit 1 when it prints any.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';

const SRC = 'apps/web/src';
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const list = (...args) =>
  git(...args)
    .split('\n')
    .filter(Boolean);

const flags = process.argv.slice(2).filter((arg) => arg.startsWith('--'));
const all = flags.includes('--all');
const gate = flags.includes('--gate');
const widthOnly = flags.includes('--width') || gate;
const commit = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
const state = existsSync('docs/workflow/workflow-state.yaml')
  ? readFileSync('docs/workflow/workflow-state.yaml', 'utf8')
  : '';
const base = (!all && commit) || /^\s+base_commit:\s*['"]?([0-9a-f]+)/m.exec(state)?.[1] || 'HEAD';

const isCode = (path) =>
  /\.tsx?$/.test(path) &&
  !/\.spec\.|\.d\.ts$|\/generated\/|\/test\//.test(path) &&
  existsSync(path);
// Where a story writes TypeScript: the comment width is checked in all of it.
const ROOTS = ['apps/api/src', 'apps/api/test', SRC, 'packages'];
const everyUntracked = list('ls-files', '--others', '--exclude-standard', '--', ...ROOTS);
const untracked = everyUntracked.filter((path) => path.startsWith(`${SRC}/`));
const everyFile = [...list('ls-files', '--', SRC), ...untracked].filter(isCode);
const changed = all
  ? everyFile
  : [...list('diff', '--name-only', '--diff-filter=AMR', base, '--', SRC), ...untracked].filter(
      isCode,
    );

// Line numbers a story added or changed; null means every line.
function addedLines(path) {
  if (all || everyUntracked.includes(path)) return null;
  const lines = new Set();
  for (const [, start, count] of git('diff', '-U0', base, '--', path).matchAll(
    /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm,
  ))
    for (let line = +start; line < +start + +(count ?? 1); line += 1) lines.add(line);
  return lines;
}

const pascal = (name) => name.replace(/(^|-)(\w)/g, (_, __, letter) => letter.toUpperCase());
const camel = (name) => pascal(name).replace(/^./, (letter) => letter.toLowerCase());
const FUNCTION =
  /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+(\w+)|^(?:export\s+)?const\s+(\w+)\b[^=]*=\s*(?:async\s+)?(?:function\b|(?:\([^)]*\)|\w+)\s*(?::[^=]+)?=>)/;
const TYPE = /^(?:export\s+)?(?:type|interface)\s+(\w+)/;
const REACT_STATE = /\b(useState|useEffect|useLayoutEffect|useReducer)\(/;
const LITERAL = /(['"`])((?:(?!\1)[^\\\n])*)\1/g;

// A string that is a set of utility classes: four or more tokens (three is everyday layout such
// as `flex flex-col gap-2`), at least two of them compound (`gap-2`, `sm:flex`), none with a
// capital letter or the punctuation of a sentence.
function classSet(text) {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length < 4 || tokens.some((token) => !/^[a-z!@[-][a-z0-9:/.[\]()%!_-]*$/.test(token)))
    return null;
  if (tokens.filter((token) => /[-:]/.test(token)).length < 2) return null;
  return [...new Set(tokens)].sort().join(' ');
}

const styled = (path) => path.endsWith('.tsx') || /\/components\/ui\/[^/]+\.ts$/.test(path);
const classHomes = new Map();
for (const path of everyFile.filter(styled))
  readFileSync(path, 'utf8')
    .split('\n')
    .forEach((text, index) => {
      for (const [, , literal] of text.matchAll(LITERAL)) {
        const key = classSet(literal);
        if (!key) continue;
        if (!classHomes.has(key)) classHomes.set(key, []);
        classHomes.get(key).push({ path, line: index + 1 });
      }
    });

const findings = [];

// A comment line longer than the print width, unless nothing in it can move to the next line (a
// URL, a directive).
const WIDTH = JSON.parse(readFileSync('.prettierrc.json', 'utf8')).printWidth ?? 80;
const COMMENT = /^\s*(?:\/\/|\/\*|\*|\{\/\*)/;
const DIRECTIVE = /(?:eslint|oxlint|prettier|biome)-|@ts-|istanbul|c8 ignore|https?:\/\/\S+\s*$/;
const isSource = (path) =>
  /\.tsx?$/.test(path) && !/\.d\.ts$|\/generated\//.test(path) && existsSync(path);
const widthFiles = all
  ? []
  : [
      ...list('diff', '--name-only', '--diff-filter=AMR', base, '--', ...ROOTS),
      ...everyUntracked,
    ].filter(isSource);
for (const path of widthFiles) {
  const added = addedLines(path);
  readFileSync(path, 'utf8')
    .split('\n')
    .forEach((text, index) => {
      const length = [...text].length;
      if (length <= WIDTH || !COMMENT.test(text) || DIRECTIVE.test(text)) return;
      if (added === null || added.has(index + 1))
        findings.push(
          `${path}:${index + 1}  width  comment line of ${length} columns, the print width is ${WIDTH}: rewrap it, same words`,
        );
    });
}

// Lint findings on the lines a story added or changed. Each package runs its own linter on the
// changed files only; a linter that cannot run prints nothing here (the package's `lint` says why).
const LINTERS = [
  { dir: 'apps/web', filter: '@archipelago/web', args: ['eslint', '--format', 'json'] },
  { dir: 'apps/api', filter: '@archipelago/api', args: ['oxlint', '--type-aware', '-f', 'json'] },
];
function lintMessages({ dir, filter, args }, files) {
  let output = '';
  try {
    output = execFileSync('pnpm', ['--filter', filter, 'exec', ...args, ...files], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (error) {
    output = String(error.stdout ?? '');
  }
  let report;
  try {
    report = JSON.parse(output.slice(output.search(/[[{]/)));
  } catch {
    return [];
  }
  const eslint = (Array.isArray(report) ? report : []).flatMap((file) =>
    file.messages.map((message) => ({
      path: file.filePath.slice(file.filePath.lastIndexOf(`/${dir}/`) + 1),
      from: message.line,
      to: message.endLine ?? message.line,
      rule: message.ruleId ?? 'error',
      text: message.message,
    })),
  );
  const oxlint = (report.diagnostics ?? []).map((item) => ({
    path: `${dir}/${item.filename}`,
    from: item.labels?.[0]?.span?.line ?? 1,
    to: item.labels?.[0]?.span?.line ?? 1,
    rule: item.code ?? 'error',
    text: item.message,
  }));
  return [...eslint, ...oxlint];
}
const lintFiles = flags.includes('--width') && !gate ? [] : widthFiles;
for (const linter of LINTERS) {
  const files = lintFiles
    .filter((path) => path.startsWith(`${linter.dir}/`))
    .map((path) => path.slice(linter.dir.length + 1));
  if (!files.length) continue;
  const added = new Map();
  for (const message of lintMessages(linter, files)) {
    if (!added.has(message.path)) added.set(message.path, addedLines(message.path));
    const lines = added.get(message.path);
    let touched = lines === null;
    for (let line = message.from; !touched && line <= message.to; line += 1)
      touched = lines.has(line);
    if (touched)
      findings.push(
        `${message.path}:${message.from}  lint  ${message.rule}: ${message.text.replace(/\s+/g, ' ')}`,
      );
  }
}

for (const path of widthOnly ? [] : changed) {
  const added = addedLines(path);
  const local = path.slice(SRC.length + 1);
  const file = basename(path).replace(/\.tsx?$/, '');
  // A component lives in its folder's index.tsx (§8): the folder names it.
  const name = file === 'index' ? basename(dirname(path)) : file;
  const feature = /^features\/([^/]+)\//.exec(local)?.[1];
  const isHook = /(^|\/)hooks\/use-[^/]+$/.test(local);
  const isComponent = path.endsWith('.tsx') && /(^|\/)components\//.test(local);
  // A components/ui primitive may export its parts (DropdownMenu, DropdownMenuItem…).
  const isPrimitive = /^components\/ui\//.test(local);
  const isUtil = /(^|\/)utils\/[^/]+\.ts$/.test(local);
  const isTypes = name === 'types' || /^types\//.test(local);
  const report = (line, topic, message) =>
    (added === null || added.has(line)) && findings.push(`${path}:${line}  ${topic}  ${message}`);

  readFileSync(path, 'utf8')
    .split('\n')
    .forEach((text, index) => {
      const line = index + 1;
      const declared = FUNCTION.exec(text);
      const fn = declared?.[1] ?? declared?.[2];
      if (fn && isHook && fn !== camel(name))
        report(
          line,
          '§8',
          `a hook file declares only its hook: move \`${fn}\` (a helper to utils/, another hook to its own file)`,
        );
      if (fn && isComponent && fn !== pascal(name) && !(isPrimitive && /^[A-Z]/.test(fn)))
        report(
          line,
          '§8',
          `a component file declares only its component: move \`${fn}\` to the file its role names`,
        );
      const type = TYPE.exec(text)?.[1];
      if (type && feature && !isTypes && !(path.endsWith('.tsx') && type.endsWith('Props')))
        report(
          line,
          '§8',
          `type \`${type}\` belongs in types.ts (only <Component>Props stays next to a component)`,
        );
      const hook = REACT_STATE.exec(text)?.[1];
      if (hook && isComponent)
        report(line, '§8', `\`${hook}\` in a component: state and effects live in its hook`);
      if (isUtil && /\buse[A-Z]\w*\(/.test(text)) report(line, '§8', 'a React hook in a util');
      const deep = /from '@\/features\/([^/']+)\/([^']+)'/.exec(text);
      if (deep && deep[1] !== feature && !['server', 'client'].includes(deep[2]))
        report(
          line,
          '§8',
          `import past the index of features/${deep[1]}: use its index.ts (or server.ts, client.ts)`,
        );

      if (!styled(path)) return;
      if (/style=\{\{/.test(text)) report(line, '§9', '`style={{}}` is not used');
      for (const [, , literal] of text.matchAll(LITERAL)) {
        if (/#(?:[0-9a-f]{3}|[0-9a-f]{6})\b/i.test(literal) && !literal.startsWith('#'))
          report(line, '§9', `raw hex value in "${literal}": use a token of theme.css`);
        const twins = (classHomes.get(classSet(literal)) ?? []).filter(
          (home) => home.path !== path,
        );
        if (twins.length)
          report(
            line,
            '§9',
            `class set "${literal.trim()}" is also in ${twins[0].path}:${twins[0].line}${twins.length > 1 ? ` (+${twins.length - 1})` : ''}: a second use gets one home`,
          );
      }
    });
}

console.log(findings.join('\n') || 'pattern-check: nothing found');
console.log(
  widthOnly
    ? `\n${widthFiles.length} file(s) changed since ${base}; ${findings.length} line(s) to fix (a comment to rewrap, a lint finding)`
    : `\n${changed.length} file(s) of ${SRC} ${all ? 'in full' : `changed since ${base}`}, ${widthFiles.length} file(s) checked for comment width; ${findings.length} line(s) to fix or, for §8 and §9, to justify by an exception of the topic (apps/web/docs/patterns/08-file-roles.md, 09-styles.md)`,
);
process.exit(findings.length ? 1 : 0);
