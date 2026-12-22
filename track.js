import send from 'send'
import { basename, dirname } from 'node:path'

export function track(file) {
  return (req, res, next) => {
    if (req.url !== '/prova/brano.mp3' || !['HEAD', 'GET'].includes(req.method)) return next()
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Type', 'audio/mpeg')
    send(req, basename(file), { root: dirname(file) })
      .on('error', error => res.writeHead(error.status || 500).end())
      .pipe(res)
  }
}
