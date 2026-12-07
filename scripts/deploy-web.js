/**
 * Construit la version web et la publie sur la branche `web` de GitHub,
 * que Hostinger (hPanel → Avancé → Git) récupère dans public_html.
 * Usage : npm run deploy:web
 */
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const BRANCH = 'web';

const run = (cmd, cwd = ROOT) => execSync(cmd, { cwd, stdio: 'inherit' });
const out = (cmd, cwd = ROOT) => execSync(cmd, { cwd, encoding: 'utf8' }).trim();

console.log('1/3 Construction de la version web…');
fs.rmSync(DIST, { recursive: true, force: true });
run('npx expo export --platform web');

console.log('2/3 Préparation de la branche « web »…');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'collabplan-web-'));
const remoteExists = out(`git ls-remote --heads origin ${BRANCH}`) !== '';
try {
  if (remoteExists) {
    run(`git fetch origin ${BRANCH}`);
    run(`git worktree add -B ${BRANCH} "${tmp}" origin/${BRANCH}`);
  } else {
    run(`git worktree add --detach "${tmp}"`);
    run(`git checkout --orphan ${BRANCH}`, tmp);
    run('git rm -rf --quiet .', tmp);
  }

  // Remplace tout le contenu (sauf .git) par la nouvelle version.
  for (const name of fs.readdirSync(tmp)) {
    if (name !== '.git') fs.rmSync(path.join(tmp, name), { recursive: true, force: true });
  }
  fs.cpSync(DIST, tmp, { recursive: true });

  run('git add -A', tmp);
  if (out('git status --porcelain', tmp) === '') {
    console.log('Rien de nouveau : la version en ligne est déjà à jour.');
  } else {
    const sha = out('git rev-parse --short HEAD');
    run(`git commit --quiet -m "Version web (code ${sha})"`, tmp);
    console.log('3/3 Envoi sur GitHub…');
    run(`git push origin ${BRANCH}`, tmp);
    console.log('Publié. Sur Hostinger, clique sur « Déployer » (ou attends le déploiement automatique).');
  }
} finally {
  run(`git worktree remove --force "${tmp}"`);
}
