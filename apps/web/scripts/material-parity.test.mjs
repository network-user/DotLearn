import test from 'node:test';
import { strict as assert } from 'node:assert';
import { parseLesson, parseTasks, checkTranslation } from './material-parity.mjs';

const lesson =
  '---\ntitle: Проверка переводов\nconceptId: test\n---\n\nПроверяем фрагмент кода \x60send\x60.\n\n<Demo id="stable" />\n\n\x60\x60\x60rust\nsend(1);\n\x60\x60\x60\n\n[Справочник](https://example.test/)';
const translated = lesson
  .replace('Проверка переводов', 'Contrôle des traductions')
  .replace('Проверяем фрагмент кода', 'Vérifions la fonction')
  .replace('Справочник', 'Référence');
const task = JSON.stringify({
  exercises: [
    {
      id: 'one',
      prompt: 'Проверяем шаблон функции',
      correct: ['a'],
      choices: [{ id: 'a', text: 'send()' }],
      template: 'f({{x}})',
      cases: [{ prompt: 'data', expected: 42 }],
      hints: ['Полезная подсказка'],
      variants: [{ solution: 'fn()' }],
    },
  ],
});
const taskFr = task
  .replace('Проверяем шаблон функции', 'Vérifiez la fonction')
  .replace('Полезная подсказка', 'Indice utile');

test('accepts a translated MDX document and prompts while preserving fixture literals', () => {
  checkTranslation(parseLesson(lesson), parseLesson(translated), 'fr', 'lesson');
  checkTranslation(parseTasks(task), parseTasks(taskFr), 'fr', 'task');
});
for (const [from, to] of [
  ['send(1)', 'send(0)'],
  ['https://example.test/', 'https://invalid.test/'],
  ['stable', 'other'],
  ['\x60send\x60', '\x60recv\x60'],
  ['conceptId: test', 'conceptId: other'],
  ['Vérifions la fonction', 'Проверяем фрагмент кода'],
]) {
  test('rejects altered MDX: ' + from, () =>
    assert.throws(() =>
      checkTranslation(
        parseLesson(lesson),
        parseLesson(translated.replace(from, to)),
        'fr',
        'lesson',
      ),
    ),
  );
}
for (const [from, to] of [
  ['42', '41'],
  ['"one"', '"two"'],
  ['["a"]', '["b"]'],
  ['send()', 'other()'],
  ['{{x}}', '{{y}}'],
  ['fn()', 'fn(1)'],
  ['"data"', '"texte"'],
  ['Indice utile', 'TODO'],
]) {
  test('rejects altered assessment: ' + from, () =>
    assert.throws(() =>
      checkTranslation(parseTasks(task), parseTasks(taskFr.replace(from, to)), 'fr', 'task'),
    ),
  );
}
test('rejects an English copy posing as French', () =>
  assert.throws(() =>
    checkTranslation(parseTasks(task), parseTasks(taskFr), 'fr', 'task', parseTasks(taskFr)),
  ));
