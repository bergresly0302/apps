/**
 * Live change notifications for every device on the network.
 *
 * `GET /api/events` is a Server-Sent Events stream. Whenever the server
 * revision moves (a record saved, deleted, a field changed, a map pack
 * added/removed) every connected browser gets `{type, rev}` within
 * milliseconds and pulls the delta immediately — so a company added on a
 * phone shows up on the desktop map at once instead of on the next 30 s poll.
 *
 * Plain SSE: works through the Vite dev/preview server, LAN addresses and
 * HTTP proxies; browsers reconnect automatically after a drop.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

export type LiveEvent = { type: 'records' | 'maps' | 'shared' | 'accounts' | 'sessions' | 'journal' | 'backups' | 'restored'; rev?: number; id?: string; collection?: string }

const clients = new Set<ServerResponse>()
let heartbeat: ReturnType<typeof setInterval> | null = null

const write = (res: ServerResponse, chunk: string) => {
  try { res.write(chunk) } catch { clients.delete(res) }
}

/** Notify every connected device. */
export function broadcast(event: LiveEvent): void {
  const chunk = `data: ${JSON.stringify(event)}\n\n`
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
    res.write(`data: ${JSON.stringify({ type: 'hello' })}\n\n`)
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
