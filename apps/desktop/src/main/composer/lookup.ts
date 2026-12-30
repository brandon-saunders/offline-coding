import { z } from 'zod'
import { slug, publicProblem, type PublicProblem } from '../../shared/problemSpec.ts'
import { Notice } from './storage.ts'
import { normalize } from './context.ts'

const item = z.object({
  questionFrontendId: z.string().regex(/^[1-9]\d{0,3}$/),
  title: z.string().max(148),
  titleSlug: slug,
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  isPaidOnly: z.boolean()
})
const detail = item.extend({
  content: z.string().max(80000).nullable(),
  topicTags: z.array(z.object({ name: z.string() })),
  codeSnippets: z.array(z.object({ langSlug: z.string(), code: z.string().max(8000) })).nullable(),
  exampleTestcaseList: z.array(z.string()).nullish()
})
export type Lookup = (
  keywords: string,
  signal: AbortSignal
) => Promise<PublicProblem | { question: string }>
export const offline =
  'Public details unavailable. Paste the problem number, title, signature, constraints and examples you can use.'
const endpoint = 'https://leetcode.com/graphql'
async function graphql(query: string, variables: object, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(endpoint, {
    method: 'POST',
    body: JSON.stringify({ query, variables }),
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'offline-leetcode'
    },
    redirect: 'error',
    credentials: 'omit',
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])
  })
  if (!response.ok || !response.body) throw new Notice(offline)
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let bytes = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 512000) throw new Notice(offline)
      chunks.push(value)
    }
  } finally {
    await reader.cancel()
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')).data
}
// The helper's two public GraphQL operations. Never follow a supplied link, use browser cookies or import HTML.
export const lookup: Lookup = async (keywords, signal) => {
  try {
    const result = z
      .object({ questionList: z.object({ data: z.array(item).max(20) }) })
      .parse(
        await graphql(
          'query q($f: QuestionListFilterInput) { questionList(categorySlug: "", limit: 20, skip: 0, filters: $f) {data {questionFrontendId title titleSlug difficulty isPaidOnly}}}',
          { f: { searchKeywords: keywords.replaceAll('-', ' ') } },
          signal
        )
      )
    const rows = result.questionList.data
    const exact = rows.filter(
      (p) =>
        p.questionFrontendId === String(Number(keywords)) ||
        [p.title, p.titleSlug].some((a) => normalize(a) === normalize(keywords))
    )
    const choices = exact.length || /^\d+$/.test(keywords) ? exact : rows
    if (!choices.length) return { question: offline }
    if (choices.length > 1)
      return {
        question:
          'Which LeetCode ID do you mean?\n\n' +
          choices
            .slice(0, 10)
            .map((p) => '- ' + p.questionFrontendId + '. ' + p.title + ' · ' + p.difficulty)
            .join('\n')
      }
    const candidate = choices[0]
    if (candidate.isPaidOnly) return { question: 'This is a premium problem. ' + offline }
    const { question: p } = z
      .object({ question: detail })
      .parse(
        await graphql(
          'query q($s:String!){question(titleSlug:$s){questionFrontendId title titleSlug difficulty isPaidOnly content topicTags{name} codeSnippets{langSlug code} exampleTestcaseList}}',
          { s: candidate.titleSlug },
          signal
        )
      )
    const signature = p.codeSnippets?.find((snippet) => snippet.langSlug === 'python3')?.code
    if (
      !signature ||
      !p.content ||
      p.isPaidOnly ||
      p.questionFrontendId !== candidate.questionFrontendId ||
      p.titleSlug !== candidate.titleSlug
    )
      return { question: offline }
    const statement = p.content
      .replace(/<sup(?:\s[^>]*)?>\s*/gi, '^')
      .replace(/<sub(?:\s[^>]*)?>\s*/gi, '_')
      .replace(/<\/(?:li|p|pre)>|<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&le;', '≤')
      .replaceAll('&ge;', '≥')
      .replaceAll('&minus;', '−')
      .replaceAll('&times;', '×')
      .replaceAll('&apos;', "'")
      .replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_, digits: string) =>
        String.fromCodePoint(/^x/i.test(digits) ? parseInt(digits.slice(1), 16) : Number(digits))
      )
      .replaceAll('&nbsp;', ' ')
      .replaceAll('&quot;', '"')
      .replaceAll('&amp;', '&')
    return publicProblem.parse({
      number: Number(p.questionFrontendId),
      slug: p.titleSlug,
      title: p.title,
      difficulty: p.difficulty,
      tags: p.topicTags.map((t) => t.name),
      signature,
      statement
    })
  } catch {
    signal.throwIfAborted()
    return { question: offline }
  }
}
