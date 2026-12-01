# Agent deployment notes

Follow the [deployment runbook](README.md#coding-agent-部署). Run `npm ci`, `npm test`, and `npm run build` from the repository root. Start with the Userscripts route for macOS Safari unless the user requests an independent extension. Read the actual Userscripts save directory before installing and verify the result on the B 站 search page. Preserve the generated userscript basename, namespace, and storage keys across upgrades.
