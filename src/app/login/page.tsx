"use client";

import { useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isErr, setIsErr] = useState(false);

  const supabase = useMemo(() => {
    if (typeof window === "undefined") return null;
    return createSupabaseBrowserClient();
  }, []);

  function normalize(p: string) {
    const d = p.replace(/\D/g, "");
    if (d.startsWith("86") && d.length === 13) return "+" + d;
    if (d.length === 11) return "+86" + d;
    return "+" + d;
  }

  async function sendOtp() {
    if (!/^1\d{10}$/.test(phone.replace(/\D/g, ""))) {
      setIsErr(true); setMsg("请输入 11 位手机号"); return;
    }
    if (!supabase) return;
    setLoading(true); setMsg(null); setIsErr(false);
    const { error } = await supabase.auth.signInWithOtp({
      phone: normalize(phone),
    });
    setLoading(false);
    if (error) {
      setIsErr(true); setMsg(error.message);
    } else {
      setStep("otp");
      setMsg("验证码已发送（如未配置短信服务，请联系管理员）");
    }
  }

  async function verifyOtp() {
    if (otp.length !== 6) { setIsErr(true); setMsg("验证码为 6 位数字"); return; }
    if (!supabase) return;
    setLoading(true); setMsg(null); setIsErr(false);
    const { error } = await supabase.auth.verifyOtp({
      phone: normalize(phone),
      token: otp,
      type: "sms",
    });
    setLoading(false);
    if (error) {
      setIsErr(true); setMsg(error.message);
    } else {
      window.location.href = "/";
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
            手机号验证码，首次登录自动注册，送 3 次免费生成。
          </p>

          {step === "phone" && (
            <>
              <label className="block text-sm text-slate-300 mb-2">手机号</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="13XXXXXXXXX"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm mb-4 focus:outline-none focus:border-amber-500/50"
                maxLength={11}
              />
              <button
                onClick={sendOtp}
                disabled={loading || phone.length < 11}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-semibold text-sm hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 transition"
              >
                {loading ? "发送中..." : "获取验证码"}
              </button>
            </>
          )}

          {step === "otp" && (
            <>
              <label className="block text-sm text-slate-300 mb-2">
                验证码（发到 {phone}）
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6 位数字"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm mb-4 tracking-widest text-center text-lg focus:outline-none focus:border-amber-500/50"
                maxLength={6}
              />
              <button
                onClick={verifyOtp}
                disabled={loading || otp.length < 6}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-semibold text-sm hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 transition mb-2"
              >
                {loading ? "验证中..." : "登录"}
              </button>
              <button
                onClick={() => { setStep("phone"); setMsg(null); setOtp(""); }}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-300"
              >
                ← 返回修改手机号
              </button>
            </>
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
