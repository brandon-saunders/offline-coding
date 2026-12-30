// Read text layers only. No rendering, forms, embedded programs or external requests.
import { parentPort, workerData } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'
globalThis.fetch = () => Promise.reject(new Error('External references disabled'))
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- Native module loaded directly by Node workers.
async function extract() {
  const { getDocumentProxy } = await import(pathToFileURL(workerData.loader).href)
  const pdf = await getDocumentProxy(workerData.bytes, {
    useWorkerFetch: false,
    useSystemFonts: false,
    disableFontFace: true,
    disableAutoFetch: true,
    disableStream: true,
    disableRange: true,
    isEvalSupported: false,
    stopAtErrors: true,
    verbosity: 0
  })
  try {
    if (pdf.numPages > workerData.limits.pages) return { error: 'Too many PDF pages.' }
    const pages = []
    let count = 0
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const data = await page.getTextContent()
      const text = data.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
        .join('')
        .trim()
      count += text.length
      if (count > workerData.limits.text) return { error: 'Too much extracted text.' }
      if (!text)
        return { error: 'Page ' + n + ' has no text layer. Attach a screenshot or paste its text.' }
      pages.push('[Page ' + n + ']\n' + text)
      page.cleanup()
    }
    return { text: pages.join('\n\n'), pages: pages.length }
  } finally {
    await pdf.loadingTask.destroy()
  }
}
extract().then(
  (value) => parentPort.postMessage(value),
  (error) =>
    parentPort.postMessage({
      error:
        error.name === 'PasswordException'
          ? 'Unlock the encrypted PDF first.'
          : 'Could not read this PDF. Check the file or paste its text.'
    })
)
