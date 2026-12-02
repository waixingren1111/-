/**
 * 虚拟庄家押宝视觉资产清单
 * 资产由项目自制/生成；登记生成来源、提示词版本、文件哈希与审核结果。
 * 未完成连续性验收前保持 missing，不能伪称为成片。
 */
export const LIVE_FOOTAGE_LIBRARY = {
  version: 2,
  performer: {
    profile: "同一位写实风格亚洲男性虚拟庄家；白衬衫、黑马甲；面部、发型、手部和服装跨镜头一致",
    status: "asset_creation_required",
  },
  environment: {
    profile: "同一间私人押宝房；深色木饰面、暖色电影灯光、灰白长桌",
    status: "asset_creation_required",
  },
  clips: {
    roomWide: { gamePhase: "ready", description: "玩家视角全景；庄家正对玩家，双手与桌面清晰", status: "missing", src: null, provenance: null },
    coinFlickClose: { gamePhase: "spin", description: "庄家弹起两枚五分硬币；镜头推进至旋转硬币特写", status: "missing", src: null, provenance: null },
    reachForBowl: { gamePhase: "reach", description: "同一庄家双手自然伸向白色瓷碗", status: "missing", src: null, provenance: null },
    coverCoins: { gamePhase: "lift", description: "庄家拿起白色瓷碗并垂直扣下，碗落桌后硬币完全遮挡", status: "missing", src: null, provenance: null },
    coveredTable: { gamePhase: "cover", description: "白瓷碗稳定倒扣；下注期间两枚硬币始终不可见", status: "missing", src: null, provenance: null },
    uncoverBowl: { gamePhase: "uncover", description: "倒计时结束，同一庄家缓慢抬碗揭示硬币", status: "missing", src: null, provenance: null },
    resultHold: { gamePhase: "revealed", description: "揭示后结果特写；硬币朝向必须由服务端结果数据驱动", status: "missing", src: null, provenance: null },
  },
};
export const FOOTAGE_PHASES = Object.freeze([
  "ready", "spin", "reach", "lift", "cover", "betting", "uncover", "revealed",
]);
/** 视觉资产只表现动作；Supabase round 数据仍是开奖结果和结算的唯一来源。 */
