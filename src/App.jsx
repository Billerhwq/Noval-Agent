import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Command,
  FileDiff,
  GitBranch,
  GitCommit,
  GripVertical,
  Info,
  Italic,
  Library,
  Link2,
  ListTree,
  Lock,
  MapPin,
  MoreHorizontal,
  Package,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Play,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Undo2,
  UserRound,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: '作品总览', shortLabel: '总览', icon: BookOpen },
  { id: 'write', label: '写作工作台', shortLabel: '写作', icon: PenLine },
  { id: 'plan', label: '章节规划', shortLabel: '规划', icon: ListTree },
  { id: 'bible', label: '故事资料', shortLabel: '资料', icon: Library },
  { id: 'review', label: '审校', shortLabel: '审校', icon: ShieldCheck, count: 3 },
];

const VIEW_TITLES = {
  ...Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item.label])),
  threads: '伏笔管理',
  commit: '确认事实变更',
  atlas: '原型功能图集',
};

const NAV_PARENT = { threads: 'plan', commit: 'review' };

const INITIAL_SCENES = [
  {
    id: '3-1',
    number: '场景 1',
    title: '潜入病院',
    state: '已确认',
    words: 824,
    goal: '避开夜班保安，进入封存区',
    obstacle: '走廊监控仍在工作',
    turn: '林默发现有人刚刚来过',
    result: '他决定继续深入，而不是等待警方',
    location: '青岚病院 · 东楼',
    time: '第三日 22:40',
    prose: [
      '雨水沿着东楼的排水管往下冲，像有人在黑暗里反复翻动一叠旧纸。林默贴着墙根走到侧门，门锁上还留着新鲜的刮痕。',
      '他没有立刻伸手。玻璃门后，监控指示灯每隔两秒亮一次。值班室里没有人，桌上的白瓷杯却还冒着热气。',
      '林默等到屏幕切换画面，才把从档案馆借来的薄钢片送进锁舌。门开时没有声音，只有一股消毒水和潮墙混在一起的气味。',
    ],
    facts: ['东楼侧门可从外部撬开', '夜班保安暂时离开值班室'],
    thread: '失踪者病历被人提前取走',
  },
  {
    id: '3-2',
    number: '场景 2',
    title: '被调换的病历',
    state: '正在写',
    words: 1368,
    goal: '找到失踪者陆遥的原始病历',
    obstacle: '档案编号与目录不一致，保安开始巡楼',
    turn: '病历签名属于林默本人',
    result: '林默放弃报警，决定独自调查',
    location: '青岚病院 · 封存档案室',
    time: '第三日 23:10',
    prose: [
      '封存档案室比林默记忆中的窄。两排铁柜把过道挤成一条缝，顶灯只亮了一半，剩下的灯管在雨声里断续嗡鸣。',
      '他按目录找到第七柜。编号 94-17 的抽屉没有上锁，里面却不是陆遥的病历，而是一份三年前的设备报修单。纸张边缘很新，没有长期存放留下的黄斑。',
      '走廊尽头传来钥匙碰撞的轻响。林默把报修单塞回原位，指尖碰到抽屉内侧一小块翘起的胶带。胶带下面压着半张复印纸，只剩签名栏完整。',
      '他认得那两个字。林默。不是相似的笔迹，也不是同名的人。最后一笔向右上方挑起，和他每次仓促签收快递时一模一样。',
      '脚步声在门外停下。林默关掉手电，第一次没有去摸手机。他知道自己不能报警，至少今晚不能。',
    ],
    facts: ['94-17 抽屉中的原病历已被调换', '复印纸签名与林默笔迹一致'],
    thread: '主角与三年前事故的关系',
  },
  {
    id: '3-3',
    number: '场景 3',
    title: '巡楼者',
    state: '待写',
    words: 0,
    goal: '在不暴露身份的情况下离开东楼',
    obstacle: '巡楼者堵住唯一出口',
    turn: '巡楼者不是医院保安',
    result: '林默带走对方掉落的磁卡',
    location: '青岚病院 · 东楼楼梯间',
    time: '第三日 23:18',
    prose: ['场景计划已经确认，正文尚未生成。'],
    facts: ['巡楼者身份待定', '磁卡可进入地下层'],
    thread: '假保安的雇主',
  },
  {
    id: '3-4',
    number: '场景 4',
    title: '不再报警',
    state: '待确认',
    words: 420,
    goal: '重新判断可以信任的人',
    obstacle: '搭档周询连续来电',
    turn: '来电背景中出现病院钟声',
    result: '林默删除准备发送的定位',
    location: '青岚病院 · 后巷',
    time: '第三日 23:31',
    prose: [
      '林默站在后巷的雨棚下，看着周询的名字第三次亮起。电话接通前的一瞬，他听见听筒另一端传来钟声。',
      '那是东楼每到半点才会响的旧钟。周询说自己还在城南，离这里至少四十分钟。',
    ],
    facts: ['周询可能已到病院附近'],
    thread: '周询是否隐瞒行踪',
  },
];

