import { describe, expect, it } from "vitest";

import { classifyCapturedText } from "../../src/domain/classify";

describe("classifyCapturedText", () => {
  it("classifies a deadline-like statement as a task", () => {
    expect(classifyCapturedText("提醒我下周提交 ICRA 视频").type).toBe("task");
  });

  it("classifies a build idea as a project or goal", () => {
    expect(["project", "goal"]).toContain(
      classifyCapturedText("我想做一个文献管理系统").type
    );
  });
});
