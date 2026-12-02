import assert from 'node:assert/strict'
import { lstatSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { getLocalBuildIdentity } from '../../../../../config/scripts/desktop-distribution/macos/build-mac-local.mjs'

const scripts = import.meta.dirname
const root = resolve(scripts, '../../../../..')
const configuration = join(scripts, 'gg-orca-builder.config.cjs')
const destination = '/Applications/GG-Orca.app'

const { values: flags } = parseArgs({
  options: {
    sync: { type: 'boolean' },
    install: { type: 'boolean' },
    open: { type: 'boolean' },
    'dry-run': { type: 'boolean' }
  }
})

const env = process.env
env.CSC_IDENTITY_AUTO_DISCOVERY = 'false'
env.CSC_NAME = '-'
process.chdir(root)
const require = createRequire(import.meta.url)
for (const key of [
  'ORCA_MAC_RELEASE',
  'ORCA_MAC_HOURLY',
  'ORCA_MAC_ADHOC',
  'ORCA_WIN_HOURLY',
  'ORCA_WIN_ADHOC',
  'ORCA_COMPUTER_MACOS_SIGN_IDENTITY',
  'CSC_LINK',
  'CSC_KEY_PASSWORD',
  'CSC_INSTALLER_LINK',
  'CSC_INSTALLER_KEY_PASSWORD'
]) {
  delete env[key]
}

function validateConfiguration() {
  const config = require(configuration)
  assert.equal(config.productName, 'GG-Orca')
  assert.equal(config.appId, 'com.golfergeek.orca')
  assert.equal(config.publish, null)
  assert.deepEqual(config.protocols, [])
  assert.deepEqual(config.mac.target, ['dir'])
  assert.equal(config.mac.identity, '-')
  assert.equal(config.mac.notarize, false)
  assert.equal(typeof config.afterPack, 'function')
  const entry = config.files.find(
    (file) => file.to === '.' && file.filter?.includes(config.extraMetadata.main)
  )
  assert.ok(
    entry && lstatSync(join(root, entry.from, config.extraMetadata.main)).isFile(),
    'Missing packaged startup entry'
  )
  return config
}

function verifyBundle(bundle, run) {
  assert.ok(lstatSync(bundle).isDirectory(), `Expected an app directory at ${bundle}`)
  const plist = join(bundle, 'Contents', 'Info.plist')
  for (const [key, expected] of [
    ['CFBundleIdentifier', 'com.golfergeek.orca'],
    ['CFBundleName', 'GG-Orca'],
    ['CFBundleExecutable', 'GG-Orca']
  ]) {
    assert.equal(
      run('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', plist], root, true).trim(),
      expected
    )
  }
  // Deep verification is safe. Deep signing could rewrite helper bytes hashed by stock afterPack.
  run('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle])
}

if (flags['dry-run']) {
  const config = validateConfiguration()
  console.log(
    `Validated ${config.appId}: ${config.directories.output}/mac*/${config.productName}.app`
  )
} else {
  if (process.platform !== 'darwin' || !['arm64', 'x64'].includes(process.arch)) {
    throw new Error('Build and install require native macOS Node. Use --dry-run on other hosts.')
  }
  const { runProcessSync } = await import('@orca/process-host')
  function run(program, args, cwd = root, capture = false) {
    const result = runProcessSync({
      program,
      args,
      cwd,
      env,
      timeoutMs: null,
      stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit'
    })
    if (result.code !== 0) {
      throw new Error(`${program} failed (${result.signal ?? result.code})`)
    }
    return result.stdout
  }
  if (flags.sync) {
    run('git', ['fetch', 'upstream'])
    run('git', ['rebase', 'upstream/main'])
    run('pnpm', ['install', '--frozen-lockfile'])
  }
  const identity = getLocalBuildIdentity()
  env.ORCA_BUILD_COMMIT = identity.commit
  env.ORCA_LOCAL_BUILD_VERSION = identity.version
  run('pnpm', ['install', '--frozen-lockfile'], join(root, 'mobile'))
  const config = validateConfiguration()
  run('pnpm', ['run', 'build:packages'])
  run(process.execPath, ['config/scripts/cli-build/build-cli.mjs'])
  run(process.execPath, [
    'config/scripts/cli-build/verify-cli-bin.mjs',
    '--fix-executable',
    '--fix-package-json'
  ])
  for (const task of [
    'build:electron-vite',
    'verify:built-skills-cli',
    'build:web-from-renderer',
    'build:mobile-web',
    'build:native',
    'ensure:electron-runtime'
  ]) {
    run('pnpm', ['run', task])
  }
  run('pnpm', [
    'exec',
    'electron-builder',
    '--config',
    configuration,
    '--mac',
    `--${process.arch}`,
    '--dir',
    '--publish',
    'never'
  ])
  const architectureFolder = process.arch === 'arm64' ? 'mac-arm64' : 'mac'
  const bundle = join(root, config.directories.output, architectureFolder, 'GG-Orca.app')
  verifyBundle(bundle, run)
  console.log(`Built ${bundle}`)

  if (flags.install) {
    const staging = mkdtempSync('/Applications/.GG-Orca-install-')
    try {
      const candidate = join(staging, 'GG-Orca.app')
      run('/usr/bin/ditto', [bundle, candidate])
      verifyBundle(candidate, run)
      run('/usr/bin/swift', [join(scripts, 'install-gg-orca.swift'), candidate])
      console.log(`Installed ${destination}`)
    } finally {
      rmSync(staging, { recursive: true, force: true })
    }
  }
  if (flags.open) {
    verifyBundle(destination, run)
    run('/usr/bin/open', ['-a', destination])
  }
}
