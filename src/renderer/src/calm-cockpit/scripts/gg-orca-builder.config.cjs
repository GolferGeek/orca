const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const stock = require('../../../../../config/electron-builder.config.cjs')

const productName = 'GG-Orca'
const appId = 'com.golfergeek.orca'
const { sign: _releaseSign, ...mac } = stock.mac

module.exports = {
  ...stock,
  productName,
  appId,
  protocols: [],
  publish: null,
  directories: { ...stock.directories, output: '.build/gg-orca' },
  extraMetadata: { ...stock.extraMetadata, main: 'gg-orca-main.cjs' },
  files: [
    ...stock.files,
    { from: 'src/renderer/src/calm-cockpit/scripts', to: '.', filter: ['gg-orca-main.cjs'] }
  ],
  mac: {
    ...mac,
    target: ['dir'],
    identity: '-',
    forceCodeSigning: true,
    hardenedRuntime: false,
    notarize: false,
    fileAssociations: []
  },
  afterPack: async (context) => {
    await stock.afterPack(context)
    const { productFilename } = context.packager.appInfo
    const launcher = join(
      context.appOutDir,
      `${productFilename}.app`,
      'Contents',
      'Resources',
      'bin',
      'orca'
    )
    const script = readFileSync(launcher, 'utf8')
    const executableLine = 'ELECTRON="$CONTENTS/MacOS/Orca"'
    if (!script.includes(executableLine)) {
      throw new Error('The stock macOS CLI launcher changed. Update the GG-Orca launcher override.')
    }
    writeFileSync(
      launcher,
      script.replace(
        executableLine,
        `ELECTRON="$CONTENTS/MacOS/${productFilename}"\n` +
          'export ORCA_USER_DATA_PATH="${ORCA_USER_DATA_PATH:-$HOME/Library/Application Support/GG-Orca}"'
      )
    )
  }
}
