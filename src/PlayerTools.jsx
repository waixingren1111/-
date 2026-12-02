import React from 'react'

export default function PlayerTools({ setView }) {
  return (
    <section className="player-tool-page">
      <button className="player-tool-back" onClick={() => setView('lobby')}>‹ 返回游戏大厅</button>
    </section>
  )
}
