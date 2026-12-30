import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AppState } from '../../shared/coding.ts'
import type { ProblemSpec } from '../../shared/problemSpec.ts'
import { isolated, helpers, type Evaluation } from '../coding/isolation.ts'
import { infer, type Services } from './coordinator.ts'
import { authorize, current, effective } from './permissions.ts'
import { destination, type Destination } from './destination.ts'
import { link } from './context.ts'
import { lesson, suite, packageCode, type Lesson, type Suite } from './packageCode.ts'
import { packageFiles, related } from './packageDocs.ts'
import { boundaries, structured } from './route.ts'
import { Notice } from './storage.ts'

const guidelines = [
  boundaries,
  'Produce only strict JSON for the approved specification. Never change the examples, constraints, signature or output contract. All checks run offline in restricted CPython. No I/O, dynamic execution, system access, external references, or test framework calls.',
  'If a method both changes a named argument in place and returns a value, the app combines both outputs. Each expected value must be an object with returned and mutated fields, as in the examples. For valid comparison, check both the return value and the required part of the mutated argument.',
  'An implementation object has keys imports (array of simple Python import lines), bodies (array of Python method bodies, exactly one per method in order, no signature or leading indentation, indent nested blocks by four spaces), time and space (concise complexity strings). self is implicit. Use modern annotations. Only import standard collections, bisect, heapq, functools, itertools, math, operator, random, re, string, copy, typing, statistics, decimal or fractions. For linked lists and trees, the app provides ListNode and TreeNode and converts example lists. Use plain prose with no links or code fences.'
].join('\n')
const guideInstructions =
  guidelines +
  '\nWrite one optimized solution and a complete learning guide. Return an object with keys reference (implementation object), pattern (short label), prerequisites, reframing, signals, pitfall, invariant, trace (work example 1 step by step), blueprint (algorithm and why it works), edges, recall (questions), hints. Each prose section must be specific and self-contained.'
const testInstructions =
  guidelines +
  '\nIndependently derive a simple brute-force oracle and complete test contract. Return an object with keys oracle (implementation object using a different algorithm from the likely optimized answer), baseline (explain the oracle), boundaries (array of 3 to 20 distinct non-example cases, each {id:kebab-case string,args:array,expected:value,ops:design-only array}), constraints (Python body of in_bounds(args, ops), returns a boolean validating constraints), small (Python body of small_case(rng), uses supplied random.Random, returns a dict with key "args", also "ops" for design, with diverse small valid inputs), large (Python body of large_case(), returns a dict with "args", "expected" derived independently and "ops" if needed, near upper constraint), largeMin (integer lower bound on realistic large case length, operation count or magnitude). Bodies are unindented, no imports. Cases use raw JSON list representations of nodes. If comparison is valid, also include valid (body of valid_answer(args, expected, output) returning a boolean and rejecting invalid results) and invalidOutputs (one invalid output per approved example). Do not access the learner implementation.'

export interface Verified {
  spec: ProblemSpec
  dest: Destination
  files: Record<string, string>
  count: number
  ms: number
}
export async function verify(
  assets: string,
  root: string,
  catalog: AppState,
  spec: ProblemSpec,
  dest: Destination,
  guide: Lesson,
  checks: Suite,
  signal: AbortSignal,
  update: (step: string) => void
): Promise<Verified> {
  const template = readFileSync(join(assets, 'package_tests.py'), 'utf8')
  const code = packageCode(spec, dest, guide, checks, template)
  const files = packageFiles(catalog, spec, dest, guide, checks, code)
  const shared = await helpers(root)
  const execute = async (source: string, debug = false): Promise<Evaluation> => {
    signal.throwIfAborted()
    const result = await isolated(
      assets,
      {
        ...shared,
        'problem.py': source,
        'test_problem.py': code.tests + (debug ? '\n\n' + code.debug : '')
      },
      debug ? 'run' : 'submit',
      signal
    )
    signal.throwIfAborted()
    return result
  }
  update('Check the reference, constraints and independent oracle')
  const reference = await execute(code.reference)
  if (
    reference.status !== 'Accepted' ||
    reference.total !== code.total ||
    reference.passed !== code.total
  )
    throw new Notice(
      'Reference checks failed · ' +
        reference.status +
        (reference.failedAt ? ' · test ' + reference.failedAt : '') +
        '. Correct the specification or generate again.'
    )
  if ((reference.suiteMs ?? Infinity) >= 5000)
    throw new Notice(
      'Verification exceeded the five-second suite target. Generate a more efficient package.'
    )
  update('Check the blank starter and failure reports')
  const blank = await execute(code.stub)
  if (
    blank.status !== 'NotImplementedError' ||
    blank.recorded !== code.total ||
    blank.total !== code.total ||
    blank.passed !== 0 ||
    !/INPUT:[\s\S]*EXPECTED:[\s\S]*OUTPUT:/.test(blank.failure ?? '')
  )
    throw new Notice('The starter did not report every failure correctly. Nothing was installed.')
  update('Check the examples and debug block')
  const examples = await execute(code.reference, true)
  const expected = spec.examples.length + 1 + Number(spec.comparison === 'valid')
  if (
    examples.status !== 'Examples passed' ||
    examples.total !== expected ||
    examples.passed !== expected ||
    examples.cases.length !== spec.examples.length
  )
    throw new Notice(
      'Example or validation checks failed. Correct the input and output rules before retrying.'
    )
  return { spec, dest, files, count: reference.total, ms: reference.suiteMs! }
}

