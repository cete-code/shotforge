"use client";

import { useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isErr, setIsErr] = useState(false);

  const supabase = useMemo(() => {
    if (typeof window === "undefined") return null;
    return createSupabaseBrowserClient();
  }, []);

  async function sendMagicLink() {
    if (!email || !email.includes("@")) {
      setIsErr(true); setMsg("请输入有效邮箱"); return;
    }
    if (!supabase) return;
    setLoading(true); setMsg(null); setIsErr(false);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (error) {
      setIsErr(true); setMsg(error.message);
    } else {
      setSent(true);
      setMsg("登录链接已发到你的邮箱，请查收（含垃圾箱）");
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-900 font-bold text-xl">
            S
          </div>
          <span className="text-xl font-semibold">ShotForge</span>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
          <h1 className="text-2xl font-bold mb-2">登录 / 注册</h1>
          <p className="text-slate-400 text-sm mb-6">
            输入邮箱，收到登录链接即可进入。首次登录自动注册，送 3 次免费生成。
          </p>

          {!sent ? (
            <>
              <label className="block text-sm text-slate-300 mb-2">邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm mb-4 focus:outline-none focus:border-amber-500/50"
                onKeyDown={(e) => e.key === "Enter" && sendMagicLink()}
              />
              <button
                onClick={sendMagicLink}
                disabled={loading || !email.includes("@")}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-semibold text-sm hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 transition"
              >
                {loading ? "发送中..." : "📧 发送登录链接"}
              </button>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">📬</div>
              <p className="text-slate-200 mb-2">登录链接已发到</p>
              <p className="text-amber-300 font-semibold mb-4">{email}</p>
              <p className="text-slate-400 text-sm mb-6">
                点击邮件中的链接即可登录。找不到的话看看垃圾箱。
              </p>
              <button
                onClick={() => { setSent(false); setMsg(null); }}
                className="text-xs text-slate-500 hover:text-slate-300 underline"
              >
                换一个邮箱
              </button>
            </div>
          )}

          {msg && (
            <div
              className={`mt-4 p-3 rounded-lg text-xs ${
                isErr
                  ? "bg-red-950/50 border border-red-900 text-red-300"
                  : "bg-emerald-950/50 border border-emerald-900 text-emerald-300"
              }`}
            >
              {msg}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          登录即同意服务条款与隐私政策 · © 2026 ShotForge
        </p>
      </div>
    </main>
  );
}
