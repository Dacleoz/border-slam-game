import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { track } from '../track.js'

test('Il server invia solo il brano configurato e supporta le richieste parziali', async t => {
  const file = track(import.meta.filename)
  const server = createServer((req, res) => file(req, res, () => res.writeHead(404).end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/prova/brano.mp3'
  const part = await fetch(url, { headers: { Range: 'bytes=0-5' } })
  assert.equal(part.status, 206)
  assert.equal(part.headers.get('content-type'), 'audio/mpeg')
  assert.equal(await part.text(), 'import')
  assert.equal((await fetch(url, { method: 'HEAD' })).status, 200)
  assert.equal((await fetch(url + '/pit.test.js')).status, 404)
  assert.equal((await fetch(url, { method: 'POST' })).status, 404)
  assert.equal((await fetch(url, { headers: { Range: 'bytes=9999999-' } })).status, 416)
})