const CODEX_ENTRIES = [
  {
    id: 'linmo',
    type: '人物',
    name: '林默',
    icon: UserRound,
    meta: '主视角 · 记者',
    summary: '调查三年前青岚病院事故的记者。习惯在压力下独自承担风险。',
    details: [
      ['当前目标', '找到陆遥失踪前留下的病历'],
      ['已知信息', '病历编号 94-17；陆遥曾进入东楼'],
      ['未知信息', '自己为何在三年前的病历上签名'],
      ['当前位置', '青岚病院封存档案室'],
    ],
  },
  {
    id: 'zhouxun',
    type: '人物',
    name: '周询',
    icon: UserRound,
    meta: '搭档 · 摄影记者',
    summary: '林默长期合作的摄影记者。声称人在城南，但行踪出现矛盾。',
    details: [
      ['当前目标', '阻止林默继续调查'],
      ['已知信息', '知道病院东楼仍可进入'],
      ['秘密', '未向林默说明当晚真实位置'],
      ['关系', '合作 6 年，信任正在动摇'],
    ],
  },
  {
    id: 'hospital',
    type: '地点',
    name: '青岚病院',
    icon: MapPin,
    meta: '核心地点 · 已停用',
    summary: '三年前因火灾停用。东楼档案区和地下层仍有独立供电。',
    details: [
      ['东楼', '档案室、值班室、旧钟楼'],
      ['地下层', '需要特定磁卡进入'],
      ['公开记录', '火灾后所有病历已迁出'],
      ['矛盾', '当前档案室仍保存部分实体文件'],
    ],
  },
  {
    id: 'card',
    type: '物品',
    name: '灰色磁卡',
    icon: Package,
    meta: '未取得 · 计划出现',
    summary: '巡楼者携带的无标识磁卡，计划在场景 3 被林默取得。',
    details: [
      ['状态', '候选事实，尚未进入正式设定'],
      ['权限', '推测可进入地下层'],
      ['来源', '第三章场景 3 计划'],
      ['风险', '正文需要说明林默如何发现其用途'],
    ],
  },
];

const REVIEW_ISSUES = [
  {
    id: 'knowledge',
    severity: '阻断',
    title: '人物使用了尚未获得的信息',
    location: '场景 2 · 第 3 段',
    claim: '林默直接伸手寻找抽屉内侧的胶带。',
    evidence: '正式事实中没有人向林默说明胶带位置。当前动作缺少观察依据。',
    fix: '先让手电光照出胶带反光，再触发检查动作。',
  },
  {
    id: 'time',
    severity: '重要',
    title: '场景时间与巡楼记录不一致',
    location: '场景 2 · 结尾',
    claim: '脚步在 23:10 到达档案室门口。',
    evidence: '上一章确认保安每逢 15 分开始巡楼，需要解释提前出现。',
    fix: '将脚步声保留为伏笔，并明确此人不是按班次巡楼的保安。',
  },
  {
    id: 'pacing',
    severity: '建议',
    title: '签名揭示后的反应略短',
    location: '场景 2 · 第 4 段',
    claim: '主角确认签名后立即转入脚步声。',
    evidence: '本章核心转折需要一个可感知的决策停顿。',
    fix: '补充一个身体反应或错误记忆，但不要解释三年前真相。',
  },
];

const CHANGESET = [
  { id: 'event', type: '新增事件', label: '林默在 94-17 抽屉发现被调换的病历', source: '场景 2 · 第 2 段' },
  { id: 'fact', type: '新增事实', label: '复印纸上的签名与林默笔迹一致', source: '场景 2 · 第 4 段' },
  { id: 'goal', type: '更新状态', label: '林默的目标：向警方求助 → 独自调查', source: '场景 2 · 第 5 段' },
  { id: 'thread', type: '推进伏笔', label: '主角与三年前事故的关系：已埋设新证据', source: '场景 2 · 签名复印纸' },
  { id: 'location', type: '更新位置', label: '林默：东楼走廊 → 封存档案室', source: '场景 2 · 开头' },
];

function IconButton({ label, children, className = '', ...props }) {
  return (
    <button className={`icon-button ${className}`} data-tooltip={label} aria-label={label} {...props}>
      {children}
    </button>
  );
}

function StatusTag({ children, tone = 'neutral' }) {
  return <span className={`status-tag status-${tone}`}>{children}</span>;
}

