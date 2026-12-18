---
name: lr1-check
description: Перевіряє структуру, метадані, workflow і запуск тестів без зміни вихідних файлів.
agent: build-engineer
---

# Передумови

- Виконуй команду лише за явним викликом `/lab-check` або з оркестратора `/lab-init`.
- `git-init`, `create-project`, `create-build` і `create-actions` завершилися успішно.
- Перебувай у feature-гілці в корені репозиторію.
- Ця команда лише перевіряє. Вона не виправляє помилок і не змінює вихідні файли чи конфігурації. Дозволені лише ігноровані результати перевірок у `node_modules/` і `build/`.

# Дії

1. Збережи для порівняння `git status --short --untracked-files=all`; зафіксуй поточну гілку та корінь.
2. Перевір наявність і frontmatter manifest `.github/agents/build-engineer.agent.md`: `name: build-engineer` та непорожній `description`.
3. Перевір наявність трьох навичок `project-scaffold`, `build-and-test`, `github-actions`; шести командних навичок `lab-git-init`, `lab-create-project`, `lab-create-build`, `lab-create-actions`, `lab-check`, `lab-init`; та шести відповідних prompt-файлів. Звір їхні YAML-заголовки, назви та посилання. Не змінюй нічого.
4. Перевір, що `build/` і `node_modules/` не містять контрольованих Git файлів. Порожній результат пошуку — успіх; будь-який відстежуваний шлях у цих каталогах — помилка.
5. Запусти `npm run ci`. Цей сценарій має перевірити YAML і матрицю, збірку, запуск Hello World і Jest та зупинитися на першій помилці.
6. Повтори `git status --short --untracked-files=all` і порівняй зі станом до запуску. Неігноровані вихідні файли або конфігурації не повинні змінитися. Ігноровані результати `build/` та `node_modules/` дозволені.
7. Виведи кожну перевірку окремим результатом із командою, фактичним кодом завершення та коротким висновком. Якщо хоча б одна перевірка неуспішна, підсумок — невдалий; нічого не виправляй.

# Конкретні файли

Лише читання:

- `.github/agents/build-engineer.agent.md`
- `.github/skills/project-scaffold/SKILL.md`
- `.github/skills/build-and-test/SKILL.md`
- `.github/skills/github-actions/SKILL.md`
- `.github/skills/lab-git-init/SKILL.md`
- `.github/skills/lab-create-project/SKILL.md`
- `.github/skills/lab-create-build/SKILL.md`
- `.github/skills/lab-create-actions/SKILL.md`
- `.github/skills/lab-check/SKILL.md`
- `.github/skills/lab-init/SKILL.md`
- `.github/prompts/git-init.prompt.md`
- `.github/prompts/create-project.prompt.md`
- `.github/prompts/create-build.prompt.md`
- `.github/prompts/create-actions.prompt.md`
- `.github/prompts/check.prompt.md`
- `.github/prompts/init.prompt.md`
- `.github/workflows/ci.yml`, `package.json` та пов'язані файли, необхідні для перевірки.

Дозволене створення ігнорованих залежностей/артефактів самим `npm run ci`; не створюй тимчасових скриптів або звітів поза ігнорованими каталогами.

# Команди перевірки

```text
git rev-parse --show-toplevel
git branch --show-current
git ls-files -- build/ node_modules/
npm run ci
git status --short --untracked-files=all
```

Для YAML, frontmatter і відповідності матриці виконай доступні read-only перевірки; `npm run ci` має підтвердити workflow, збірку, точний запуск Hello World і Jest. Якщо команда для якоїсь перевірки відсутня, познач її як невиконану, не підміняй здогадом.

# Ознаки успіху

- Manifest, три базові навички, шість командних навичок і шість prompt-файлів наявні та узгоджені.
- `git ls-files -- build/ node_modules/` не повертає контрольованих файлів.
- YAML і матриця коректні; `npm run ci` завершився з кодом `0`, build/executable/Jest успішні.
- Перевірка не створила або не змінила жодних неігнорованих вихідних файлів чи конфігурацій.
- Виведені фактичні команди, коди завершення та результати; не заявлялися непроведені перевірки.

# Помилка та повідомлення

Не виправляй помилки й не редагуй жодних файлів. Назви невдалу перевірку/команду, фактичний код завершення або «не запускалася», причину та рекомендовану наступну дію. Поверни ненульовий статус перевірки та зупинись.

