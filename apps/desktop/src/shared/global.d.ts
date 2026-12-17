import type { PrometheusApi } from './ipc'

declare global {
  interface Window {
    prometheus: PrometheusApi
  }
}

export {}