function App() {
  const initialView = new URLSearchParams(window.location.search).get('view') || 'write';
  const [view, setView] = useState(VIEW_TITLES[initialView] ? initialView : 'write');
  const [scenes, setScenes] = useState(INITIAL_SCENES);
  const [selectedSceneId, setSelectedSceneId] = useState('3-2');
  const [inspectorOpen, setInspectorOpen] = useState(() => window.innerWidth > 860);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [agentState, setAgentState] = useState('ready');
  const [agentMode, setAgentMode] = useState('审校');
  const [resolvedIssues, setResolvedIssues] = useState([]);
  const [selectedIssueId, setSelectedIssueId] = useState('knowledge');
  const [selectedCodexId, setSelectedCodexId] = useState('linmo');
  const [selectedChanges, setSelectedChanges] = useState(CHANGESET.map((change) => change.id));
  const [committed, setCommitted] = useState(false);

  const selectedSceneIndex = scenes.findIndex((scene) => scene.id === selectedSceneId);
  const selectedScene = scenes[selectedSceneIndex] || scenes[0];
  const activeNavId = NAV_PARENT[view] || view;

  useEffect(() => {
    const handlePopState = () => {
      const next = new URLSearchParams(window.location.search).get('view') || 'write';
      setView(VIEW_TITLES[next] ? next : 'write');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  function navigate(nextView) {
    setView(nextView);
    const url = new URL(window.location.href);
    url.searchParams.set('view', nextView);
    window.history.pushState({}, '', url);
    setCommandOpen(false);
  }

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  }

  function runAgent() {
    if (agentState === 'running') return;
    setAgentState('running');
    window.setTimeout(() => {
      setAgentState('done');
      notify(`${agentMode}完成：发现 1 个需要确认的问题`);
      window.setTimeout(() => setAgentState('ready'), 1800);
    }, 1100);
  }

  function moveScene(id, delta) {
    const index = scenes.findIndex((scene) => scene.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= scenes.length) return;
    const next = [...scenes];
    [next[index], next[target]] = [next[target], next[index]];
    setScenes(next);
    notify('场景顺序已更新，尚未提交');
  }

  function resolveIssue(id) {
    setResolvedIssues((current) => (current.includes(id) ? current : [...current, id]));
    notify('已应用局部修复，锁定段落保持不变');
  }

  function toggleChange(id) {
    setSelectedChanges((current) =>
      current.includes(id) ? current.filter((changeId) => changeId !== id) : [...current, id],
    );
  }

  function commitChanges() {
    setCommitted(true);
    notify(`已提交 ${selectedChanges.length} 项变更，正式事实版本更新为 v13`);
  }

  const screenProps = {
    scenes,
    setScenes,
    selectedScene,
    selectedSceneId,
    setSelectedSceneId,
    selectedSceneIndex,
    inspectorOpen,
    setInspectorOpen,
    agentState,
    agentMode,
    setAgentMode,
    runAgent,
    navigate,
    notify,
    moveScene,
    resolvedIssues,
    selectedIssueId,
    setSelectedIssueId,
    resolveIssue,
    selectedCodexId,
    setSelectedCodexId,
    selectedChanges,
    toggleChange,
    committed,
    commitChanges,
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true"><BookOpen size={18} /></div>
          <div>
            <strong>长篇创作台</strong>
            <span>交互原型</span>
          </div>
        </div>
        <div className="topbar-context">
          <span>雾港来信</span>
          <span className="context-divider" />
          <strong>{VIEW_TITLES[view]}</strong>
        </div>
        <div className="topbar-actions">
          <button className="command-trigger" onClick={() => setCommandOpen(true)}>
            <Search size={16} />
            <span>搜索或前往</span>
            <kbd>Ctrl K</kbd>
          </button>
          <span className="save-state"><Check size={14} /> 已保存</span>
          {view === 'write' && (
            <IconButton label={inspectorOpen ? '收起检查器' : '打开检查器'} onClick={() => setInspectorOpen((open) => !open)}>
              {inspectorOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
            </IconButton>
          )}
          <IconButton label="更多项目操作"><MoreHorizontal size={19} /></IconButton>
        </div>
      </header>

      <aside className="sidebar" aria-label="项目导航">
        <div className="project-summary">
          <img src="/cover-foggy-forest.jpg" width="44" height="58" alt="雾港来信演示封面：雾林" />
          <div>
            <strong>雾港来信</strong>
            <span>演示项目 · 悬疑</span>
          </div>
          <ChevronDown size={16} aria-hidden="true" />
        </div>

        <nav className="primary-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon, count }) => (
            <a
              href={`?view=${id}`}
              key={id}
              className={activeNavId === id ? 'active' : ''}
              aria-current={activeNavId === id ? 'page' : undefined}
              onClick={(event) => { event.preventDefault(); navigate(id); }}
            >
              <Icon size={17} />
              <span>{label}</span>
              {count ? <b>{id === 'review' ? REVIEW_ISSUES.length - resolvedIssues.length : count}</b> : null}
            </a>
          ))}
        </nav>

        <div className="chapter-tree">
          <div className="sidebar-section-title">
            <span>手稿</span>
            <IconButton label="添加章节" className="small"><Plus size={15} /></IconButton>
          </div>
          <button><ChevronDown size={14} /> 第一部 · 潮痕</button>
          <button className="chapter"><span>01</span>没有寄出的信</button>
          <button className="chapter"><span>02</span>东楼名单</button>
          <button className="chapter selected"><span>03</span>雨夜病历</button>
          <button className="chapter"><span>04</span>地下层</button>
        </div>

        <div className="sidebar-footer">
          <span>正式事实 v12</span>
          <span>42,680 字</span>
        </div>
      </aside>

      <main className="app-main">
        {view === 'dashboard' && <Dashboard {...screenProps} />}
        {view === 'write' && <WriteWorkspace {...screenProps} />}
        {view === 'plan' && <PlanView {...screenProps} />}
        {view === 'bible' && <BibleView {...screenProps} />}
        {view === 'threads' && <ThreadsView {...screenProps} />}
        {view === 'review' && <ReviewView {...screenProps} />}
        {view === 'commit' && <CommitView {...screenProps} />}
        {view === 'atlas' && <AtlasView {...screenProps} />}
      </main>

      <nav className="mobile-nav" aria-label="移动端导航">
        {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => (
          <a href={`?view=${id}`} key={id} className={activeNavId === id ? 'active' : ''} aria-current={activeNavId === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); navigate(id); }}>
            <Icon size={18} /><span>{shortLabel}</span>
          </a>
        ))}
      </nav>

      {commandOpen && (
        <div className="command-backdrop" role="presentation" onMouseDown={() => setCommandOpen(false)}>
          <section className="command-menu" role="dialog" aria-modal="true" aria-label="搜索或前往" onMouseDown={(event) => event.stopPropagation()}>
            <label className="command-input">
              <Search size={18} />
              <input autoFocus placeholder="搜索界面或命令…" />
              <kbd>Esc</kbd>
            </label>
            <div className="command-results">
              <span>前往</span>
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => navigate(id)}>
                  <Icon size={17} /><span>{label}</span><ArrowRight size={15} />
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">
        <CheckCircle2 size={17} />{toast}
      </div>
    </div>
  );
}

