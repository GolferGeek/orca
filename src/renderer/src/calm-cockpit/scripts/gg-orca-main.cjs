const { mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { app } = require('electron')

const profile = join(app.getPath('appData'), 'GG-Orca')
mkdirSync(profile, { recursive: true, mode: 0o700 })
// Pin the path before Orca acquires its lock or sets its stock display name.
app.setPath('userData', profile)
require('./out/main/index.js')
