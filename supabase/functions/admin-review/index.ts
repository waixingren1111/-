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
    const authorization = req.headers.get("Authorization") ?? "";
    const token = authorization.replace(/^Bearer\\s+/i, "");
    if (!token || token === authorization) return reply({ error: "需要登录。" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "登录已过期，请重新登录。" }, 401);
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: adminRow, error: adminError } = await admin.from("admin_users")
      .select("user_id").eq("user_id", authData.user.id).maybeSingle();
    if (adminError || !adminRow) return reply({ error: "没有管理员权限。" }, 403);
    const { action, request_id, decision } = await req.json();
    if (typeof request_id !== "string" || !/^[0-9a-f-]{36}$/i.test(request_id)) return reply({ error: "申请编号无效。" }, 400);
    if (!["approved", "rejected"].includes(decision)) return reply({ error: "审核操作无效。" }, 400);
    const rpcName = action === "point" ? "review_point_request"
      : action === "welfare" ? "review_welfare_request" : null;
    if (!rpcName) return reply({ error: "不支持的审核类型。" }, 400);
    const { error } = await admin.rpc(rpcName, { p_request_id: request_id, p_decision: decision, p_admin_id: authData.user.id });
    if (error) {
      const message = error.message.includes("insufficient balance") ? "玩家积分不足，不能通过下分申请。"
        : error.message.includes("request not pending") ? "该申请已处理，请刷新列表。"
        : error.message.includes("not authorized") ? "管理员权限验证失败。" : "审核失败，请刷新后重试。";
      return reply({ error: message }, 400);
    }
    return reply({ success: true });
  } catch (_error) {
    return reply({ error: "请求无效，请稍后重试。" }, 400);
  }
});