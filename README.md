# 押宝

基于 React + Vite + Supabase Auth 的移动端优先登录入口。

## 已实现
- 红金宝箱风格 SVG App 图标与登录页视觉。
- 邮箱 + 密码注册、登录、退出。
- 注册时填写玩家昵称；认证成功后写入 `public.profiles`。
- 登录成功显示游戏大厅占位页，后续可接入正式玩法。
- Supabase Row Level Security：玩家只能读取、创建和更新自己的资料。

## 本地运行
1. 安装 Node.js 22 或更高版本。
2. 复制环境变量文件：`cp .env.example .env.local`
3. 在 `.env.local` 中填写 Supabase Project URL 和 Publishable Key。
4. 安装依赖并启动：
   ```bash
   npm install
   npm run dev
   ```

## Supabase
项目 URL：`https://nsjlypzkvtnmipimicnn.supabase.co`

在 Supabase Auth 设置中确认 Email provider 已启用，并按需要设置邮件确认。前端只能使用 publishable/anon key；绝不能把 service_role 或 secret key 放进浏览器。

## 账号说明
Supabase 密码认证当前采用邮箱作为登录标识；注册额外收集玩家昵称。若要实现“用户名直接登录”，需要增加服务端安全映射流程，不能在浏览器中查询其他用户的邮箱。

## 管理员
页面保留管理员入口提示。真正的管理员登录与管理权限必须通过可信服务端授予的 app_metadata/角色表及 RLS 策略实现，不能仅凭前端按钮或用户可自行修改的 user_metadata 授权。

## 图标
`public/bao-icon.svg` 是按参考图绘制的矢量近似图标。正式发布 iOS/Android 时，建议再导出平台要求尺寸的 PNG/ICO 资源。
