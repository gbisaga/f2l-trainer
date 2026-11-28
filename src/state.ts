import type { SmartCubeEvent, SmartCubeGyroEvent } from 'smartcube-web-bluetooth'

export const logLimit = 20

interface LogEntry {
  receivedAt: Date
  text: string
  details?: string
}

function formatFacelets(facelets: string) {
  const width = facelets.length === 54 ? 3 : facelets.length === 24 ? 2 : 0
  if (!width) return facelets
  const faceSize = width * width
  return [...'URFDLB'].map((face, index) => {
    const start = index * faceSize
    const rows = Array.from({ length: width }, (_, row) =>
      facelets.slice(start + row * width, start + (row + 1) * width))
    return `${face}: ${rows.join('/')}`
  }).join('  ')
}

export function formatQuaternion(quaternion: SmartCubeGyroEvent['quaternion']) {
  const { x, y, z, w } = quaternion
  return [x, y, z, w].map(value => value.toFixed(5))
}

export function createInputState() {
  return {
    total: 0,
    moves: 0,
    gyroEvents: 0,
    lastMove: '',
    quaternion: null as SmartCubeGyroEvent['quaternion'] | null,
    recent: [] as LogEntry[],
    recentWithoutGyro: [] as LogEntry[],
  }
}

export function recordEvent(state: ReturnType<typeof createInputState>, event: SmartCubeEvent) {
  let text: string = event.type
  let details: string | undefined
  state.total++

  switch (event.type) {
    case 'MOVE':
      state.moves++
      state.lastMove = event.move
      text = `MOVE · ${event.move}`
      break
    case 'GYRO':
      state.gyroEvents++
      state.quaternion = event.quaternion
      text = `GYRO · ${formatQuaternion(event.quaternion).join('  ')}`
      break
    case 'BATTERY':
      text = `BATTERY · ${event.batteryLevel}%`
      break
    case 'FACELETS':
      if (event.source) text += event.source === 'device' ? ' · Device snapshot' : ' · From moves'
      if (event.serial !== undefined) text += ` · Serial ${event.serial}`
      details = formatFacelets(event.facelets)
      break
    case 'HARDWARE':
      if (event.hardwareName) text = `HARDWARE · ${event.hardwareName}`
      break
  }

  const entry = { receivedAt: new Date(), text, details }
  state.recent.unshift(entry)
  if (state.recent.length > logLimit) state.recent.pop()
  if (event.type !== 'GYRO') {
    state.recentWithoutGyro.unshift(entry)
    if (state.recentWithoutGyro.length > logLimit) state.recentWithoutGyro.pop()
  }
  return entry
}
