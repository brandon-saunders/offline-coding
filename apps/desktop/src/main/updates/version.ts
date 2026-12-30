const part = /^(0|[1-9]\d{0,7})$/

export function versionParts(version: string): number[] {
  const parts = version.split('.')
  if (parts.length !== 3 || parts.some((value) => !part.test(value)))
    throw new Error('Use a stable version such as 1.0.0.')
  return parts.map(Number)
}

export function newer(candidate: string, current: string): boolean {
  const left = versionParts(candidate)
  const right = versionParts(current)
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return left[i] > right[i]
  }
  return false
}

export function nextVersion(current: string, request = 'patch'): string {
  const [major, minor, patch] = versionParts(current)
  const next =
    request === 'major'
      ? [major + 1, 0, 0].join('.')
      : request === 'minor'
        ? [major, minor + 1, 0].join('.')
        : request === 'patch'
          ? [major, minor, patch + 1].join('.')
          : request
  if (!newer(next, current)) throw new Error('The release must be newer than ' + current + '.')
  return next
}
