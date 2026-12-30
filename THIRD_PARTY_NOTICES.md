# Third-party notices

The [MIT license](LICENSE) covers original contributions to Offline Coding. Third-party components retain their own licenses.

## Assets in the repository

The [provider icons](apps/desktop/src/renderer/src/assets/providers) come from [Lobe Icons](https://github.com/lobehub/lobe-icons), copyright 2023 LobeHub. The [full MIT notice](apps/desktop/src/renderer/src/assets/providers/LICENSE) accompanies those SVG files.

OpenAI and ChatGPT marks belong to OpenAI. Claude and Claude Code marks belong to Anthropic. Ollama, LeetCode and other names and marks belong to their respective owners. References identify compatible tools and data formats. Offline Coding is an independent project. The software license grants no trademark rights.

## Installed separately

The [desktop manifest](apps/desktop/package.json), [dashboard manifest](modules/leetcode/dashboard/package.json) and [Python requirements](modules/leetcode/requirements-dev.txt) identify external dependencies. These include Electron, React, CodeMirror and Pyright under MIT, TypeScript and Playwright under Apache-2.0, Lucide under ISC, and Inter and JetBrains Mono under the SIL Open Font License 1.1.

The [protected runtime manifest](apps/desktop/resources/python-runtime.json) pins downloads for the [CPython WASI build](https://github.com/brettcannon/cpython-wasi-build), pytest and supporting packages. These downloads and the optional Claude Code CLI, Ollama server and model weights are outside the source distribution. Model and provider terms apply separately.

Anyone distributing compiled builds should review and include the notices and source information required by the actual bundled versions, including indirect dependencies and runtime components.
