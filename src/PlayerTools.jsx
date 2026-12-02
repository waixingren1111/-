import React from 'react'
import { Wallet, ArrowUpFromLine, ArrowDownToLine, Gift, History, TrendingUp, ClipboardList, MessageCircle, Send } from 'lucide-react'

const fmt = (n) => Number(n || 0).toLocaleString('zh-CN')
const dateFmt = (v) => v ? new Date(v).toLocaleString('zh-CN', { hour12: false }) : '—'
const statusLabel = (s) => s === 'pending' ? '待审核' : s === 'approved' ? '已通过' : '已驳回'
const sourceLabel = (s) => ({ credit:'上分', debit:'下分', welfare:'福利', game:'游戏', adjustment:'后台调整' }[s] || s)

export default function PlayerTools(props) {
  const { view, setView, profileName, wallet, pointRequests, welfareRequests, ledger, gameRecords,
    requestAmount, setRequestAmount, requestType, setRequestType, welfareAmount, setWelfareAmount, welfareNote, setWelfareNote,
    submitting, createPointRequest, createWelfareRequest, user, supportMessages, supportInput,
    setSupportInput, supportSending, sendSupportMessage, refreshSupportMessages } = props
  const back = <button className="player-tool-back" onClick={() => setView('lobby')}>‹ 返回游戏大厅</button>
  if (view === 'support') return <section className="player-tool-page">
    <div className="player-tool-head">{back}<div><span>LIVE CUSTOMER SERVICE</span><h1>在线客服</h1><p>在这里直接与平台管理员沟通</p></div></div>
    <section className="support-chat">
      <div className="support-chat-title"><MessageCircle size={20}/><div><b>押宝在线客服</b><small>消息将发送给平台管理员</small></div><button onClick={refreshSupportMessages}>刷新</button></div>
      <div className="support-chat-messages">{supportMessages.map(m => <div key={m.id} className={m.sender_id === user.id ? 'support-message mine' : 'support-message theirs'}><span>{m.sender_id === user.id ? '我' : '平台管理员'}</span><p>{m.body}</p><small>{dateFmt(m.created_at)}</small></div>)}{!supportMessages.length && <div className="support-empty"><b>您好，需要什么帮助？</b><span>发送消息后管理员即可查看并回复。</span></div>}</div>
      <form className="support-send" onSubmit={e => sendSupportMessage(e, user.id)}><input value={supportInput} onChange={e => setSupportInput(e.target.value)} maxLength={2000} placeholder="输入您要咨询的内容…" required/><button disabled={supportSending || !supportInput.trim()}><Send size={17}/>{supportSending ? '发送中' : '发送'}</button></form>
    </section>
  </section>
  if (view === 'wallet') return <section className="player-tool-page">
    <div className="player-tool-head">{back}<div><span>PLAYER POINTS</span><h1>上下分</h1><p>当前剩余积分：<b>{fmt(wallet?.balance ?? 0)}</b> · 提交后由管理员审核</p></div></div>
    <section className="panel"><div className="panel-heading"><h2><Wallet size={19}/>积分申请</h2></div>
      <div className="request-form">
        <div className="bet-options">
          <button type="button" className={requestType === 'credit' ? 'bet-choice selected' : 'bet-choice'} onClick={() => setRequestType('credit')}><ArrowUpFromLine size={16}/>申请上分</button>
          <button type="button" className={requestType === 'debit' ? 'bet-choice selected' : 'bet-choice'} onClick={() => setRequestType('debit')}><ArrowDownToLine size={16}/>申请下分</button>
        </div>
        <form onSubmit={createPointRequest}>
          <label>{requestType === 'credit' ? '上分数字' : '下分数字'}
            <input type="number" min="1" step="1" max={requestType === 'debit' ? Number(wallet?.balance ?? 0) : undefined} value={requestAmount} onChange={e => setRequestAmount(e.target.value)} required inputMode="numeric" placeholder={requestType === 'credit' ? '请输入申请上分数字' : '请输入申请下分数字'}/>
          </label>
          {requestType === 'debit' && <small>最多可申请下分 {fmt(wallet?.balance ?? 0)} 积分；审核通过时会再次核对余额。</small>}
          <button className="form-submit" disabled={submitting || !requestAmount || !Number.isSafeInteger(Number(requestAmount)) || Number(requestAmount) <= 0 || (requestType === 'debit' && Number(requestAmount) > Number(wallet?.balance ?? 0))}>{submitting ? '提交中…' : requestType === 'credit' ? '提交上分申请' : '提交下分申请'}</button>
        </form>
      </div>
    </section>
    <section className="panel"><div className="panel-heading"><h2><ClipboardList size={19}/>我的上下分申请记录</h2></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>申请类型</th><th>申请数字</th><th>状态</th><th>申请时间</th></tr></thead><tbody>{pointRequests.map(r => <tr key={r.id}><td>{r.request_type === 'credit' ? '上分' : '下分'}</td><td>{fmt(r.amount)}</td><td>{statusLabel(r.status)}</td><td>{dateFmt(r.created_at)}</td></tr>)}{!pointRequests.length && <tr><td colSpan="4" className="empty-cell">暂无申请记录</td></tr>}</tbody></table></div></section>
  </section>
  if (view === 'ledger') return <section className="player-tool-page">
    <div className="player-tool-head">{back}<div><span>POINT HISTORY</span><h1>积分流水</h1><p>核对每一笔积分变动与游戏结果</p></div></div>
    <section className="panel"><div className="panel-heading"><h2><History size={19}/>积分变动明细</h2></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>类型</th><th>变动</th><th>变动后余额</th><th>说明</th><th>时间</th></tr></thead><tbody>{ledger.map(r => <tr key={r.id}><td>{sourceLabel(r.source)}</td><td>{fmt(r.delta)}</td><td>{fmt(r.balance_after)}</td><td>{r.note || '—'}</td><td>{dateFmt(r.created_at)}</td></tr>)}{!ledger.length && <tr><td colSpan="5" className="empty-cell">暂无积分流水</td></tr>}</tbody></table></div></section>
    <section className="panel"><div className="panel-heading"><h2><TrendingUp size={19}/>游戏输赢记录</h2></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>游戏</th><th>下注</th><th>输赢</th><th>时间</th></tr></thead><tbody>{gameRecords.map(r => <tr key={r.id}><td>{r.game_name}</td><td>{fmt(r.stake)}</td><td>{fmt(r.net_result)}</td><td>{dateFmt(r.created_at)}</td></tr>)}{!gameRecords.length && <tr><td colSpan="4" className="empty-cell">暂无游戏记录</td></tr>}</tbody></table></div></section>
  </section>
  if (view === 'welfare') return <section className="player-tool-page">
    <div className="player-tool-head">{back}<div><span>PLAYER BENEFITS</span><h1>福利申请</h1><p>提交申请后由管理员审核处理</p></div></div>
    <section className="panel"><div className="panel-heading"><h2><Gift size={19}/>提交福利申请</h2></div><form className="request-form" onSubmit={createWelfareRequest}><label>申请积分<input type="number" min="1" step="1" value={welfareAmount} onChange={e => setWelfareAmount(e.target.value)} required/></label><label>申请说明<input value={welfareNote} onChange={e => setWelfareNote(e.target.value)}/></label><button className="form-submit" disabled={submitting}>{submitting ? '提交中…' : '提交福利申请'}</button></form></section>
    <section className="panel"><div className="panel-heading"><h2><ClipboardList size={19}/>我的福利申请记录</h2></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>积分</th><th>说明</th><th>状态</th><th>申请时间</th></tr></thead><tbody>{welfareRequests.map(r => <tr key={r.id}><td>{fmt(r.amount)}</td><td>{r.note || '—'}</td><td>{statusLabel(r.status)}</td><td>{dateFmt(r.created_at)}</td></tr>)}{!welfareRequests.length && <tr><td colSpan="4" className="empty-cell">暂无福利申请</td></tr>}</tbody></table></div></section>
  </section>
  return <section className="player-tool-page"><div className="player-tool-head">{back}<div><h1>玩家中心</h1><p>{profileName}</p></div></div></section>
}