function PageHeader({ title, description, actions }) {
  return (
    <div className="page-header">
      <div><h1>{title}</h1><p>{description}</p></div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

function Dashboard({ navigate }) {
  return (
    <div className="screen scrollable dashboard-screen">
      <PageHeader
        title="雾港来信"
        description="演示项目 · 第一部《潮痕》正在创作"
        actions={<button className="primary-button" onClick={() => navigate('write')}><PenLine size={16} />继续第三章</button>}
      />
      <section className="dashboard-band project-progress">
        <div className="progress-copy">
          <span>手稿进度</span>
          <strong>42,680 <small>/ 120,000 字</small></strong>
        </div>
        <div className="progress-track"><span style={{ width: '35.5%' }} /></div>
        <div className="progress-notes"><span>4 章</span><span>18 个场景</span><span>正式事实 v12</span></div>
      </section>
      <div className="dashboard-columns">
        <section className="dashboard-section">
          <div className="section-heading"><div><h2>当前章节</h2><p>第三章 · 雨夜病历</p></div><button className="text-button" onClick={() => navigate('plan')}>打开规划<ArrowRight size={15} /></button></div>
          <div className="scene-progress-list">
            {INITIAL_SCENES.map((scene, index) => (
              <button key={scene.id} onClick={() => navigate('write')}>
                <span className={`scene-index ${index === 1 ? 'current' : ''}`}>{index + 1}</span>
                <div><strong>{scene.title}</strong><small>{scene.goal}</small></div>
                <StatusTag tone={scene.state === '正在写' ? 'accent' : scene.state === '已确认' ? 'success' : 'neutral'}>{scene.state}</StatusTag>
              </button>
            ))}
          </div>
        </section>
        <aside className="dashboard-aside">
          <section>
            <div className="section-heading"><h2>等待处理</h2></div>
            <button onClick={() => navigate('review')}><CircleAlert size={17} /><span><strong>3 个连续性问题</strong><small>其中 1 个会阻止章节提交</small></span><ArrowRight size={15} /></button>
            <button onClick={() => navigate('commit')}><FileDiff size={17} /><span><strong>5 项事实变更</strong><small>正文确认后才能写入正式记忆</small></span><ArrowRight size={15} /></button>
          </section>
          <section>
            <div className="section-heading"><h2>开放伏笔</h2><span>7 条</span></div>
            <ul className="compact-list">
              <li><i className="thread-dot blue" /><span>主角与三年前事故的关系</span><b>第 18 章</b></li>
              <li><i className="thread-dot amber" /><span>周询是否隐瞒行踪</span><b>第 8 章</b></li>
              <li><i className="thread-dot red" /><span>陆遥留下的第二份名单</span><b>未安排</b></li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function WriteWorkspace({ scenes, selectedScene, selectedSceneId, setSelectedSceneId, inspectorOpen, setInspectorOpen, agentState, agentMode, setAgentMode, runAgent, navigate }) {
  const [structureOpen, setStructureOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState('context');
  const structureDialogRef = useRef(null);
  const inspectorDialogRef = useRef(null);
  const inspectorWasOpenRef = useRef(inspectorOpen);

  useEffect(() => {
    if (!structureOpen) return undefined;
    const dialog = structureDialogRef.current;
    const returnFocus = document.activeElement;
    const focusable = () => [...dialog.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
    dialog.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setStructureOpen(false);
      }
      if (event.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      returnFocus?.focus?.();
    };
  }, [structureOpen]);

  useEffect(() => {
    const wasOpen = inspectorWasOpenRef.current;
    inspectorWasOpenRef.current = inspectorOpen;
    if (!inspectorOpen || wasOpen || window.innerWidth > 860) return undefined;
    const dialog = inspectorDialogRef.current;
    const returnFocus = document.activeElement;
    const focusable = () => [...dialog.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
    dialog.focus();
    const handleKey = (event) => {
      if (document.querySelector('.structure-overlay')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setInspectorOpen(false);
      }
      if (event.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      returnFocus?.focus?.();
    };
  }, [inspectorOpen, setInspectorOpen]);

  return (
    <div className={`writing-stage ${inspectorOpen ? '' : 'inspector-collapsed'}`}>
      {structureOpen && (
        <section ref={structureDialogRef} className="structure-overlay" role="dialog" aria-modal="true" aria-label="当前段落的结构影响" tabIndex={-1}>
          <div className="structure-graph">
            <div className="structure-title">
              <div><strong>当前段落的结构影响</strong><span>选择节点可查看来源、影响章节和回退边界</span></div>
              <IconButton label="收起结构图" onClick={() => setStructureOpen(false)}><X size={18} /></IconButton>
            </div>
            <i className="structure-line line-one" /><i className="structure-line line-two" /><i className="structure-line line-three" /><i className="structure-line line-four" />
            <button className="structure-node node-scene"><strong>场景 1 · 潜入病院</strong><span>已锁定</span></button>
            <button className="structure-node node-fact"><strong>正式事实 F-31</strong><span>病历已被调换</span></button>
            <button className="structure-node node-current"><strong>当前段落 P-17</strong><span>签名属于林默</span></button>
            <button className="structure-node node-thread"><strong>开放伏笔 P-07</strong><span>计划第 18 章回收</span></button>
            <button className="structure-node node-character"><strong>人物状态 C-01</strong><span>目标：独自调查</span></button>
          </div>
          <aside className="structure-summary">
            <div className="structure-summary-head"><strong>一次修改，四个折面</strong><span>系统只展示真实依赖；锁定内容不会被 Agent 改写。</span></div>
            <dl><div><dt>正文段落</dt><dd>1</dd></div><div><dt>正式事实候选</dt><dd>2</dd></div><div><dt>人物状态</dt><dd>1</dd></div><div><dt>开放伏笔</dt><dd>1</dd></div><div><dt>锁定内容</dt><dd>0 处变化</dd></div></dl>
            <button className="secondary-button" onClick={() => setStructureOpen(false)}>收起结构图</button>
          </aside>
        </section>
      )}

      <section className="writer-center">
        <div className="editor-toolbar" aria-label="正文格式工具栏">
          <div className="toolbar-group">
            <IconButton label="撤销"><Undo2 size={16} /></IconButton>
            <IconButton label="重做"><Redo2 size={16} /></IconButton>
          </div>
          <div className="toolbar-group">
            <button className="style-select">正文<ChevronDown size={14} /></button>
            <IconButton label="加粗"><Bold size={16} /></IconButton>
            <IconButton label="斜体"><Italic size={16} /></IconButton>
            <IconButton label="引用"><Quote size={16} /></IconButton>
          </div>
          <div className="toolbar-spacer" />
          <span className="scene-word-count">{selectedScene.number} / {selectedScene.words} 字 / 正式事实 v12</span>
          <button className="structure-trigger" onClick={() => setStructureOpen(true)}><GitBranch size={14} />展开结构</button>
          <IconButton label="场景设置"><SlidersHorizontal size={16} /></IconButton>
        </div>

        <div className="manuscript-scroll">
          <article className="manuscript" key={selectedScene.id} contentEditable suppressContentEditableWarning spellCheck aria-label={`${selectedScene.title}正文编辑器`}>
            <div className="manuscript-scene-marker">
              <span>{selectedScene.number}</span><StatusTag tone={selectedScene.state === '正在写' ? 'accent' : 'neutral'}>{selectedScene.state}</StatusTag>
            </div>
            <h1>{selectedScene.title}</h1>
            {selectedScene.prose.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </article>
        </div>

        <div className="agent-taskbar">
          <div className="agent-identity"><Bot size={17} /><span>Agent</span></div>
          <div className="segmented-control" aria-label="Agent 模式">
            {['讨论', '规划', '续写', '审校', '修改'].map((mode) => (
              <button key={mode} className={agentMode === mode ? 'active' : ''} onClick={() => setAgentMode(mode)}>{mode}</button>
            ))}
          </div>
          <div className="agent-context"><Link2 size={14} />当前场景 + 8 条正式事实</div>
          <button className="primary-button run-button" onClick={runAgent} disabled={agentState === 'running'}>
            {agentState === 'running' ? <span className="loading-line" /> : agentState === 'done' ? <Check size={16} /> : <Play size={15} />}
            {agentState === 'running' ? '运行中' : agentState === 'done' ? '完成' : `运行${agentMode}`}
          </button>
        </div>
      </section>

      {inspectorOpen && (
        <aside ref={inspectorDialogRef} className="inspector" role={window.innerWidth <= 860 ? 'dialog' : 'complementary'} aria-modal={window.innerWidth <= 860 ? 'true' : undefined} aria-label="页边审校" tabIndex={-1}>
          <div className="inspector-fold-scenes" aria-label="场景折叠导航">
            {scenes.slice(0, 3).map((scene, index) => (
              <button key={scene.id} className={selectedSceneId === scene.id ? 'active' : ''} onClick={() => setSelectedSceneId(scene.id)}>
                <strong>{String(index + 1).padStart(2, '0')} {scene.title.replace('被调换的', '')}</strong>
                <span>{scene.state === '已确认' ? 'LOCK' : scene.state === '正在写' ? 'OPEN' : 'NEXT'}</span>
              </button>
            ))}
          </div>
          <div className="inspector-header"><div><strong>页边审校</strong><span>只显示与当前段落有关的证据</span></div><IconButton label="收起检查器" onClick={() => setInspectorOpen(false)}><X size={17} /></IconButton></div>
          <div className="inspector-tabs" role="tablist" aria-label="检查器视图">
            {[['context', '上下文'], ['agent', 'Agent'], ['history', '历史']].map(([id, label]) => (
              <button key={id} id={`inspector-tab-${id}`} role="tab" aria-selected={inspectorTab === id} aria-controls="inspector-panel" className={inspectorTab === id ? 'active' : ''} onClick={() => setInspectorTab(id)}>{label}</button>
            ))}
          </div>
          <div id="inspector-panel" className="inspector-scroll" role="tabpanel" aria-labelledby={`inspector-tab-${inspectorTab}`} tabIndex={0}>
            {inspectorTab === 'context' && <>
              <InspectorSection title="场景约束">
                <dl className="field-list"><div><dt>视角</dt><dd>林默 · 第三人称限知</dd></div><div><dt>时间</dt><dd>{selectedScene.time}</dd></div><div><dt>地点</dt><dd>{selectedScene.location}</dd></div></dl>
              </InspectorSection>
              <InspectorSection title="目标与转折">
                <dl className="stacked-fields"><div><dt>目标</dt><dd>{selectedScene.goal}</dd></div><div><dt>阻碍</dt><dd>{selectedScene.obstacle}</dd></div><div><dt>转折</dt><dd>{selectedScene.turn}</dd></div><div><dt>结果</dt><dd>{selectedScene.result}</dd></div></dl>
              </InspectorSection>
              <InspectorSection title="相关正式事实" action={<button className="text-button">查看全部</button>}>
                <ul className="evidence-list">{selectedScene.facts.map((fact) => <li key={fact}><Check size={14} /><span>{fact}</span></li>)}</ul>
              </InspectorSection>
              <InspectorSection title="推进伏笔">
                <button className="thread-link" onClick={() => navigate('threads')}><GitBranch size={15} /><span>{selectedScene.thread}</span><ArrowRight size={14} /></button>
              </InspectorSection>
              {selectedScene.id === '3-2' && <div className="inspector-alert"><AlertTriangle size={16} /><div><strong>1 个阻断问题</strong><p>林默发现胶带的动作缺少观察依据。</p><button onClick={() => navigate('review')}>打开审校</button></div></div>}
              <div className="inspector-structure-action"><button className="secondary-button" onClick={() => setStructureOpen(true)}><GitBranch size={15} />展开完整结构图</button></div>
            </>}
            {inspectorTab === 'agent' && <>
              <InspectorSection title="当前运行范围">
                <dl className="field-list"><div><dt>模式</dt><dd>{agentMode}</dd></div><div><dt>正文</dt><dd>{selectedScene.number}</dd></div><div><dt>证据</dt><dd>{selectedScene.facts.length} 条正式事实</dd></div></dl>
              </InspectorSection>
              <InspectorSection title="写入规则"><p className="inspector-note">Agent 只生成候选修改。正式事实必须在“事实变更”中确认并提交。</p></InspectorSection>
            </>}
            {inspectorTab === 'history' && <>
              <InspectorSection title="当前基线"><dl className="field-list"><div><dt>版本</dt><dd>正式事实 v12</dd></div><div><dt>状态</dt><dd>场景 1 已锁定</dd></div></dl></InspectorSection>
              <InspectorSection title="场景修订"><p className="inspector-note">当前场景还没有已提交修订。提交事实变更后，新版本会出现在这里。</p></InspectorSection>
            </>}
          </div>
        </aside>
      )}
    </div>
  );
}

function InspectorSection({ title, action, children }) {
  return <section className="inspector-section"><div className="inspector-section-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}

function PlanView({ scenes, selectedSceneId, setSelectedSceneId, moveScene, notify, navigate }) {
  return (
    <div className="screen scrollable plan-screen">
      <PageHeader title="第三章 · 雨夜病历" description="章节目标：迫使林默停止依赖警方，转为独自调查" actions={<><button className="secondary-button" onClick={() => navigate('threads')}><GitBranch size={16} />伏笔管理</button><button className="primary-button" onClick={() => navigate('write')}><PenLine size={16} />进入写作</button></>} />
      <div className="plan-ruler"><span>22:40</span><span>23:00</span><span>23:20</span><span>23:40</span></div>
      <section className="plan-list">
        {scenes.map((scene, index) => (
          <article key={scene.id} className={selectedSceneId === scene.id ? 'selected' : ''} onClick={() => setSelectedSceneId(scene.id)}>
            <div className="scene-drag"><GripVertical size={17} /><span>{index + 1}</span></div>
            <div className="scene-plan-main">
              <div className="scene-plan-title"><div><strong>{scene.title}</strong><span>{scene.time} · {scene.location}</span></div><StatusTag tone={scene.state === '已确认' ? 'success' : scene.state === '正在写' ? 'accent' : 'neutral'}>{scene.state}</StatusTag></div>
              <div className="scene-plan-fields"><div><span>目标</span><p>{scene.goal}</p></div><div><span>阻碍</span><p>{scene.obstacle}</p></div><div><span>转折</span><p>{scene.turn}</p></div><div><span>结果</span><p>{scene.result}</p></div></div>
            </div>
            <div className="scene-plan-actions">
              <IconButton label="上移场景" disabled={index === 0} onClick={(event) => { event.stopPropagation(); moveScene(scene.id, -1); }}><ArrowUp size={16} /></IconButton>
              <IconButton label="下移场景" disabled={index === scenes.length - 1} onClick={(event) => { event.stopPropagation(); moveScene(scene.id, 1); }}><ArrowDown size={16} /></IconButton>
              <IconButton label={index < 2 ? '场景已锁定' : '锁定场景'}><Lock size={15} /></IconButton>
            </div>
          </article>
        ))}
        <button className="add-scene" onClick={() => notify('已添加一个空场景，等待填写目标')}><Plus size={17} />添加场景</button>
      </section>
    </div>
  );
}

function BibleView({ selectedCodexId, setSelectedCodexId, notify }) {
  const selected = CODEX_ENTRIES.find((entry) => entry.id === selectedCodexId) || CODEX_ENTRIES[0];
  const Icon = selected.icon;
  return (
    <div className="bible-layout">
      <section className="codex-list-panel">
        <PageHeader title="故事资料" description="已确认事实优先于 Agent 推断" actions={<button className="primary-button" onClick={() => notify('新条目已进入草稿状态')}><Plus size={16} />新建条目</button>} />
        <label className="panel-search"><Search size={16} /><input placeholder="搜索人物、地点、物品…" /></label>
        <div className="codex-filter-tabs"><button className="active">全部 24</button><button>人物 8</button><button>地点 6</button><button>物品 5</button><button>规则 5</button></div>
        <div className="codex-entries">
          {CODEX_ENTRIES.map((entry) => {
            const EntryIcon = entry.icon;
            return <button key={entry.id} className={entry.id === selectedCodexId ? 'active' : ''} onClick={() => setSelectedCodexId(entry.id)}><span className="codex-icon"><EntryIcon size={18} /></span><div><strong>{entry.name}</strong><small>{entry.meta}</small></div><ArrowRight size={15} /></button>;
          })}
        </div>
      </section>
      <article className="codex-detail">
        <div className="codex-detail-header"><span className="codex-large-icon"><Icon size={24} /></span><div><span>{selected.type}</span><h1>{selected.name}</h1><p>{selected.summary}</p></div><button className="secondary-button">编辑条目</button></div>
        <section><div className="section-heading"><h2>当前状态</h2><StatusTag tone="success">正式事实</StatusTag></div><dl className="codex-facts">{selected.details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        <section><div className="section-heading"><h2>来源与版本</h2></div><div className="source-row"><Link2 size={16} /><div><strong>首次出现：第一章场景 2</strong><span>最近更新：第三章场景 2 草稿，尚未提交</span></div><button className="text-button">查看来源</button></div></section>
        <section><div className="section-heading"><h2>相关关系</h2></div><div className="relationship-line"><span>林默</span><i /><span>周询</span><small>合作 6 年 · 信任下降</small></div></section>
      </article>
    </div>
  );
}

function ThreadsView({ notify, navigate }) {
  const rows = [
    { name: '主角与三年前事故', color: 'blue', start: 1, end: 8, payoff: 18, status: '推进中' },
    { name: '周询隐瞒行踪', color: 'amber', start: 2, end: 5, payoff: 8, status: '已加深' },
    { name: '陆遥的第二份名单', color: 'red', start: 3, end: 9, payoff: 0, status: '未安排回收' },
    { name: '地下层磁卡', color: 'green', start: 4, end: 6, payoff: 7, status: '计划出现' },
  ];
  return (
    <div className="screen scrollable threads-screen">
      <PageHeader title="伏笔管理" description="查看线索如何跨章节埋设、推进和回收" actions={<><button className="secondary-button" onClick={() => navigate('plan')}><ArrowLeft size={16} />返回章节规划</button><button className="primary-button" onClick={() => notify('已添加一条未安排的新伏笔')}><Plus size={16} />新增伏笔</button></>} />
      <div className="thread-legend"><span><i className="thread-dot blue" />核心谜题</span><span><i className="thread-dot amber" />人物关系</span><span><i className="thread-dot red" />未安排</span><span><i className="thread-dot green" />道具</span></div>
      <section className="thread-grid" style={{ '--chapters': 12 }}>
        <div className="thread-grid-header"><span>叙事线</span>{Array.from({ length: 12 }, (_, i) => <b key={i}>{i + 1}</b>)}</div>
        {rows.map((row) => (
          <button className="thread-row" key={row.name} onClick={() => notify(`${row.name}：已打开详情`)}>
            <div><i className={`thread-dot ${row.color}`} /><span>{row.name}</span><small>{row.status}</small></div>
            <div className="thread-cells">{Array.from({ length: 12 }, (_, i) => <span key={i} className={i + 1 >= row.start && i + 1 <= row.end ? `active ${row.color}` : ''}>{i + 1 === row.start || i + 1 === row.payoff ? <i /> : null}</span>)}</div>
          </button>
        ))}
      </section>
      <section className="thread-detail-band"><div><GitBranch size={18} /><div><strong>主角与三年前事故的关系</strong><span>读者可见 · 林默部分可见 · 计划第 18 章回收</span></div></div><div className="thread-events"><span><b>第 1 章</b>火灾旧照中出现林默背影</span><span><b>第 3 章</b>病历复印纸出现林默签名</span><span><b>第 6 章</b>计划：地下层录像缺失 7 分钟</span></div></section>
    </div>
  );
}

function ReviewView({ resolvedIssues, selectedIssueId, setSelectedIssueId, resolveIssue, navigate }) {
  const selected = REVIEW_ISSUES.find((issue) => issue.id === selectedIssueId) || REVIEW_ISSUES[0];
  const isResolved = resolvedIssues.includes(selected.id);
  return (
    <div className="review-layout">
      <section className="review-list-panel">
        <PageHeader title="审校" description={`第三章 · ${REVIEW_ISSUES.length - resolvedIssues.length} 个问题待处理`} actions={<button className="secondary-button" onClick={() => navigate('commit')}><FileDiff size={16} />待确认变更 5</button>} />
        <div className="review-filter"><button className="active">全部</button><button>阻断 1</button><button>重要 1</button><button>建议 1</button></div>
        <div className="issue-list">
          {REVIEW_ISSUES.map((issue) => {
            const done = resolvedIssues.includes(issue.id);
            return <button key={issue.id} className={selectedIssueId === issue.id ? 'active' : ''} onClick={() => setSelectedIssueId(issue.id)}><span className={`severity-dot severity-${issue.severity}`}>{done ? <Check size={13} /> : issue.severity === '阻断' ? <CircleAlert size={14} /> : issue.severity === '重要' ? <AlertTriangle size={14} /> : <Info size={14} />}</span><div><strong>{issue.title}</strong><small>{done ? '已修复' : `${issue.severity} · ${issue.location}`}</small></div><ArrowRight size={15} /></button>;
          })}
        </div>
      </section>
      <article className="review-detail">
        <div className="review-detail-top"><div><StatusTag tone={selected.severity === '阻断' ? 'danger' : selected.severity === '重要' ? 'warning' : 'neutral'}>{selected.severity}</StatusTag><h1>{selected.title}</h1><p>{selected.location}</p></div><button className="text-button" onClick={() => navigate('write')}>定位正文<ArrowRight size={15} /></button></div>
        <section className="evidence-compare">
          <div><span>草稿内容</span><p>{selected.claim}</p></div>
          <div><span>冲突证据</span><p>{selected.evidence}</p></div>
        </section>
        <section className="repair-proposal"><div className="section-heading"><h2>局部修复建议</h2><span>只修改相关段落</span></div><p>{selected.fix}</p><div className="repair-scope"><Lock size={15} /><span>场景 2 的其他 4 段保持锁定</span></div></section>
        <div className="review-actions"><button className="secondary-button">忽略并记录例外</button><button className="secondary-button"><RotateCcw size={16} />生成另一个修复</button><button className="primary-button" disabled={isResolved} onClick={() => resolveIssue(selected.id)}>{isResolved ? <Check size={16} /> : <ShieldCheck size={16} />}{isResolved ? '已修复' : '应用局部修复'}</button></div>
      </article>
    </div>
  );
}

function CommitView({ selectedChanges, toggleChange, committed, commitChanges, navigate }) {
  return (
    <div className="screen scrollable commit-screen">
      <PageHeader title="事实变更提交" description="只有被选中的变更会写入正式记忆" actions={<StatusTag tone={committed ? 'success' : 'warning'}>{committed ? '已提交 v13' : '基于正式事实 v12'}</StatusTag>} />
      {committed ? (
        <section className="commit-success"><CheckCircle2 size={34} /><div><h2>章节变更已经提交</h2><p>{selectedChanges.length} 项变更已写入正式事实 v13。正文、事件、人物状态和伏笔状态保存在同一版本中。</p></div><button className="secondary-button"><RotateCcw size={16} />查看回退点</button></section>
      ) : (
        <>
          <section className="commit-summary"><div><FileDiff size={20} /><div><strong>第三章 · 场景 2</strong><span>5 项候选变更，当前选择 {selectedChanges.length} 项</span></div></div><div><span>提交后</span><strong>正式事实 v13</strong></div></section>
          <section className="changeset-table" aria-label="候选事实变更">
            <div className="changeset-header"><label><input type="checkbox" checked={selectedChanges.length === CHANGESET.length} onChange={() => selectedChanges.length === CHANGESET.length ? CHANGESET.forEach((item) => toggleChange(item.id)) : CHANGESET.filter((item) => !selectedChanges.includes(item.id)).forEach((item) => toggleChange(item.id))} />选择</label><span>变更</span><span>来源</span><span>状态</span></div>
            {CHANGESET.map((change) => (
              <label className="changeset-row" key={change.id}><input type="checkbox" checked={selectedChanges.includes(change.id)} onChange={() => toggleChange(change.id)} /><span><StatusTag>{change.type}</StatusTag><strong>{change.label}</strong></span><span>{change.source}</span><span className={selectedChanges.includes(change.id) ? 'include' : 'exclude'}>{selectedChanges.includes(change.id) ? '将提交' : '已排除'}</span></label>
            ))}
          </section>
          <section className="commit-warning"><Info size={17} /><div><strong>提交是原子操作</strong><p>正文、事件、人物状态和伏笔会一起保存。任一写入失败都不会产生部分提交。</p></div></section>
          <div className="commit-actions"><button className="secondary-button" onClick={() => navigate('review')}>返回审校</button><button className="primary-button formal-action" disabled={!selectedChanges.length} onClick={commitChanges}><GitCommit size={16} />提交 {selectedChanges.length} 项变更</button></div>
        </>
      )}
    </div>
  );
}

const ATLAS_ITEMS = [
  ['dashboard', '作品总览', '项目进度、待处理任务和开放伏笔'],
  ['write', '写作工作台', '叙事轨道、正文编辑和场景检查器'],
  ['plan', '章节规划', '目标、阻碍、转折和结果的场景编排'],
  ['bible', '故事资料', '人物、地点、物品与正式事实来源'],
  ['threads', '伏笔轨道', '跨章节埋设、推进和回收'],
  ['review', '审校', '问题证据、严重度和局部修复'],
  ['commit', '事实变更提交', '候选事实审批与原子版本提交'],
  ['write', '移动端专注模式', '窄屏下保留正文和底部导航'],
];

function AtlasView({ navigate }) {
  return (
    <div className="screen scrollable atlas-screen">
      <PageHeader title="原型界面功能图集" description="8 个关键界面共同覆盖从规划到正式提交的完整创作闭环" />
      <div className="atlas-grid">
        {ATLAS_ITEMS.map(([id, title, description], index) => (
          <button className="atlas-item" key={`${title}-${index}`} onClick={() => navigate(id)}>
            <MiniScreen kind={id} mobile={index === 7} />
            <div className="atlas-caption"><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{title}</strong><p>{description}</p></div><ArrowRight size={16} /></div>
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniScreen({ kind, mobile }) {
  return (
    <div className={`mini-screen mini-${kind} ${mobile ? 'mini-mobile' : ''}`} aria-hidden="true">
      <div className="mini-top" />
      <div className="mini-side"><i /><i /><i /><i /></div>
      <div className="mini-content">
        {kind === 'write' && <><div className="mini-track"><i /><i className="active" /><i /><i /></div><div className="mini-title" /><div className="mini-lines"><i /><i /><i /><i /><i /></div><div className="mini-playhead" /></>}
        {kind === 'dashboard' && <><div className="mini-title wide" /><div className="mini-progress"><i /></div><div className="mini-rows"><i /><i /><i /><i /></div></>}
        {kind === 'plan' && <div className="mini-rows large"><i /><i /><i /><i /></div>}
        {kind === 'bible' && <><div className="mini-list"><i /><i /><i /></div><div className="mini-detail"><b /><i /><i /><i /></div></>}
        {kind === 'threads' && <div className="mini-thread-map"><i /><i /><i /><i /></div>}
        {kind === 'review' && <><div className="mini-list"><i /><i /><i /></div><div className="mini-diff"><i /><i /></div></>}
        {kind === 'commit' && <div className="mini-table"><i /><i /><i /><i /><i /></div>}
      </div>
      <div className="mini-inspector"><i /><i /><i /></div>
    </div>
  );
}

export default App;
