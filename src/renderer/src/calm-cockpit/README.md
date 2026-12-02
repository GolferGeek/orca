# Calm Cockpit

The fork defaults to Calm Cockpit. Use the titlebar pill or press `CmdOrCtrl+Shift+E` to switch modes. The renderer reserves this chord ahead of Orca’s default Explorer binding. Mode, groups, memberships, and conversation tabs are stored in the current renderer profile’s local storage.

The cockpit uses Orca’s existing bot catalog, chat tree and native session navigation, including for paired hosts. Runs backed by conversations appear under **Hidden automation runs**. Terminal-only runs stay in Regular Orca. Closing a cockpit tab removes it from the cockpit strip. The underlying chat and its history stay in Orca.

## Stock renderer hooks

- `App.tsx` mounts `CalmCockpitProvider` around the existing workspace shell.
- `app-shell/AppWorkspaceShell.tsx` selects cockpit chrome and canvas controls. The existing workbench remains the owner of chat surfaces.
- `app-shell/chrome/TitlebarLeftControls.tsx` adds the switch to the Regular Orca titlebar.
- `components/native-chat/pane/routing/NativeChatSurfaceHost.tsx` displays the cockpit’s focused native chat while the cockpit is active. Regular Orca uses its normal slot list.

`orca-adapter.ts` owns the integration with Orca’s bot and workspace state. The stylesheet scopes workspace surface positioning to the cockpit.

## Rebase

1. Run `git fetch upstream && git rebase upstream/main`.
2. Resolve conflicts at the hook points above. If upstream renamed selectors or changed chat routing, update `orca-adapter.ts`.
3. Run `pnpm check:changed`, `pnpm build:electron-vite`, and `pnpm build:web`. Verify the mode switch and native chat navigation with an isolated dev profile.

## Side-by-side development

From a checkout of `feat/calm-cockpit`, run this on Omarchy or macOS:

```sh
pnpm install --frozen-lockfile
ORCA_DEV_USER_DATA_PATH="$HOME/.orca-dev-calm-cockpit" pnpm dev
```

## Install GG-Orca on macOS

From a checkout of `feat/calm-cockpit`, build, install, and open the app with:

```sh
pnpm install --frozen-lockfile && node src/renderer/src/calm-cockpit/scripts/build-gg-orca-mac.mjs --install --open
```

Run the same command after pulling branch updates. The build requires the repo’s Node and pnpm versions, the macOS build toolchain, and write access to `/Applications`. Use `--sync` to rebase the checkout onto `upstream/main` before building. Use `--dry-run` to validate config on any platform without fetching, building, or installing.

GG-Orca uses `~/Library/Application Support/GG-Orca` for its local profile. Create bots in GG-Orca or pair it with the Orca server that owns your existing bots. The packaged CLI uses the GG-Orca profile by default. Updates replace only the GG-Orca bundle, after its processes quit and the new bundle’s signature verifies.
