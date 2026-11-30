import { connectSmartCube } from 'smartcube-web-bluetooth'
import type { SmartCubeEvent } from 'smartcube-web-bluetooth'
import type { RecordableEvent } from './input-recording'

interface CubeListener {
  onStatus: (message: string) => void
  onConnected: (deviceName: string, disconnect: () => Promise<void>) => void
  onEvent: (event: SmartCubeEvent) => void
  onRecordableEvent: (event: RecordableEvent) => void
  onDisconnected: () => void
  onError: (error: unknown) => void
}

export const supportsBluetooth = window.isSecureContext && 'bluetooth' in navigator

export async function connectCube(mac: string, listener: CubeListener) {
  try {
    const cube = await connectSmartCube({
      onStatus: listener.onStatus,
      macAddressProvider: async () => mac || null,
    })

    listener.onConnected(cube.deviceName, () => cube.disconnect())
    cube.events$.subscribe({
      next: event => {
        listener.onEvent(event)
        if (event.type === 'MOVE' || event.type === 'FACELETS') listener.onRecordableEvent(event)
      },
      complete: listener.onDisconnected,
      error: (error: unknown) => {
        void cube.disconnect().catch(() => {})
        listener.onError(error)
      },
    })
    if (cube.capabilities.battery) {
      void cube.sendCommand({ type: 'REQUEST_BATTERY' }).catch(() => {
        // Battery reporting is optional and can fail independently of cube input.
      })
    }
  } catch (error) {
    listener.onError(error)
  }
}
