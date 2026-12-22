import { homedir } from 'node:os'
import { join } from 'node:path'
import { track } from './track.js'

export default {
  base: './',
  plugins: [{
    name: 'audio-locale',
    configureServer(server) {
      const song = 'Eyes of Noah - Atlas Forgotten - Atlas Forgotten.mp3'
      server.middlewares.use(track(process.env.PIT_AUDIO || join(homedir(), 'Downloads', song)))
    }
  }]
}
