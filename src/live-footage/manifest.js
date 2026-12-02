/**
 * 真人押宝影像素材库清单
 *
 * 只有完成原片审看、授权核验、人物/场景连续性验收后，才能把 status 改为 "approved"
 * 并填写 public/live-footage/ 下的本地资源路径。
 * 不允许用扑克发牌/洗牌/筹码视频填充押宝动作槽位。
 */
export const LIVE_FOOTAGE_LIBRARY = {
  version: 1,
  performer: {
    profile: "同一位亚洲男性庄家；白衬衫、黑马甲；全套镜头服装、发型、手部保持一致",
    status: "casting_required",
  },
  environment: {
    profile: "同一间私人押宝房；深色木饰面、暖色灯光、灰白长桌",
    status: "shoot_or_license_required",
  },
  clips: {
    roomWide: {
      gamePhase: "ready",
      description: "玩家视角全景；庄家正对玩家，双手与桌面均清晰",
      status: "missing",
      src: null,
      license: null,
    },
    coinFlickClose: {
      gamePhase: "spin",
      description: "同一庄家在桌面中央弹起两枚五分硬币；镜头推进，硬币旋转特写",
      status: "missing",
      src: null,
      license: null,
    },
    reachForBowl: {
      gamePhase: "reach",
      description: "庄家双手自然伸向白色瓷碗，动作方向与桌面空间连续",
      status: "missing",
      src: null,
      license: null,
    },
    coverCoins: {
      gamePhase: "lift",
      description: "庄家拿起白色瓷碗并垂直扣下；碗落桌后两枚硬币完全不可见",
      status: "missing",
      src: null,
      license: null,
    },
    coveredTable: {
      gamePhase: "cover",
      description: "固定机位或连续镜头；瓷碗稳定倒扣在两枚硬币上，下注期间不得露出硬币",
      status: "missing",
      src: null,
      license: null,
    },
    uncoverBowl: {
      gamePhase: "uncover",
      description: "倒计时结束后，同一庄家真实抬碗揭示硬币；手、碗、硬币关系清楚",
      status: "missing",
      src: null,
      license: null,
    },
    resultHold: {
      gamePhase: "revealed",
      description: "揭示后的硬币结果特写与庄家反应；结果画面必须与服务端开奖结果一致",
      status: "missing",
      src: null,
      license: null,
    },
  },
};

export const FOOTAGE_PHASES = Object.freeze([
  "ready", "spin", "reach", "lift", "cover", "betting", "uncover", "revealed",
]);

/**
 * 结算/下注始终由现有服务端逻辑负责。影像层只播放已审核的表现素材，
 * 不得从视频帧、文件名或客户端随机数推导开奖结果。
 */
