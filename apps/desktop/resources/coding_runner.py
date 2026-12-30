"""Run a single practice draft in a disposable directory. Only emit JSON on stdout."""

import contextlib
import functools
import io
import json
from pathlib import Path
import shutil
import sys
import traceback

ROOT = Path(sys.argv[1])
EXAMPLES = sys.argv[3] == 'run'


class Output(io.StringIO):
    def write(self, text):
        limit = 16000
        room = max(0, limit - self.tell())
        if room:
            super().write(text[:room])
        if len(text) > room:
            marker = '\n[Output truncated]'
            self.seek(limit - len(marker))
            super().write(marker)
        return len(text)


def is_example(item):
    case = getattr(item, 'callspec', None)
    if case:
        if item.originalname == 'test_gray_cycle_contract':
            return case.params['n'] in (1, 2)
        return case.id.startswith('example')
    return item.name.startswith(('test_example', 'test_official'))


def snapshot(record):
    def show(value):
        return value['text'] if len(value['text']) <= 2000 else f"({value['summary']})"

    if record['kind'] == 'ops':
        inputs = [('operations', record['ops']), ('arguments', record['args'])]
    else:
        inputs = record['inputs']
    return {
        'input': '\n'.join(f'{key} = {show(value)}' for key, value in inputs),
        'expected': show(record['expected']),
        'note': record.get('note'),
        'output': show(record['output']),
    }


def describe(exc):
    # Pytest wraps import errors during collection. Show the Python error and draft line.
    if type(exc).__name__ == 'CollectError':
        exc = exc.__cause__ or exc.__context__ or exc
    frames = [frame for frame in traceback.extract_tb(exc.__traceback__)
              if Path(frame.filename).name in ('problem.py', 'test_problem.py')]
    line = next((f.lineno for f in reversed(frames) if Path(f.filename).name == 'problem.py'), None)
    lines = []
    for frame in frames[-12:]:
        origin = 'Line' if Path(frame.filename).name == 'problem.py' else 'Test line'
        lines.append(f'  {origin} {frame.lineno} in {frame.name}\n    {frame.line}')
    if isinstance(exc, SyntaxError):
        line = exc.lineno
        lines = [(exc.text or '').rstrip(), ' ' * max(0, (exc.offset or 1) - 1) + '^']
    detail = exc.msg if isinstance(exc, SyntaxError) else str(exc)
    detail = detail.replace(f" ({Path.cwd() / 'problem.py'})", '').replace(str(Path.cwd()), '')
    name = type(exc).__name__
    lines.append(f'{name}: {detail}' if detail else name)
    return {'status': name, 'line': line, 'trace': '\n'.join(lines)[:8000]}


class Judge:
    def __init__(self, testinfo):
        self.testinfo = testinfo
        self.result = dict(total=0, passed=0, cases=[], ms=0)
        self.seconds = 0

    def pytest_collection_modifyitems(self, items):
        if EXAMPLES:
            items[:] = [item for item in items if is_example(item)]
        self.result['total'] = len(items)

    def pytest_runtest_logreport(self, report):
        if report.when == 'call':
            self.seconds += report.duration
            if report.passed:
                self.result['passed'] += 1

    def pytest_exception_interact(self, call):
        if sys.platform == 'wasi' and isinstance(call.excinfo.value, NotImplementedError):
            record = self.testinfo.current()
            if record and record['failed'] and all(k in record for k in ('expected', 'output')) and ('inputs' in record or 'ops' in record):
                self.result['recorded'] = self.result.get('recorded', 0) + 1
        # Keep the first failure for the editor even when later tests also fail.
        if 'status' in self.result:
            return
        if self.result['total']:
            self.result['failedAt'] = self.result['passed'] + 1
        exc = call.excinfo.value
        record = self.testinfo.current()
        if isinstance(exc, AssertionError) and record and record['failed'] and 'see test info' in str(exc):
            self.result.update(status='Wrong Answer')
        else:
            self.result.update(describe(exc))
        if record and record['failed']:
            self.result['failure'] = '\n'.join(self.testinfo.render(record))[:16000]

    def capture(self, func):
        @functools.wraps(func)
        def wrapped(*args, **kwargs):
            value = func(*args, **kwargs)
            if len(self.result['cases']) < 40:
                self.result['cases'].append(snapshot(self.testinfo.current()))
            return value
        return wrapped

    def run(self):
        import pytest
        import time
        started = time.monotonic()

        if EXAMPLES:
            self.testinfo.check = self.capture(self.testinfo.check)
            self.testinfo.run_ops = self.capture(self.testinfo.run_ops)
        output = Output()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            args = ['-s', '-p', 'no:terminal', '-p', 'no:cacheprovider',
                    '--import-mode=importlib', 'test_problem.py']
            if sys.platform == 'wasi':
                args += ['-p', 'no:faulthandler', '-p', 'no:logging']
            if EXAMPLES:
                args.append('-x')
            code = pytest.main(args, plugins=[self])
        if sys.platform == 'wasi':
            self.result['suiteMs'] = (time.monotonic() - started) * 1000
        self.result.update(ms=round(self.seconds * 1000, 2), stdout=output.getvalue())
        if code == 0 and self.result['total'] and self.result['total'] == self.result['passed']:
            self.result['status'] = 'Examples passed' if EXAMPLES else 'Accepted'
        elif self.result.get('status') in (None, 'Accepted'):
            self.result.update(status='Test error', trace='No examples found.' if code == 5 else
                               f'The test suite did not finish successfully (exit {code}).')
        return self.result


def main():
    draft = Path('problem.py').read_text(encoding='utf8') if sys.platform == 'wasi' else sys.stdin.read()
    try:
        compile(draft, 'problem.py', 'exec')
    except SyntaxError as exc:
        return dict(total=0, passed=0, cases=[], ms=0, **describe(exc))
    sys.path.insert(0, str(ROOT))
    import testinfo

    if sys.platform == 'wasi':
        return Judge(testinfo).run()
    Path('problem.py').write_text(draft, encoding='utf8')
    shutil.copyfile(ROOT / sys.argv[2] / 'test_problem.py', 'test_problem.py')
    shutil.copyfile(ROOT / 'conftest.py', 'conftest.py')
    return Judge(testinfo).run()


if __name__ == '__main__':
    result = main()
    if sys.platform not in ('win32', 'wasi'):
        import resource
        peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        result['mem'] = round(peak / (1024 ** 2 if sys.platform == 'darwin' else 1024), 1)
    print(json.dumps(result))
