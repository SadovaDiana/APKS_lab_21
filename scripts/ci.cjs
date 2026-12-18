const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runNpm(args) {
  const npmExecPath = process.env.npm_execpath;
  if (!npmExecPath) {
    throw new Error('npm_execpath is not set; run this script through npm run ci.');
  }

  const result = spawnSync(process.execPath, [npmExecPath, ...args], {
    cwd: root,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const exitCode = result.status ?? 1;
    console.error(`npm ${args.join(' ')} failed with exit code ${exitCode}`);
    process.exitCode = exitCode;
    return false;
  }

  return true;
}

function validateWorkflow() {
  const YAML = require('yaml');
  const workflowPath = path.join(root, '.github', 'workflows', 'ci.yml');
  const workflow = YAML.parse(fs.readFileSync(workflowPath, 'utf8'));
  const expectedBranches = ['develop', 'master'];
  const expectedOperatingSystems = [
    'ubuntu-latest',
    'windows-latest',
    'macos-latest',
  ];
  const expectedExecutables = {
    'ubuntu-latest': 'build/hello',
    'windows-latest': 'build/hello.exe',
    'macos-latest': 'build/hello',
  };

  assert(workflow.on, 'Workflow is missing event triggers.');
  assert(
    JSON.stringify(Object.keys(workflow.on).sort()) ===
      JSON.stringify(['pull_request', 'push']),
    'Workflow must define only push and pull_request events.',
  );
  for (const event of ['push', 'pull_request']) {
    const branches = workflow.on[event]?.branches;
    assert(
      JSON.stringify(branches) === JSON.stringify(expectedBranches),
      `${event} must target develop and master.`,
    );
  }

  const jobs = Object.values(workflow.jobs ?? {});
  assert(jobs.length === 1, 'Workflow must define exactly one job.');

  const job = jobs[0];
  const matrix = job.strategy?.matrix;
  assert(
    JSON.stringify(matrix?.os) === JSON.stringify(expectedOperatingSystems),
    'Workflow must use the Ubuntu, Windows, and macOS matrix.',
  );
  assert(Array.isArray(matrix.include), 'Workflow matrix must define executable paths.');
  for (const [os, executable] of Object.entries(expectedExecutables)) {
    assert(
      matrix.include.some(
        (entry) => entry.os === os && entry.executable === executable,
      ),
      `Workflow matrix has the wrong executable path for ${os}.`,
    );
  }

  const steps = job.steps ?? [];
  assert(
    steps.some((step) => step.uses?.startsWith('actions/checkout@')),
    'Workflow must check out the repository.',
  );
  assert(
    steps.some(
      (step) =>
        step.uses?.startsWith('actions/setup-node@') &&
        step.with?.['node-version'] === '26.x',
    ),
    'Workflow must set up Node.js 26.x.',
  );

  const runSteps = steps.filter((step) => Object.hasOwn(step, 'run'));
  assert(
    runSteps.length === 1 && runSteps[0].run === 'npm run ci',
    'Workflow must have one run step containing only npm run ci.',
  );

  const uploadSteps = steps.filter((step) =>
    step.uses?.startsWith('actions/upload-artifact@'),
  );
  assert(uploadSteps.length === 1, 'Workflow must have one upload-artifact step.');
  const upload = uploadSteps[0].with ?? {};
  assert(
    upload.name === 'hello-${{ matrix.os }}',
    'Artifact names must be unique for each matrix operating system.',
  );
  assert(
    upload.path === '${{ matrix.executable }}',
    'Only the current operating system executable may be uploaded.',
  );
  assert(
    upload['if-no-files-found'] === 'error',
    'Artifact upload must fail when the executable is missing.',
  );
}

if (!runNpm(['ci'])) {
  return;
}

validateWorkflow();

if (!runNpm(['run', 'build'])) {
  return;
}

const executableName =
  process.platform === 'win32' ? 'hello.exe' : 'hello';
const executablePath = path.join(root, 'build', executableName);
assert(
  fs.statSync(executablePath).isFile(),
  `Expected executable was not created: ${executablePath}`,
);

if (!runNpm(['run', 'test', '--', '--verbose'])) {
  return;
}

console.log('Verified greeting: Hello, World!');
