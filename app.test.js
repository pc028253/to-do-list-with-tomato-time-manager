const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createFallbackState,
  formatTimer,
  getFilteredTasks,
  createExportContent,
} = require("./app.js");

test("createFallbackState returns the default app state", () => {
  assert.deepEqual(createFallbackState(), {
    tasks: [],
    filter: "all",
    mode: "focus",
    selectedTaskId: null,
  });
});

test("formatTimer formats seconds as mm:ss", () => {
  assert.equal(formatTimer(25 * 60), "25:00");
  assert.equal(formatTimer(65), "01:05");
  assert.equal(formatTimer(0), "00:00");
});

test("getFilteredTasks returns tasks for each filter", () => {
  const tasks = [
    { id: "1", title: "未完成", done: false },
    { id: "2", title: "已完成", done: true },
  ];

  assert.deepEqual(getFilteredTasks(tasks, "all"), tasks);
  assert.deepEqual(getFilteredTasks(tasks, "active"), [tasks[0]]);
  assert.deepEqual(getFilteredTasks(tasks, "done"), [tasks[1]]);
});

test("createExportContent builds document text", () => {
  const content = createExportContent(
    [
      { title: "整理待辦", done: false },
      { title: "完成測試", done: true },
    ],
    "2026/06/17 10:00:00",
  );

  assert.match(content, /^Focus List 待辦清單/);
  assert.match(content, /匯出時間：2026\/06\/17 10:00:00/);
  assert.match(content, /1\. \[未完成\] 整理待辦/);
  assert.match(content, /2\. \[已完成\] 完成測試/);
});