export function generator(
  assets: string,
  root: string,
  install: (value: Verified) => AppState
): NonNullable<Services['generate']> {
  return async (s, step, spec, dest) => {
    if (effective(s, step.agent, 'install') === 'never')
      throw new Notice('Verified additions are disabled. The approved specification was kept.')
    if (!s.allowed(step.agent, 'statement'))
      throw new Notice('Enable statement access for Manager to generate this package.')
    const { chat, turn, signal } = s
    const intake = chat.intake!
    const revision = intake.approved!
    const input = JSON.stringify({ approvedRevision: revision, spec })
    const ask = async (instructions: string): Promise<string> =>
      infer(s, step.agent, {
        instructions: instructions + '\n' + step.agent.instructions,
        input,
        structured: true
      })
    const guide = structured(await ask(guideInstructions), lesson)
    current(s)
    // A fresh request receives only the agreed spec. It cannot copy the proposed reference implementation.
    const checks = structured(await ask(testInstructions), suite)
    current(s)
    const index =
      turn.activity.push({
        name: 'Verify package',
        details: 'Isolated Python',
        status: 'working'
      }) - 1
    const ready = await verify(
      assets,
      root,
      s.catalog!,
      spec,
      dest,
      guide,
      checks,
      signal,
      (label) => {
        turn.activity[index].details = label
        s.notify()
      }
    )
    turn.activity[index].status = 'done'
    await authorize(
      s,
      step.agent,
      'install',
      step.text,
      {
        title: 'Install ' + spec.title + '?',
        detail: [
          spec.source === 'project' ? 'Original exercise' : (spec.company ?? 'LeetCode'),
          spec.topic,
          spec.difficulty,
          ready.count + ' tests passed in ' + (ready.ms / 1000).toFixed(2) + 's',
          'Revision ' + revision + ' · ' + dest.shortcut,
          'Starter, examples and reference verified. Only this desktop library will change.'
        ].join('\n'),
        preview: Object.keys(ready.files).join('\n'),
        accept: 'Install problem'
      },
      true
    )
    // Installation depends on the approved revision and catalog, not an unrelated editor.
    const catalog = await s.services.workspace!.load()
    current(s)
    if (JSON.stringify(related(catalog, spec)) !== JSON.stringify(related(s.catalog!, spec)))
      throw new Notice('Related problems changed. Verify again to refresh the learning guide.')
    if (
      chat.intake !== intake ||
      intake.approved !== revision ||
      intake.revisions.length !== revision ||
      JSON.stringify(destination(catalog, spec)) !== JSON.stringify(dest)
    )
      throw new Notice('The approval or destination changed. Verify again.')
    const state = install(ready)
    const entry = state.problems.find((p) => p.key === dest.key && p.runCommand === dest.shortcut)
    if (!entry) throw new Notice('The installed problem could not be verified. Check Tracker.')
    delete chat.intake
    delete chat.clarification
    turn.explicit = entry.key
    turn.receipts.push(
      'Installed · ' +
        entry.title +
        ' · ' +
        ready.count +
        ' tests\n' +
        dest.folder +
        ' · ' +
        entry.runCommand +
        '\nNo submissions or progress recorded.'
    )
    turn.answer += 'Open ' + link(entry) + '.'
    turn.explicit = entry.key
    s.catalog = state
    s.checkpoint()
    await s.services.workspace!.send({ type: 'refresh' })
  }
}
