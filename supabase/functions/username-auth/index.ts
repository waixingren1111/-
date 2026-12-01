import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const { action, username, password } = await req.json();
    const name = typeof username === "string" ? username.trim() : "";
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(name)) return reply({ error: "用户名需为 3–20 位字母、数字、下划线或短横线。" }, 400);
    if (typeof password !== "string" || password.length < 8 || password.length > 72) return reply({ error: "密码长度需为 8–72 位。" }, 400);

    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const email = name.toLowerCase() + "@accounts.yabao.invalid";
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

    if (action === "register") {
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { username: name },
      });
      if (error || !data.user) return reply({ error: error?.message?.toLowerCase().includes("already") ? "用户名已被注册。" : "注册失败，请稍后重试。" }, 400);
      const { error: profileError } = await admin.from("profiles").insert({ id: data.user.id, username: name });
      if (profileError) {
        await admin.auth.admin.deleteUser(data.user.id);
        return reply({ error: profileError.code === "23505" ? "用户名已被注册。" : "创建玩家资料失败。" }, 400);
      }
    } else if (action !== "login") {
      return reply({ error: "不支持的操作。" }, 400);
    }

    const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: signed, error: signError } = await client.auth.signInWithPassword({ email, password });
    if (signError || !signed.session) return reply({ error: action === "register" ? "账号已创建，但登录失败，请重试登录。" : "用户名或密码错误。" }, 401);
    return reply({ session: signed.session, user: signed.user });
  } catch (_e) {
    return reply({ error: "请求无效，请稍后重试。" }, 400);
  }
});