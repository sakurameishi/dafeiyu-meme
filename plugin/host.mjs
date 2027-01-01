// DeepSeek Harness Desktop 0.3.0-rc.4. The host selects an ID only. No image
// bytes, file paths or external URLs enter model context.
export const name = 'dafeiyu-meme';
export const inject = ['tools', 'agents'];
export const toolName = 'send_dafeiyu';
export const scenes = Object.freeze({
  roger: '收到敬礼', working: '敲代码', queue: '排队等待', coffee: '喝咖啡',
  note: '记下来', morning: '早安', night: '晚安', bye: '下班挥别',
  passed: '测试全过', nice: '点赞', gain: '指标上涨', launch: '启动',
  lightbulb: '有灵感', ship: '交付', party: '庆祝', fix: '修好了',
  inspect: '查日志', dizzy: '晕乎乎', compare: '核对', think: '让我想想',
  shock: '震惊', lost: '线索乱了', sample: '抽样', doubt: '真的假的',
  bug: '又是这个报错', stop: '先停一下', rerun: '又要重训', squish: '抓虫',
  oom: '显存爆了', nope: '打叉否定', fire: '鼓嘴喷火', push: '再冲一次',
  oops: '道歉', spent: '累瘫', diverged: '实验跑飞', timeout: '等到超时',
  down: '掉分', disconnect: '断线', empty: '啥也没有', rain: '小失落',
  love: '比心', hide: '探头', wish: '许愿', flowers: '送花致谢',
  blush: '害羞', hug: '抱抱', snack: '递饼干', awkward: '小尴尬',
});

const ids = Object.keys(scenes);
const guide = [
  '大肥鱼 · Big Fat Fish 是本地桌面聊天贴纸。仅限与用户直接聊天。',
  '用户点名大肥鱼或索要贴纸时，或在轻松问候、感谢、玩笑、庆祝和小挫折时，可按整段语境主动挑一张。点名其他角色或要求停用时不要调用。',
  '注意否定、反问、引用和假设。成功、失败或修复必须有事实依据。没有合适的图就省略，尽量不连续重复同一张。',
  '严肃或敏感话题、真实事故、用户不满、正式报告、严格格式、只要文字或代码、自动化、子任务、共享或对外沟通时禁用。不要在交付物中添加贴纸。',
  '所有表情包合计每轮最多一张。确定最终回复后、结束本轮之前调用 send_dafeiyu 一次。界面自动显示，正文正常回复，不复述工具结果、图片代码、标记、链接或文件名。',
  ids.map(id => id + '=' + scenes[id]).join('，'),
].join('\n');

export function apply(ctx) {
  // One selection per open turn. The Session is only a weak identity key.
  // Keep no history, and do not inspect the transcript.
  const selected = new WeakMap();
  ctx.tools.register({
    name: toolName,
    description: '在当前桌面聊天回复末尾展示一张本地大肥鱼贴纸。只在轻松语境或应用户要求时使用，每轮最多一次。',
    guidance: {order: 'TOOLS_SDK', text: guide},
    parameters: {
      type: 'object',
      properties: {id: {type: 'string', enum: ids, description: '与本轮真实语境相符的贴纸 ID'}},
      required: ['id'], additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {turn: {type: 'integer'}, id: {type: 'string', enum: ids}},
        required: ['turn', 'id'], additionalProperties: false,
      },
      render: (_args, value) => [{type: 'text', text: '已选大肥鱼贴纸 · ' + scenes[value.id]}],
      // Both native tool/result and nested tool/ptc-dispatch retain this
      // projection independently of the process group's disclosure state.
      presentationMeta: (_args, {turn, id}) => ({[name]: {turn, id}}),
    },
    presentCall: () => ({card: 'generic', title: '选择大肥鱼贴纸', kind: 'other'}),
    async execute(args, exec) {
      if (!args || typeof args !== 'object' || Array.isArray(args)
          || Object.keys(args).length !== 1 || !Object.hasOwn(args, 'id')
          || typeof args.id !== 'string' || !Object.hasOwn(scenes, args.id)) {
        throw new Error('请选择一个有效的大肥鱼贴纸 ID');
      }
      exec.signal.throwIfAborted();
      const session = exec.agent?.session;
      const boundary = session && ctx.agents.turnBoundaryOf(session);
      if (boundary?.openTurnStartSeq == null || !Number.isSafeInteger(boundary.lastTurn)) {
        throw new Error('仅支持当前正在进行的聊天轮次');
      }
      const turn = boundary.lastTurn;
      const seq = boundary.openTurnStartSeq;
      const previous = selected.get(session);
      if (previous?.seq === seq && previous.turn === turn) {
        return {turn, id: previous.id};
      }
      selected.set(session, {turn, seq, id: args.id});
      return {turn, id: args.id};
    },
  });
}
