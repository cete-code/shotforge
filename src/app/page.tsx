"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Quota = { free: number; paid: number; tier: string };

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<{ phone?: string; id: string } | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);

  useEffect(() => {
    const sb = createSupabaseBrowserClient();
    sb.auth.getUser().then(({ data }) => {
      if (data.user) setUser({ id: data.user.id, phone: data.user.phone });
    });
  }, []);

  async function logout() {
    const sb = createSupabaseBrowserClient();
    await sb.auth.signOut();
    setUser(null);
    setQuota(null);
  }

  async function generate() {
    if (!text.trim()) {
      setError("请先粘贴一段小说文本");
      return;
    }
    if (text.length > 5000) {
      setError(`文本过长（${text.length}/5000 字）`);
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.redirectTo) {
          window.location.href = data.redirectTo;
          return;
        }
        throw new Error(data.error || "生成失败");
      }
      setResult(data.storyboard);
      if (data.quota) setQuota(data.quota);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "生成失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-900 font-bold text-xl">
              S
            </div>
            <span className="text-xl font-semibold tracking-wide">ShotForge</span>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Beta
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {user ? (
              <>
                {quota && (
                  <span className="text-slate-400">
                    免费 {quota.free} · 付费 {quota.paid}
                    {quota.tier !== "free" ? ` · ${quota.tier}` : ""}
                  </span>
                )}
                <span className="text-slate-500">{user.phone}</span>
                <button onClick={logout} className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700">
                  登出
                </button>
              </>
            ) : (
              <a href="/login" className="px-3 py-1 rounded bg-amber-500 text-slate-900 font-semibold hover:bg-amber-400">
                登录 / 注册
              </a>
            )}
          </div>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
          一段小说文本，
          <br />
          <span className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-transparent">
            一份完整的 AI 短剧拍摄包。
          </span>
        </h1>
        <p className="text-slate-400 text-lg mb-10 max-w-2xl">
          粘贴你的小说章节，1 分钟拿到分镜脚本 + 画面 prompt + 配音脚本 +
          BGM/剪辑建议，直接喂给 Kling / Edge TTS 下游工具。
        </p>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 mb-6">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="粘贴一段小说文本（最多 5000 字）..."
            className="w-full h-56 bg-slate-950 border border-slate-800 rounded-lg p-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500/50 resize-none"
            disabled={loading}
          />
          <div className="flex items-center justify-between mt-4">
            <span className="text-xs text-slate-500">
              {text.length} / 5000 字
            </span>
            <button
              onClick={generate}
              disabled={loading || !text.trim()}
              className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-semibold text-sm hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              {loading ? "生成中..." : "⚡ 一键生成分镜"}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-950/50 border border-red-900 rounded-lg p-4 text-red-300 text-sm mb-6">
            ⚠️ {error}
          </div>
        )}

        {result && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-amber-300">分镜结果</h2>
              <button
                onClick={() => navigator.clipboard.writeText(result)}
                className="text-xs px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                复制全文
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-sm text-slate-200 font-mono leading-relaxed">
              {result}
            </pre>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-16">
          <Feature icon="📜" title="分镜脚本" desc="10-20 镜头，含画面/对白/时长" />
          <Feature icon="🎨" title="画面 Prompt" desc="Kling/Midjourney 可直接用" />
          <Feature icon="🎤" title="配音脚本" desc="角色标注 + Edge TTS 兼容" />
        </div>

        <div className="mt-16 border-t border-slate-800 pt-10">
          <h3 className="text-xl font-semibold mb-4">价格</h3>
          <div className="grid md:grid-cols-4 gap-3">
            <Price tier="试用" price="¥0" note="1 章 / 仅分镜" />
            <Price tier="单次" price="¥19.9" note="1 章完整包" />
            <Price tier="月卡" price="¥69" note="30 章 / 全功能" highlight />
            <Price tier="年卡" price="¥599" note="300 章 / 折合 ¥1.7/章" />
          </div>
        </div>

        <footer className="mt-20 pt-10 border-t border-slate-800 text-xs text-slate-600 flex justify-between">
          <span>© 2026 ShotForge · by 北望长安</span>
          <span>v0.1 Beta</span>
        </footer>
      </section>
    </main>
  );
}

function Feature({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="bg-slate-900/30 border border-slate-800 rounded-lg p-4">
      <div className="text-2xl mb-2">{icon}</div>
      <div className="font-semibold mb-1">{title}</div>
      <div className="text-xs text-slate-400">{desc}</div>
    </div>
  );
}

function Price({
  tier, price, note, highlight,
}: { tier: string; price: string; note: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-lg p-4 border ${
        highlight
          ? "bg-amber-500/10 border-amber-500/50"
          : "bg-slate-900/30 border-slate-800"
      }`}
    >
      <div className="text-sm text-slate-400 mb-1">{tier}</div>
      <div className={`text-2xl font-bold mb-1 ${highlight ? "text-amber-300" : "text-slate-100"}`}>
        {price}
      </div>
      <div className="text-xs text-slate-500">{note}</div>
    </div>
  );
}
