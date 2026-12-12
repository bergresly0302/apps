/**
 * Live change notifications for every device on the network.
 *
 * SSE frames carry an opaque per-process cursor (`id:`) and a bounded in-memory
 * replay window. EventSource sends Last-Event-ID on reconnect; if its cursor
 * fell out of the window or belongs to a previous process, the server emits
 * `reset`, telling the client to reconcile from the authoritative REST sync API.
 * The event log is only a latency optimization: SQLite remains the source of
 * truth, including after server restarts.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

export type LiveEvent = { type: 'records' | 'maps' | 'shared' | 'accounts' | 'sessions' | 'journal' | 'backups' | 'restored' | 'hello' | 'reset'; rev?: number; id?: string; collection?: string }

type ReplayFrame = { cursor: string; data: string }
const clients = new Set<ServerResponse>()
const REPLAY_LIMIT = 2_000
const processEpoch = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
let sequence = 0
const replay: ReplayFrame[] = []
let heartbeat: ReturnType<typeof setInterval> | null = null

const frame = (cursor: string, data: string) => `id: ${cursor}\ndata: ${data}\n\n`
const write = (res: ServerResponse, chunk: string) => {
  try { res.write(chunk) } catch { clients.delete(res) }
}
const currentCursor = () => `${processEpoch}-${sequence}`

/** Notify every connected device and retain a bounded replay window. */
export function broadcast(event: LiveEvent): void {
  const cursor = `${processEpoch}-${++sequence}`
  const chunk = frame(cursor, JSON.stringify(event))
  replay.push({ cursor, data: chunk })
  if (replay.length > REPLAY_LIMIT) replay.splice(0, replay.length - REPLAY_LIMIT)
  for (const res of clients) write(res, chunk)
}

export const liveClientCount = () => clients.size

export function liveEventsMiddleware() {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if ((req.url ?? '').split('?')[0] !== '/api/events') return next()
    if (req.method !== 'GET') {
      res.statusCode = 405
      res.end()
      return
    }
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      connection: 'keep-alive',
      /* Disable proxy buffering (nginx & co.) so events arrive immediately. */
      'x-accel-buffering': 'no',
    })
    res.write('retry: 2000\n\n')
    const lastId = req.headers['last-event-id']
    if (typeof lastId === 'string' && lastId) {
      const lastIndex = replay.findIndex((item) => item.cursor === lastId)
      if (lastIndex >= 0) {
        for (const item of replay.slice(lastIndex + 1)) res.write(item.data)
      } else {
        /* The client must pull deltas; never pretend a partial replay is complete. */
        write(res, frame(currentCursor(), JSON.stringify({ type: 'reset' } satisfies LiveEvent)))
      }
    }
    /* hello always triggers a REST reconciliation on the client, including
       after a process restart when the previous cursor cannot be replayed. */
    write(res, `data: ${JSON.stringify({ type: 'hello' } satisfies LiveEvent)}\n\n`)
    clients.add(res)
    if (!heartbeat) {
      /* Comment frames keep idle connections open through proxies/NAT. */
      heartbeat = setInterval(() => { for (const c of clients) write(c, ': ping\n\n') }, 20_000)
      heartbeat.unref?.()
    }
    const drop = () => {
      clients.delete(res)
      if (!clients.size && heartbeat) { clearInterval(heartbeat); heartbeat = null }
    }
    req.on('close', drop)
    res.on('error', drop)
  }
}
