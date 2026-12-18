const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const buildDirectory = path.join(root, 'build');
const executablePath = path.join(
  buildDirectory,
  process.platform === 'win32' ? 'hello.exe' : 'hello',
);
const configPath = path.join(buildDirectory, 'sea-config.json');

function runCommand(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} exited with code ${result.status}`);
  }
}

if (Number(process.versions.node.split('.')[0]) !== 26) {
  throw new Error(`Node.js 26 is required; found ${process.versions.node}`);
}

fs.mkdirSync(buildDirectory, { recursive: true });

const seaConfig = {
  main: path.join(root, 'src', 'hello.js'),
  output: executablePath,
};
fs.writeFileSync(configPath, `${JSON.stringify(seaConfig, null, 2)}${os.EOL}`);

runCommand(process.execPath, ['--build-sea', configPath]);

if (process.platform === 'darwin') {
  runCommand('codesign', ['--force', '--sign', '-', executablePath]);
}

const result = spawnSync(executablePath, [], { cwd: root });
if (result.error) {
  throw result.error;
}
if (result.status !== 0) {
  throw new Error(`Executable exited with code ${result.status}`);
}

const expectedOutput = Buffer.from('Hello, World!');
if (!result.stdout.equals(expectedOutput)) {
  throw new Error(
    `Executable stdout was ${JSON.stringify(result.stdout.toString('utf8'))}; expected "Hello, World!"`,
  );
}
if (result.stderr.length !== 0) {
  process.stderr.write(result.stderr);
}

process.stdout.write('Executable output verified: Hello, World!\n');
