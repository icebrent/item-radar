import { execFileSync, spawnSync } from 'node:child_process'

// Only inspect the index. Local, ignored Developer Tools settings stay on disk.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const paths = git('ls-files', '-z').split('\0')
const forbidden = /^wechat\/(?:project\.(?:private\.)?config\.json$|secrets\/|.*\.(?:pem|key|p12|pfx)$|\.env(?:\.|$))/i
if (paths.some(path => forbidden.test(path))) {
  throw Error('Remove local WeChat configuration and credentials from the Git index.')
}
const example = JSON.parse(git('show', ':wechat/project.config.example.json'))
if (example.appid !== 'YOUR_WECHAT_APPID' || example.miniprogramRoot !== 'miniprogram/' ||
    !example.setting?.useCompilerPlugins?.includes('typescript')) {
  throw Error('Invalid WeChat project template.')
}
const scan = spawnSync('git', ['grep', '--cached', '-q', '-i', '-E',
  `wx[0-9a-f]{16}|-----BEGIN ([A-Z0-9]+ )*PRIVATE KEY-----|appsecret["' ]*[:=]["' ]*[0-9a-z_-]{16,}`, '--', '.'],
  { stdio: 'ignore' })
if (scan.status === 0) throw Error('Possible WeChat AppID or credential in staged content.')
if (scan.status !== 1) throw Error('Could not inspect staged content.')
console.log('WeChat index check passed.')
