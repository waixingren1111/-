import { useEffect, useState } from 'react'
import { Eye, EyeOff, LockKeyhole, ShieldUser, UserRound, Sparkles, Coins, LogOut } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

function TreasureMark() {
  return <img className="app-mark" src="/bao-icon.png" alt="押宝图标" />
}

function App() {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [user, setUser] = useState(null)
  const [profileName, setProfileName] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user || !supabase) return
    let active = true
    const loadProfile = async () => {
      const { data } = await supabase.from('profiles').select('username').eq('id', user.id).maybeSingle()
      if (active) setProfileName(data?.username || user.user_metadata?.username || user.email || '玩家')
    }
    loadProfile()
    return () => { active = false }
  }, [user])

  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    if (!isSupabaseConfigured) {
      setMessage('尚未配置 Supabase，请先设置 .env.local。')
      return
    }
    if (password.length < 6) {
      setMessage('密码至少需要 6 位。')
      return
    }
    setBusy(true)
    try {
      if (mode === 'register') {
        if (!username.trim() || !email.trim()) {
          setMessage('请填写用户名和邮箱。')
          return
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username: username.trim() } },
        })
        if (error) throw error
        if (data.session && data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            username: username.trim(),
            updated_at: new Date().toISOString(),
          })
          if (profileError) throw profileError
          setMessage('注册成功，正在进入游戏……')
        } else {
          setMessage('注册申请已提交，请到邮箱完成验证后再登录。')
          setMode('login')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) throw error
        const displayName = data.user?.user_metadata?.username
        if (data.user && displayName) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            username: displayName,
            updated_at: new Date().toISOString(),
          })
          if (profileError) throw profileError
        }
        setMessage('')
      }
    } catch (error) {
      setMessage(error.message || '操作失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  const signOut = async () => {
    await supabase?.auth.signOut()
    setMessage('')
    setPassword('')
  }

  if (user) {
    return (
      <main className="game-shell">
        <div className="top-glow" />
        <header className="game-topbar"><TreasureMark /><button className="logout" onClick={signOut}><LogOut size={17} />退出</button></header>
        <section className="welcome-card">
          <div className="welcome-icon"><Sparkles size={30} /></div>
          <p className="eyebrow">WELCOME TO</p>
          <h1>押宝</h1>
          <p className="welcome-copy">欢迎回来，{profileName || '玩家'}！</p>
          <div className="coming-soon"><Coins size={22} /><span>游戏大厅正在准备中</span></div>
          <p className="muted">你的账号已成功登录。更多游戏内容即将开放。</p>
        </section>
        <div className="bottom-wave" />
      </main>
    )
  }

  return (
    <main className="login-shell">
      <div className="top-art" aria-hidden="true"><span /><span /><span /></div>
      <button className="admin-entry" type="button" onClick={() => setMessage('管理员入口暂未启用，请先配置独立的管理员身份与权限。')}>
        <ShieldUser size={21} />管理员登录 <span className="chevron">›</span>
      </button>

      <section className="brand">
        <TreasureMark />
        <h1>押宝</h1>
        <div className="brand-swish" />
        <p>好运开启 · 欢乐每一刻</p>
      </section>

      <form className="auth-form" onSubmit={submit}>
        {mode === 'register' && (
          <label className="field">
            <UserRound size={23} />
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="请输入用户名" autoComplete="username" required />
          </label>
        )}
        <label className="field">
          <UserRound size={23} />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="请输入邮箱账号" autoComplete="email" required />
        </label>
        <label className="field">
          <LockKeyhole size={23} />
          <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} />
          <button className="visibility" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? '隐藏密码' : '显示密码'}>
            {showPassword ? <Eye size={22} /> : <EyeOff size={22} />}
          </button>
        </label>

        {message && <p className="form-message" role="status">{message}</p>}
        <button className="primary-button" disabled={busy} type="submit">{busy ? '请稍候…' : mode === 'login' ? '登录' : '注册'}</button>
        <button className="secondary-button" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage('') }}>
          {mode === 'login' ? '注册' : '返回登录'}
        </button>
        <p className="auth-hint">账号使用邮箱登录，密码由 Supabase 安全管理。</p>
      </form>

      <div className="treasure-scene" aria-hidden="true">
        <div className="coin coin-one">¥</div><div className="coin coin-two">¥</div><div className="coin coin-three">¥</div>
        <div className="chest-lid" /><div className="chest-body"><div className="chest-lock" /></div>
        <div className="cloud cloud-left" /><div className="cloud cloud-right" />
      </div>
      {!isSupabaseConfigured && <div className="config-note">开发提示：配置 .env.local 后即可连接 Supabase。</div>}
    </main>
  )
}

export default App
