import type { ItemType } from "../storage/schema.js";

import { normalizeCapturedText } from "./normalize.js";

export type ClassifiedCapture = {
  rawText: string;
  normalizedText: string;
  title: string;
  type: ItemType;
};

function inferType(text: string): ItemType {
  if (/(提醒我|明天|下周|提交|发邮件|截止)/u.test(text)) {
    return "task";
  }

  if (/(每天|每周|最近需要|养成|习惯)/u.test(text)) {
    return "habit";
  }

  if (/(我想做|做一个|搭建|开发|系统|项目)/u.test(text)) {
    return "project";
  }

  if (/(目标|长期|未来|希望)/u.test(text)) {
    return "goal";
  }

  return "task";
}

export function classifyCapturedText(rawText: string): ClassifiedCapture {
  const normalizedText = normalizeCapturedText(rawText);

  return {
    rawText,
    normalizedText,
    title: normalizedText,
    type: inferType(normalizedText)
  };
}
