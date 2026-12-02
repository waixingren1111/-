import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Eye, EyeOff, LockKeyhole, Shield, UserRound, Sparkles, Coins, LogOut,
  Wallet, ArrowDownToLine, ArrowUpFromLine, Gift, History, RefreshCw, Check, X,
  ClipboardList, Users, TrendingUp, AlertCircle, MessageCircle, Send, ArrowLeft, BookOpen
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import GameTable from './GameTable.jsx'
import LobbyScene from './LobbyScene.jsx'

function TreasureMark() {
  return <img className="app-mark" src={`${import.meta.env.BASE_URL}bao-icon.png`} alt="押宝图标" />
}

const fmt = (n) => Number(n || 0).toLocaleString('zh-CN')
const dateFmt = (value) => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—'
const statusLabel = (s) => s === 'pending' ? '待审核' : s === 'approved' ? '已通过' : '已驳回'
const sourceLabel = (s) => ({ credit: '上分', debit: '下分', welfare: '福利', game: '游戏', adjustment: '后台调整' }[s] || s)

function App() {
  const [mode, setMode] = useState('login')
  const [adminLogin, setAdminLogin] = useState(false)
  const [playerView, setPlayerView] = useState('lobby')
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [username, setUsername] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [user, setUser] = useState(null)
  const [profileName, setProfileName] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminView, setAdminView] = useState(false)
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')
  const [wallet, setWallet] = useState(null)
  const [pointRequests, setPointRequests] = useState([])
  const [welfareRequests, setWelfareRequests] = useState([])
  const [ledger, setLedger] = useState([])
  const [gameRecords, setGameRecords] = useState([])
  const [players, setPlayers] = useState([])
  const [allWallets, setAllWallets] = useState([])
  const [allPointRequests, setAllPointRequests] = useState([])
  const [allWelfareRequests, setAllWelfareRequests] = useState([])
  const [allLedger, setAllLedger] = useState([])
  const [allGames, setAllGames] = useState([])
  const [allRake, setAllRake] = useState([])
  const [requestType, setRequestType] = useState('credit')
  const [requestAmount, setRequestAmount] = useState('')
  const [requestNote, setRequestNote] = useState('')
  const [welfareAmount, setWelfareAmount] = useState('')
  const [welfareNote, setWelfareNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reviewing, setReviewing] = useState('')
  const [supportMessages, setSupportMessages] = useState([])
  const [supportInput, setSupportInput] = useState('')
  const [supportTarget, setSupportTarget] = useState('')
  const [supportSending, setSupportSending] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const loadDashboard = useCallback(async () => {
    if (!user || !supabase) return
    setLoadingData(true)
    setDataError('')
    try {
      const [{ data: profile, error: profileError }, { data: adminRow, error: adminError }] = await Promise.all([
        supabase.from('profiles').select('username').eq('id', user.id).maybeSingle(),
        supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle(),
      ])
      if (profileError) throw profileError
      if (adminError) throw adminError
      const adminMode = Boolean(adminRow)
      setIsAdmin(adminMode)
      setAdminView(adminMode)
      setProfileName(profile?.username || user.user_metadata?.username || '玩家')

      if (adminMode) {
        const results = await Promise.all([
          supabase.from('profiles').select('id,username,created_at').order('created_at', { ascending: false }),
          supabase.from('player_wallets').select('user_id,balance,updated_at'),
          supabase.from('point_requests').select('*').order('created_at', { ascending: false }),
          supabase.from('welfare_requests').select('*').order('created_at', { ascending: false }),
          supabase.from('point_ledger').select('*').order('created_at', { ascending: false }),
          supabase.from('game_records').select('*').order('created_at', { ascending: false }),
          supabase.from('game_house_rake').select('*').order('created_at', { ascending: false }),
          supabase.from('support_messages').select('*').order('created_at', { ascending: true }),
        ])
        const error = results.find((r) => r.error)?.error
        if (error) throw error
        const [p, w, pr, wr, l, g, rake, support] = results.map((r) => r.data || [])
        setPlayers(p); setAllWallets(w); setAllPointRequests(pr); setAllWelfareRequests(wr); setAllLedger(l); setAllGames(g); setAllRake(rake); setSupportMessages(support)
      } else {
        const results = await Promise.all([
          supabase.from('player_wallets').select('balance,updated_at').eq('user_id', user.id).maybeSingle(),
          supabase.from('point_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('welfare_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('point_ledger').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('game_records').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('support_messages').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        ])
        const error = results.find((r) => r.error)?.error
        if (error) throw error
        setWallet(results[0].data); setPointRequests(results[1].data || [])
        setWelfareRequests(results[2].data || []); setLedger(results[3].data || []); setGameRecords(results[4].data || []); setSupportMessages(results[5].data || [])
      }
    } catch (error) {
      setDataError(error.message || '读取资料失败，请刷新重试。')
    } finally {
      setLoadingData(false)
    }
  }, [user])

  useEffect(() => { loadDashboard() }, [loadDashboard])

  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    if (!isSupabaseConfigured) { setMessage('尚未配置 Supabase。'); return }
    if (password.length < 8) { setMessage('密码至少需要 8 位。'); return }
    setBusy(true)
    try {
      const cleanUsername = username.trim()
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleanUsername)) throw new Error('用户名需为 3–20 位字母、数字、下划线或短横线。')
      if (mode === 'register' && password !== confirmPassword) throw new Error('两次输入的密码不一致。')
      const { data, error } = await supabase.functions.invoke('username-auth', {
        body: { action: mode === 'register' ? 'register' : 'login', username: cleanUsername, password },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      if (!data?.session) throw new Error('登录服务未返回有效会话。')
      const { error: sessionError } = await supabase.auth.setSession(data.session)
      if (sessionError) throw sessionError
      if (adminLogin) {
        const authUserId = data.session.user?.id
        const { data: adminRow, error: adminError } = await supabase.from('admin_users').select('user_id').eq('user_id', authUserId).maybeSingle()
        if (adminError) throw adminError
        if (!adminRow) { await supabase.auth.signOut(); throw new Error('该账号没有管理员权限，请使用管理员账号登录。') }
      }
      setAdminLogin(false)
      setMessage(mode === 'register' ? '注册成功，正在进入押宝……' : '')
      setPassword(''); setConfirmPassword('')
    } catch (error) {
      setMessage(error.message || '操作失败，请稍后重试。')
    } finally { setBusy(false) }
  }

  const signOut = async () => {
    await supabase?.auth.signOut()
    setMessage(''); setPassword(''); setConfirmPassword('')
    setIsAdmin(false); setAdminView(false)
  }

  const createPointRequest = async (event) => {
    event.preventDefault()
    const amount = Number(requestAmount)
    if (!Number.isSafeInteger(amount) || amount <= 0) { setDataError('请输入大于 0 的整数积分。'); return }
    setSubmitting(true); setDataError('')
    try {
      const { error } = await supabase.from('point_requests').insert({
        user_id: user.id, request_type: requestType, amount, note: requestNote.trim() || null, status: 'pending',
      })
      if (error) throw error
      setRequestAmount(''); setRequestNote('')
      await loadDashboard()
    } catch (error) { setDataError(error.message || '申请提交失败。') }
    finally { setSubmitting(false) }
  }

  const createWelfareRequest = async (event) => {
    event.preventDefault()
    const amount = Number(welfareAmount)
    if (!Number.isSafeInteger(amount) || amount <= 0) { setDataError('请输入大于 0 的整数积分。'); return }
    setSubmitting(true); setDataError('')
    try {
      const { error } = await supabase.from('welfare_requests').insert({
        user_id: user.id, amount, note: welfareNote.trim() || null, status: 'pending',
      })
      if (error) throw error
      setWelfareAmount(''); setWelfareNote('')
      await loadDashboard()
    } catch (error) { setDataError(error.message || '福利申请提交失败。') }
    finally { setSubmitting(false) }
  }

  const review = async (kind, id, decision) => {
    const key = kind + id + decision
    setReviewing(key); setDataError('')
    try {
      const { data, error } = await supabase.functions.invoke('admin-review', {
        body: { action: kind, request_id: id, decision },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      await loadDashboard()
    } catch (error) { setDataError(error.message || '审核失败。') }
    finally { setReviewing('') }
  }

  const refreshSupportMessages = useCallback(async () => {
    if (!user || !supabase) return
    try {
      let query = supabase.from('support_messages').select('*').order('created_at', { ascending: true })
      if (!isAdmin) query = query.eq('user_id', user.id)
      const { data, error } = await query
      if (error) throw error
      setSupportMessages(data || [])
    } catch (error) { setDataError(error.message || '客服消息读取失败。') }
  }, [user, isAdmin])

  useEffect(() => {
    if (!user || !supabase) return
    const channel = supabase.channel('support-chat-' + user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'support_messages' }, refreshSupportMessages).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user, refreshSupportMessages])

  const sendSupportMessage = async (event, targetId) => {
    event.preventDefault()
    const body = supportInput.trim()
    if (!body || !targetId) return
    setSupportSending(true); setDataError('')
    try {
      const { error } = await supabase.from('support_messages').insert({ user_id: targetId, sender_id: user.id, body })
      if (error) throw error
      setSupportInput('')
      await refreshSupportMessages()
    } catch (error) { setDataError(error.message || '客服消息发送失败。') }
    finally { setSupportSending(false) }
  }
  const playerStats = useMemo(() => {
    const map = new Map()
    for (const row of allLedger) map.set(row.user_id, (map.get(row.user_id) || 0) + Math.abs(Number(row.delta || 0)))
    const wins = new Map()
    for (const row of allGames) wins.set(row.user_id, (wins.get(row.user_id) || 0) + Number(row.net_result || 0))
    return { turnover: map, wins }
  }, [allLedger, allGames])

  const adminNames = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.username])), [players])
  const walletMap = useMemo(() => Object.fromEntries(allWallets.map((w) => [w.user_id, w.balance])), [allWallets])
  const pendingPoint = allPointRequests.filter((r) => r.status === 'pending')
  const pendingWelfare = allWelfareRequests.filter((r) => r.status === 'pending')

  if (user) {
    const balance = wallet?.balance ?? 0
    return (
      <main className={isAdmin ? "app-dashboard" : "app-dashboard player-dashboard"}>
        {isAdmin && <header className="dash-header">
          <div className="dash-brand"><TreasureMark /><div><b>押宝</b><small>好运开启 · 欢乐每一刻</small></div></div>
          <div className="dash-actions">
            {isAdmin && <button className={adminView ? 'small-action active' : 'small-action'} onClick={() => setAdminView(!adminView)}><Shield size={16} />{adminView ? '玩家钱包' : '管理后台'}</button>}
            <button className="small-action" onClick={loadDashboard} disabled={loadingData}><RefreshCw size={16} />刷新</button>
            <button className="small-action" onClick={signOut}><LogOut size={16} />退出</button>
          </div>
        </header>}
        <div className="dash-content">
          {dataError && <div className="notice error"><AlertCircle size={17} />{dataError}</div>}
          {loadingData && <div className="loading-line">正在同步账户资料…</div>}
          {isAdmin && adminView ? (
            <>
              <div className="dash-title-row"><div><span className="eyebrow">ADMIN CONTROL CENTER</span><h1>管理员后台</h1><p>管理玩家、积分申请、福利审核与游戏流水。</p></div><span className="admin-chip"><Shield size={15} />管理员</span></div>
              <div className="stat-grid">
                <div className="stat-card"><Users /><span>玩家总数</span><b>{players.length}</b></div>
                <div className="stat-card"><ClipboardList /><span>待审核上/下分</span><b>{pendingPoint.length}</b></div>
                <div className="stat-card"><Gift /><span>待审核福利</span><b>{pendingWelfare.length}</b></div>
                <div className="stat-card"><TrendingUp /><span>游戏记录</span><b>{allGames.length}</b></div>
                <div className="stat-card"><Coins /><span>后台抽水累计</span><b>{fmt(allRake.reduce((sum, row) => sum + Number(row.amount || 0), 0))}</b></div>
              </div>
              <section className="panel">
                <div className="panel-heading"><h2><Users size={19} />玩家总表</h2><span>{players.length} 位玩家</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>用户名</th><th>当前积分</th><th>积分总流水</th><th>总输赢</th><th>上/下分申请</th><th>福利申请</th><th>注册时间</th></tr></thead><tbody>
                  {players.map((p) => {
                    const pointCount = allPointRequests.filter((r) => r.user_id === p.id).length
                    const welfareCount = allWelfareRequests.filter((r) => r.user_id === p.id).length
                    return <tr key={p.id}><td><b>{p.username}</b></td><td className="number-cell">{fmt(walletMap[p.id] ?? 0)}</td><td>{fmt(playerStats.turnover.get(p.id) || 0)}</td><td className={(playerStats.wins.get(p.id) || 0) >= 0 ? 'positive' : 'negative'}>{fmt(playerStats.wins.get(p.id) || 0)}</td><td>{pointCount} 笔</td><td>{welfareCount} 笔</td><td>{dateFmt(p.created_at)}</td></tr>
                  })}
                  {players.length === 0 && <tr><td colSpan="7" className="empty-cell">目前还没有玩家注册。</td></tr>}
                </tbody></table></div>
              </section>
              <section className="panel">
                <div className="panel-heading"><h2><ArrowUpFromLine size={19} />上下分申请审核</h2><span>{pendingPoint.length} 条待处理</span></div>
                <div className="request-list">
                  {pendingPoint.map((r) => <div className="review-row" key={r.id}><div className="request-main"><b>{adminNames[r.user_id] || '未知玩家'} · {r.request_type === 'credit' ? '上分申请' : '下分申请'}</b><strong>{fmt(r.amount)} 积分</strong><small>{r.note || '未填写备注'} · {dateFmt(r.created_at)}</small></div><div className="review-actions"><button className="approve" disabled={!!reviewing} onClick={() => review('point', r.id, 'approved')}><Check size={15}/>同意</button><button className="reject" disabled={!!reviewing} onClick={() => review('point', r.id, 'rejected')}><X size={15}/>驳回</button></div></div>)}
                  {pendingPoint.length === 0 && <p className="empty-note">暂无待审核的上下分申请。</p>}
                </div>
              </section>
              <section className="panel">
                <div className="panel-heading"><h2><History size={19} />上下分申请总记录</h2><span>全部记录</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>玩家</th><th>类型</th><th>申请积分</th><th>备注</th><th>状态</th><th>申请日期</th><th>审核日期</th></tr></thead><tbody>
                  {allPointRequests.map((r) => <tr key={r.id}><td>{adminNames[r.user_id] || '未知玩家'}</td><td>{r.request_type === 'credit' ? '上分' : '下分'}</td><td>{fmt(r.amount)}</td><td>{r.note || '—'}</td><td><span className={'status-pill ' + r.status}>{statusLabel(r.status)}</span></td><td>{dateFmt(r.created_at)}</td><td>{dateFmt(r.reviewed_at)}</td></tr>)}
                  {allPointRequests.length === 0 && <tr><td colSpan="7" className="empty-cell">暂无上下分申请记录。</td></tr>}
                </tbody></table></div>
              </section>
              <section className="panel">
                <div className="panel-heading"><h2><Gift size={19} />福利申请审核</h2><span>{pendingWelfare.length} 条待处理</span></div>
                <div className="request-list">
                  {pendingWelfare.map((r) => <div className="review-row" key={r.id}><div className="request-main"><b>{adminNames[r.user_id] || '未知玩家'} · 福利申请</b><strong>{fmt(r.amount)} 积分</strong><small>{r.note || '未填写备注'} · {dateFmt(r.created_at)}</small></div><div className="review-actions"><button className="approve" disabled={!!reviewing} onClick={() => review('welfare', r.id, 'approved')}><Check size={15}/>同意</button><button className="reject" disabled={!!reviewing} onClick={() => review('welfare', r.id, 'rejected')}><X size={15}/>驳回</button></div></div>)}
                  {pendingWelfare.length === 0 && <p className="empty-note">暂无待审核的福利申请。</p>}
                </div>
              </section>
              <section className="panel">
                <div className="panel-heading"><h2><History size={19} />福利申请记录</h2><span>全部记录</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>玩家</th><th>申请日期</th><th>申请积分</th><th>状态</th><th>审核日期</th></tr></thead><tbody>
                  {allWelfareRequests.map((r) => <tr key={r.id}><td>{adminNames[r.user_id] || '未知玩家'}</td><td>{dateFmt(r.created_at)}</td><td>{fmt(r.amount)}</td><td><span className={'status-pill ' + r.status}>{statusLabel(r.status)}</span></td><td>{dateFmt(r.reviewed_at)}</td></tr>)}
                  {allWelfareRequests.length === 0 && <tr><td colSpan="5" className="empty-cell">暂无福利记录。</td></tr>}
                </tbody></table></div>
              </section>
              <section className="panel">
                <div className="panel-heading"><h2><History size={19} />最近游戏输赢记录</h2><span>{allGames.length} 局</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>玩家</th><th>游戏</th><th>下注</th><th>本局输赢</th><th>时间</th></tr></thead><tbody>
                  {allGames.slice(0,100).map((g) => <tr key={g.id}><td>{adminNames[g.user_id] || '未知玩家'}</td><td>{g.game_name}</td><td>{fmt(g.stake)}</td><td className={g.net_result >= 0 ? 'positive' : 'negative'}>{g.net_result > 0 ? '+' : ''}{fmt(g.net_result)}</td><td>{dateFmt(g.created_at)}</td></tr>)}
                  {allGames.length === 0 && <tr><td colSpan="5" className="empty-cell">暂无游戏记录；游戏结算功能接入后会自动显示。</td></tr>}
                </tbody></table></div>
              </section>
            </>
          ) : !isAdmin && playerView === 'room' && selectedRoom ? (
            <GameTable room={selectedRoom} initialBalance={wallet?.balance ?? 0} onSettled={loadDashboard} onBack={() => { loadDashboard(); setSelectedRoom(null); setPlayerView('lobby') }} />
           ) : !isAdmin && playerView === 'lobby' ? (
            <section className="lobby-shell vault-lobby">
              <header className="lobby-player-header">
                <div className="lobby-player-brand"><TreasureMark/><div><b>押宝游戏大厅</b><small>好运开启 · 欢乐每一刻</small></div></div>
                <div className="lobby-player-identity">
                  <span>玩家用户名：<b>{profileName || username || '玩家'}</b></span>
                  <span>剩余积分：<b>{fmt(wallet?.balance ?? 0)}</b></span>
                </div>
              </header>
              <nav className="lobby-side-nav" aria-label="玩家导航">
                <button onClick={() => { setDataError(''); setPlayerView('wallet') }}><Wallet size={17}/>钱包管理</button>
                <button onClick={() => { setDataError(''); setPlayerView('ledger') }}><History size={17}/>积分流水</button>
                <button onClick={() => { setDataError(''); setPlayerView('welfare') }}><Gift size={17}/>福利申请</button>
                <button onClick={() => { setDataError(''); setPlayerView('support'); refreshSupportMessages() }}><MessageCircle size={17}/>在线客服</button>
                <button className="lobby-exit" onClick={signOut}><LogOut size={16}/>退出</button>
              </nav>
              <div className="vault-welcome"><span className="eyebrow">THE DREAM TREASURE VAULT</span><h1>欢迎来到游戏大厅</h1><p>选择主题房间，开启你的幸运之旅</p></div>
              <div className="lobby-room-title vault-room-title"><h2>游戏大厅</h2><span>独立主题房间 · 3D 仿真场景</span></div>
              <LobbyScene rooms={[
                {id:'beginner',label:'初级宝库',base:10,desc:'轻松体验 · 入门之选',tone:'jade',accent:'#55d6ae'},
                {id:'middle',label:'中级宝库',base:50,desc:'进阶体验 · 稳步挑战',tone:'blue',accent:'#62bfff'},
                {id:'advanced',label:'高级宝库',base:100,desc:'高手云集 · 高阶挑战',tone:'purple',accent:'#c09aff'}
              ]} onEnter={(room) => { setDataError(''); setSelectedRoom(room); setPlayerView('room') }}/>
              {dataError && <div className="notice error">{dataError}</div>}
              <p className="lobby-footnote">进入房间无需积分；只有确认下注时才会检查余额并生成游戏记录。</p>
            </section>
          ) : (
            <>
              <div className="wallet-nav"><button onClick={() => setPlayerView('lobby')}>‹ 返回游戏大厅</button></div>
              <div className="dash-title-row"><div><span className="eyebrow">PLAYER WALLET</span><h1>欢迎回来，{profileName}</h1><p>在这里查看积分、提交申请和核对记录。</p></div>{isAdmin && <span className="admin-chip"><Shield size={15}/>管理员账号</span>}</div>
              <section className="wallet-hero">
                <div className="wallet-label"><Wallet size={19}/>我的游戏积分</div>
                <div className="wallet-balance">{fmt(balance)}</div>
                <div className="wallet-foot">钱包余额 · 更新于 {dateFmt(wallet?.updated_at)}</div>
              </section>
              <div className="player-form-grid">
                <section className="panel"><div className="panel-heading"><h2><ArrowUpFromLine size={19}/>上分 / 下分申请</h2></div>
                  <form className="request-form" onSubmit={createPointRequest}>
                    <div className="segmented"><button type="button" className={requestType === 'credit' ? 'selected' : ''} onClick={() => setRequestType('credit')}>申请上分</button><button type="button" className={requestType === 'debit' ? 'selected' : ''} onClick={() => setRequestType('debit')}>申请下分</button></div>
                    <label>申请积分<input type="number" min="1" step="1" value={requestAmount} onChange={(e) => setRequestAmount(e.target.value)} placeholder="请输入整数积分" required/></label>
                    <label>备注（选填）<input value={requestNote} onChange={(e) => setRequestNote(e.target.value)} placeholder="填写申请说明"/></label>
                    <button className="form-submit" disabled={submitting}>{submitting ? '提交中…' : '提交申请'}</button>
                  </form>
                </section>
                <section className="panel"><div className="panel-heading"><h2><Gift size={19}/>福利申请</h2></div>
                  <form className="request-form" onSubmit={createWelfareRequest}>
                    <label>申请积分<input type="number" min="1" step="1" value={welfareAmount} onChange={(e) => setWelfareAmount(e.target.value)} placeholder="请输入福利积分" required/></label>
                    <label>申请说明<input value={welfareNote} onChange={(e) => setWelfareNote(e.target.value)} placeholder="填写福利申请原因"/></label>
                    <button className="form-submit" disabled={submitting}>{submitting ? '提交中…' : '提交福利申请'}</button>
                  </form>
                </section>
              </div>
              <section className="panel"><div className="panel-heading"><h2><ClipboardList size={19}/>我的申请记录</h2></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>类型</th><th>积分</th><th>备注</th><th>状态</th><th>申请时间</th><th>审核时间</th></tr></thead><tbody>
                  {[...pointRequests.map((r) => ({...r, kind:r.request_type === 'credit' ? '上分' : '下分'})), ...welfareRequests.map((r) => ({...r,kind:'福利'}))].sort((a,b) => new Date(b.created_at)-new Date(a.created_at)).map((r) => <tr key={r.id}><td>{r.kind}</td><td>{fmt(r.amount)}</td><td>{r.note || '—'}</td><td><span className={'status-pill ' + r.status}>{statusLabel(r.status)}</span></td><td>{dateFmt(r.created_at)}</td><td>{dateFmt(r.reviewed_at)}</td></tr>)}
                  {pointRequests.length + welfareRequests.length === 0 && <tr><td colSpan="6" className="empty-cell">还没有申请记录。</td></tr>}
                </tbody></table></div>
              </section>
              <section className="panel"><div className="panel-heading"><h2><History size={19}/>积分流水</h2><span>累计变动 {fmt(ledger.reduce((sum,r) => sum + Math.abs(Number(r.delta)),0))}</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>类型</th><th>变动</th><th>变动后余额</th><th>说明</th><th>时间</th></tr></thead><tbody>
                  {ledger.map((r) => <tr key={r.id}><td>{sourceLabel(r.source)}</td><td className={r.delta >= 0 ? 'positive' : 'negative'}>{r.delta > 0 ? '+' : ''}{fmt(r.delta)}</td><td>{fmt(r.balance_after)}</td><td>{r.note || '—'}</td><td>{dateFmt(r.created_at)}</td></tr>)}
                  {ledger.length === 0 && <tr><td colSpan="5" className="empty-cell">暂无积分流水。</td></tr>}
                </tbody></table></div>
              </section>
              <section className="panel"><div className="panel-heading"><h2><TrendingUp size={19}/>游戏输赢</h2><span>累计 {fmt(gameRecords.reduce((sum,r) => sum + Number(r.net_result || 0),0))}</span></div>
                <div className="table-wrap"><table className="admin-table"><thead><tr><th>游戏</th><th>下注</th><th>本局输赢</th><th>时间</th></tr></thead><tbody>
                  {gameRecords.map((r) => <tr key={r.id}><td>{r.game_name}</td><td>{fmt(r.stake)}</td><td className={r.net_result >= 0 ? 'positive' : 'negative'}>{r.net_result > 0 ? '+' : ''}{fmt(r.net_result)}</td><td>{dateFmt(r.created_at)}</td></tr>)}
                  {gameRecords.length === 0 && <tr><td colSpan="4" className="empty-cell">暂时还没有游戏记录。</td></tr>}
                </tbody></table></div>
              </section>
            </>
          )}
          {isAdmin && <footer className="dash-footer">押宝 · 积分仅用于游戏内记录与管理</footer>}
        </div>
      </main>
    )
  }

  return (
    <main className="login-shell">
      <div className="top-art" aria-hidden="true"><span /><span /><span /></div>
      <section className="brand"><TreasureMark/><h1>押宝</h1><div className="brand-swish"/><p>好运开启 · 欢乐每一刻</p></section>
      <form className="auth-form" onSubmit={submit}>
        <label className="field"><UserRound size={23}/><input value={username} onChange={(e)=>setUsername(e.target.value)} placeholder="请输入用户名" autoComplete="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_-]{3,20}"/></label>
        <label className="field"><LockKeyhole size={23}/><input type={showPassword?'text':'password'} value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="请输入密码" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={8}/><button className="visibility" type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?'隐藏密码':'显示密码'}>{showPassword?<Eye size={22}/>:<EyeOff size={22}/>}</button></label>
        {mode==='register' && <label className="field"><LockKeyhole size={23}/><input type={showPassword?'text':'password'} value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} placeholder="请再次输入密码" autoComplete="new-password" required minLength={8}/></label>}
        {message && <p className="form-message" role="status">{message}</p>}
        <button className="primary-button" disabled={busy}>{busy?'请稍候…':mode==='login'?'登录':'注册'}</button>
        <button className="secondary-button" type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setAdminLogin(false);setMessage('')}}>{mode==='login'?'注册':'返回登录'}</button>
        {mode==='login' && <button className="admin-login-entry" type="button" onClick={()=>{setAdminLogin(!adminLogin);setMessage('')}}><Shield size={16}/>{adminLogin?'切换普通玩家登录':'管理员入口'}</button>}
      </form>
    </main>
  )
}

export default App
