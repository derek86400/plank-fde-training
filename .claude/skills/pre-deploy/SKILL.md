---
name: pre-deploy
description: Runs typecheck, tests, a console.log grep, and an env-var check, then reports a pass or fail table and a verdict. Use when the user runs /pre-deploy or asks whether the app is ready to deploy.
disable-model-invocation: true
allowed-tools: Bash(pnpm *) Bash(grep *) Bash(node *)
---

# /pre-deploy

Runs 4 inline commands, shell commands that Claude Code runs before the model reads the skill. The first 3 are pnpm typecheck (which runs tsc --noEmit), pnpm test, and a grep for console.log under src/. The fourth is a Node one-liner that loads .env.local, reads the variable names from .env.example, and reports which are missing from process.env.

## Typecheck

!`pnpm typecheck; echo EXIT:$?`

## Test

!`pnpm test; echo EXIT:$?`

## console.log

!`grep -R -n "console.log" src; echo EXIT:$?`

## Env

!`node -e "try{process.loadEnvFile('.env.local')}catch{} const fs=require('fs'); if(!fs.existsSync('.env.example')){console.log('missing .env.example'); process.exit(0)} const names=fs.readFileSync('.env.example','utf8').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')).map(l=>l.replace(/^export\s+/,'').split('=')[0].trim()).filter(Boolean); const missing=names.filter(n=>!process.env[n]); console.log(missing.length?missing.join(', '):'none missing')"`

## Instructions

Reply with a pass or fail table and a verdict, nothing else.

| Check       | Result                                               |
| ----------- | ---------------------------------------------------- |
| typecheck   | pass if EXIT:0, otherwise fail                       |
| test        | pass if EXIT:0, otherwise fail                       |
| console.log | pass if grep printed no matches, otherwise fail      |
| env         | pass if the report is `none missing`, otherwise fail |

Verdict: pass only when every check passed. Otherwise fail.
