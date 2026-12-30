import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { Notice } from '../storage.ts'

export const issuer = 'https://auth.openai.com'
export const resource = 'https://api.openai.com/v1'
export const planScope = 'chatgpt.tokens.use.direct'
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'))
export async function verifyIdentity(
  token: string,
  client: string,
  nonce?: string
): Promise<{ sub: string; label: string }> {
  const { payload } = await jwtVerify(token, keys, {
    issuer,
    audience: client,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'sub', 'iat']
  })
  if (!payload.sub || (nonce && nonce !== payload.nonce))
    throw new Notice('Invalid sign-in identity. Try again.')
  return {
    sub: payload.sub,
    label: typeof payload.email === 'string' ? payload.email : 'ChatGPT account'
  }
}

export interface Registration {
  host: string
  client?: string
}
interface Callback {
  client: string
  code: string
  redirect: string
  verifier: string
  nonce: string
}
function random(): string {
  return randomBytes(32).toString('base64url')
}

export function checkCallback(
  url: URL,
  state: string,
  client?: string
): { client: string; code: string } {
  const params = url.searchParams
  for (const field of ['state', 'code', 'client_id', 'error', 'iss']) {
    if (params.getAll(field).length > 1) throw new Notice('Invalid sign-in callback.')
  }
  if (params.get('state') !== state || (params.has('iss') && params.get('iss') !== issuer))
    throw new Notice('Invalid sign-in callback.')
  if (params.has('error')) throw new Notice('Sign-in was declined. No new access was granted.')
  const code = params.get('code')
  const issued = params.get('client_id') ?? client
  if (
    !code ||
    !issued ||
    !/^[\w.-]{3,256}$/.test(issued) ||
    issued === 'dynamic_agent_client' ||
    (client && issued !== client)
  )
    throw new Notice('This sign-in does not match the pending connection.')
  return { client: issued, code }
}

export async function authorize(
  registration: Registration,
  open: (url: string) => Promise<void>,
  signal: AbortSignal
): Promise<Callback> {
  const verifier = random(),
    state = random(),
    nonce = random()
  signal.throwIfAborted()
  const server = createServer()
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening', { signal })
    const address = server.address()
    if (!address || typeof address === 'string') throw new Notice('Could not listen for sign-in.')
    const redirect = 'http://127.0.0.1:' + address.port + '/auth/callback'
    const endpoint = new URL(issuer + '/api/accounts/authorize')
    endpoint.search = new URLSearchParams({
      client_id: registration.client ?? 'dynamic_agent_client',
      ...(!registration.client ? { agent_name_hint: 'Offline Coding' } : {}),
      ext_agent_host_id: registration.host,
      response_type: 'code',
      redirect_uri: redirect,
      scope: 'openid profile email offline_access resource.invoke ' + planScope,
      resource,
      state,
      nonce,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url')
    }).toString()
    return await new Promise<Callback>((resolve, reject) => {
      const cancel = (): void => reject(new Notice('Sign-in canceled or timed out.'))
      signal.addEventListener('abort', cancel, { once: true })
      server.once('close', () => signal.removeEventListener('abort', cancel))
      server.on('request', (req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('Referrer-Policy', 'no-referrer')
        if (
          req.method !== 'GET' ||
          req.headers.host !== new URL(redirect).host ||
          !req.url?.startsWith('/auth/callback?')
        ) {
          res.writeHead(404).end()
          return
        }
        const url = new URL(req.url, redirect)
        if (url.searchParams.get('state') !== state) {
          res.writeHead(400).end('Invalid sign-in attempt.')
          return
        }
        try {
          const callback = checkCallback(url, state, registration.client)
          res.end('Return to Offline Coding to check your connection.')
          resolve({ ...callback, redirect, verifier, nonce })
        } catch (error) {
          res.writeHead(400).end('Sign-in did not finish. Return to Offline Coding.')
          reject(error)
        }
      })
      void open(endpoint.href).catch(reject)
    })
  } finally {
    server.close()
    server.closeAllConnections()
  }
}
