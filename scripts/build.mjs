import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import nwbuild from 'nw-builder';

const rootDir = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const stageDir = join(rootDir, '.build', 'package');
const cacheDir = join(rootDir, '.cache', 'nw-builder');
const outDir = join(rootDir, 'dist');

const filesToPackage = [
  'index.html',
  'icon.png',
  'renderer.js',
  'styles.css',
];
const runtimeDependencies = [
  'highlight.js',
  'marked',
  'mermaid',
];

await rm(join(rootDir, '.build'), { recursive: true, force: true });
await rm(outDir, { recursive: true, force: true });
await mkdir(stageDir, { recursive: true });

const packageJson = JSON.parse(await readFile(join(rootDir, 'package.json'), 'utf8'));
const iconPath = packageJson.window?.icon && join(rootDir, packageJson.window.icon);
if (iconPath) {
  try {
    await access(iconPath);
  } catch {
    delete packageJson.window.icon;
  }
}
delete packageJson.devDependencies;
delete packageJson.scripts;
await writeFile(join(stageDir, 'package.json'), `${JSON.stringify(packageJson, null, 2)}\n`);

for (const file of filesToPackage) {
  await cp(join(rootDir, file), join(stageDir, file), {
    recursive: true,
    verbatimSymlinks: true,
  });
}

await mkdir(join(stageDir, 'node_modules'), { recursive: true });
for (const dependency of runtimeDependencies) {
  await cp(
    join(rootDir, 'node_modules', dependency),
    join(stageDir, 'node_modules', dependency),
    { recursive: true, verbatimSymlinks: true },
  );
}

await nwbuild({
  mode: 'build',
  platform: 'win',
  arch: 'x64',
  cacheDir,
  outDir,
  srcDir: stageDir,
  glob: false,
  app: {
    name: 'Simple Markdown Viewer',
  },
});

await rm(join(rootDir, '.build'), { recursive: true, force: true });
