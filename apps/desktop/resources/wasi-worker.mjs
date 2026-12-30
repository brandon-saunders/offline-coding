/* eslint-disable @typescript-eslint/explicit-function-return-type -- Loaded as a native Node worker. */
import { parentPort, workerData } from 'node:worker_threads'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const { entry, assets, inputs, mode } = workerData
const load = createRequire(entry)
const { unzipSync } = load('fflate')
const { WASI, wasi, File, OpenFile, Directory, PreopenDirectory, ConsoleStdout } = load(
  '@bjorn3/browser_wasi_shim'
)
const limit = 512 * 1024
class Excess extends Error {}

// The pinned wasm32 module has a single, unbounded memory with an initial
// 640 pages. Require that exact section, then cap it at 4096 pages (256 MiB).
function boundedModule(data) {
  const offset = 13103
  const before = Buffer.from([5, 4, 1, 0, 128, 5])
  if (!before.equals(data.subarray(offset, offset + before.length)))
    throw new Error('Unrecognized memory declaration')
  return new WebAssembly.Module(
    Buffer.concat([
      data.subarray(0, offset),
      Buffer.from([5, 6, 1, 1, 128, 5, 128, 32]),
      data.subarray(offset + before.length)
    ])
  )
}

function runtime() {
  const root = new Map()
  const mount = (key, bytes) => {
    const names = key.split('/')
    const filename = names.pop()
    if (!filename) return
    let dir = root
    for (const part of names) {
      if (!dir.has(part)) dir.set(part, new Directory(new Map()))
      dir = dir.get(part).contents
    }
    dir.set(filename, new File(bytes, { readonly: true }))
  }
  const manifest = JSON.parse(readFileSync(join(assets, 'python-runtime.json'), 'utf8'))
  let python
  for (const [name, [, hash]] of Object.entries(manifest)) {
    const zip = readFileSync(join(assets, 'protected', name))
    if (createHash('sha256').update(zip).digest('hex') !== hash) throw new Error('Runtime mismatch')
    for (const [key, bytes] of Object.entries(unzipSync(zip))) {
      if (key === 'python.wasm') python = boundedModule(bytes)
      else if (key.endsWith('.py'))
        mount((name === 'python.zip' ? 'usr/local/' : 'site/') + key, bytes)
    }
  }
  mount('usr/local/lib/python3.15/lib-dynload/.empty', [])
  mount('coding_runner.py', readFileSync(join(assets, 'coding_runner.py')))
  for (const [name, source] of Object.entries(inputs)) mount(name, Buffer.from(source))
  return { python, root }
}

// No Node WASI, OS descriptors, host directories, writable files, process,
// JavaScript or socket bridge is provided to the guest, even for pytest.
function run({ python, root }) {
  let remaining = limit
  const output = []
  const channel = (save) =>
    new ConsoleStdout((bytes) => {
      remaining -= bytes.length
      if (remaining < 0) throw new Excess()
      if (save && bytes.length) output.push(Buffer.from(bytes))
    })
  // Frame stdout separately from guest logs. This marker is visible inside
  // the guest. Completion is enforced by the host, never by a secret in Python.
  const end = 'END-' + randomUUID()
  const guest = new WASI(
    [
      '/python',
      '-B',
      '-I',
      '-S',
      '-c',
      'import sys;sys.path[0:0]=["/site","/"];import runpy;runpy.run_path("/coding_runner.py",run_name="__main__");print(' +
        JSON.stringify(end) +
        ')',
      '/',
      '.',
      mode
    ],
    ['PYTEST_DISABLE_PLUGIN_AUTOLOAD=1'],
    [
      new OpenFile(new File([], { readonly: true })),
      channel(true),
      channel(false),
      new PreopenDirectory('/', root)
    ],
    { debug: false }
  )
  const api = guest.wasiImport
  const allowed = new Set([
    'args_get',
    'args_sizes_get',
    'environ_get',
    'environ_sizes_get',
    'clock_res_get',
    'clock_time_get',
    'fd_advise',
    'fd_close',
    'fd_fdstat_get',
    'fd_filestat_get',
    'fd_pread',
    'fd_prestat_get',
    'fd_prestat_dir_name',
    'fd_read',
    'fd_readdir',
    'fd_seek',
    'fd_tell',
    'fd_write',
    'path_filestat_get',
    'path_open',
    'path_readlink',
    'sched_yield',
    'random_get'
  ])
  const imports = Object.create(null)
  for (const { name, module, kind } of WebAssembly.Module.imports(python)) {
    if (module !== 'wasi_snapshot_preview1' || kind !== 'function')
      throw new Error('Unexpected host import')
    imports[name] = allowed.has(name) ? api[name] : () => wasi.ERRNO_PERM
  }
  // The pinned interpreter returns normally from _start. WASI.start otherwise
  // treats a guest calling proc_exit(0) as successful, even during collection.
  imports.proc_exit = () => {
    throw new Error('Premature Python exit')
  }
  imports.path_open = (...args) => {
    if (args[4] & ~wasi.OFLAGS_DIRECTORY || args[5] & BigInt(wasi.RIGHTS_FD_WRITE))
      return wasi.ERRNO_PERM
    if (guest.fds.length >= 8192) return wasi.ERRNO_MFILE
    return api.path_open(...args)
  }
  imports.fd_write = (fd, ptr, count, result) => {
    if (fd !== 1 && fd !== 2) return wasi.ERRNO_PERM
    if (count > 1024) throw new Excess()
    const memory = new DataView(guest.inst.exports.memory.buffer)
    for (let i = 0; i < count; i++)
      if (memory.getUint32(ptr + 8 * i + 4, true) > remaining) throw new Excess()
    return api.fd_write(fd, ptr, count, result)
  }
  const instance = new WebAssembly.Instance(python, { wasi_snapshot_preview1: imports })
  const status = guest.start(instance)
  if (status !== 0) return { error: 'exit' }
  const response = Buffer.concat(output).toString('utf8').trimEnd()
  if (!response.endsWith('\n' + end)) return { error: 'exit' }
  return {
    json: response.slice(0, -end.length),
    memory: instance.exports.memory.buffer.byteLength
  }
}

let executing = false
try {
  const rt = runtime()
  executing = true
  parentPort.postMessage(run(rt))
} catch (error) {
  parentPort.postMessage({
    error: !executing ? 'unavailable' : error instanceof Excess ? 'output' : 'exit'
  })
}
