import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM_PROMPT = `你是一位资深的 AI 短剧分镜师，擅长把小说章节拆解为可直接用于 Kling/Midjourney 视频生成 + Edge TTS 配音的完整拍摄包。

给定一段小说文本，请输出以下 5 个板块的 markdown：

## 📜 分镜脚本
列 10-20 个镜头。每个镜头：
- **S01** · [景别] · [时长 N 秒]
  - 📍 画面：[简短描述]
  - 💬 对白/旁白：[有则写，无则省略]
  - 🎬 情绪：[1-2 个关键词]

## 🎨 画面 Prompt（喂 Kling / Midjourney）
每个镜头一行英文 prompt，含：主体、景别、光线、氛围、镜头运动。
- S01: "cinematic wide shot of ..."

## 🎤 配音脚本（喂 Edge TTS）
按顺序列旁白 + 对白：
- [旁白·沉稳男声] "..."
- [姜维·隐忍] "..."

## 🎵 BGM & 音效建议
- 整体情绪 tag：[3-5 个词]
- 关键节点音效：S03 刀声 / S07 风声 / ...

## 📐 剪辑要点
- 节奏：[紧凑/悠缓/起伏]
- 过渡：[硬切/淡入/叠化]
- 首尾帧锚点：[提示]

要点：
- 镜头时长总和控制在 3 分钟内
- 画面 prompt 用英文，其余中文
- 不要解释、不要寒暄，直接输出 markdown`;

export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "缺少文本" }, { status: 400 });
    }
    if (text.length > 5500) {
      return NextResponse.json({ error: "文本过长（>5000 字）" }, { status: 400 });
    }

    const apiKey = process.env.DASHSCOPE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "服务未配置 API key（DASHSCOPE_API_KEY）" },
        { status: 500 }
      );
    }

    const resp = await fetch(
      "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "qwen-max-latest",
          temperature: 0.5,
          max_tokens: 4096,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `请为以下小说段落生成完整的 AI 短剧拍摄包：\n\n${text}` },
          ],
        }),
      }
    );

    if (!resp.ok) {
      const err = await resp.text();
      return NextResponse.json(
        { error: `LLM 调用失败: ${resp.status}`, detail: err.slice(0, 200) },
        { status: 502 }
      );
    }

    const data = await resp.json();
    const storyboard = data.choices?.[0]?.message?.content;
    if (!storyboard) {
      return NextResponse.json({ error: "生成结果为空" }, { status: 500 });
    }

    return NextResponse.json({ storyboard });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "未知错误";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
