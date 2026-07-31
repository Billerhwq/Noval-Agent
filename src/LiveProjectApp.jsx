import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive, ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronRight, CircleAlert,
  Clock3, FileText, LayoutDashboard, ListTree, LogOut, MapPin, Plus, RefreshCw,
  RotateCcw, Save, SearchCheck, Sparkles, Tag, Users, X,
} from 'lucide-react';
import { api } from './api.js';

const modules = [
  ['dashboard', '概览', LayoutDashboard],
  ['manuscript', '正文', FileText],
  ['entities', '资料', Users],
  ['threads', '线索', ListTree],
  ['review', '审阅', SearchCheck],
];

const entityTypes = { CHARACTER: '人物', LOCATION: '地点', ITEM: '物件', RULE: '规则' };
const threadTypes = { MYSTERY: '谜团', RELATIONSHIP: '关系', ITEM: '物件', OTHER: '其他' };
const threadStatuses = { OPEN: '待推进', ADVANCING: '推进中', RESOLVED: '已回收' };

function key(prefix) {
  return `${prefix}:${crypto.randomUUID()}`;
}

export default function LiveProjectApp({ project, user, onBack, onLogout }) {
  const [activeModule, setActiveModule] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [tree, setTree] = useState({ nodes: [], lastOpenedSceneId: null });
  const [entities, setEntities] = useState([]);
  const [threads, setThreads] = useState([]);
  const [selectedSceneId, setSelectedSceneId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadWorkspace(preferredSceneId) {
    setLoading(true);
    setError('');
    try {
      const [nextDashboard, nextTree, nextEntities, nextThreads] = await Promise.all([
        api.dashboard(project.id), api.manuscriptTree(project.id), api.listEntities(project.id), api.listThreads(project.id),
      ]);
      setDashboard(nextDashboard);
      setTree(nextTree);
      setEntities(nextEntities);
      setThreads(nextThreads);
      const availableScenes = nextTree.nodes.filter((node) => node.type === 'SCENE');
      const candidate = preferredSceneId || selectedSceneId || nextTree.lastOpenedSceneId;
      setSelectedSceneId(availableScenes.some((scene) => scene.id === candidate) ? candidate : availableScenes[0]?.id || null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadWorkspace(); }, [project.id]);

  function openScene(sceneId) {
    setSelectedSceneId(sceneId);
    setActiveModule('manuscript');
    api.updateWorkPosition(project.id, sceneId).catch(() => undefined);
  }

  return (
    <main className="live-shell">
      <header className="live-topbar">
        <button className="icon-button" aria-label="返回全部作品" data-tooltip="全部作品" onClick={onBack}><ArrowLeft size={17} /></button>
        <span className="brand-mark"><BookOpen size={17} /></span>
        <div className="live-project-title"><strong>{project.title}</strong><span>{project.workspace.name}</span></div>
        <div className="live-user"><span>{user.displayName}</span><button className="icon-button" aria-label="退出登录" data-tooltip="退出登录" onClick={onLogout}><LogOut size={17} /></button></div>
      </header>
      <aside className="live-sidebar">
        <nav aria-label="作品功能">
          {modules.map(([id, label, Icon]) => (
            <button key={id} className={activeModule === id ? 'active' : ''} onClick={() => setActiveModule(id)}>
              <Icon size={17} /><span>{label}</span>
              {id === 'threads' && dashboard?.openThreads > 0 && <b>{dashboard.openThreads}</b>}
            </button>
          ))}
        </nav>
        <div className="live-sidebar-foot"><span>Phase 1</span><span>自动保存已启用</span></div>
      </aside>
      <section className="live-main">
        {loading ? <LoadingState /> : error ? <ErrorState message={error} retry={() => loadWorkspace()} /> : (
          <>
            {activeModule === 'dashboard' && <Dashboard project={project} data={dashboard} tree={tree} threads={threads} onOpenScene={openScene} onStart={() => setActiveModule('manuscript')} />}
            {activeModule === 'manuscript' && <Manuscript projectId={project.id} tree={tree} selectedSceneId={selectedSceneId} onSelect={openScene} onChanged={loadWorkspace} />}
            {activeModule === 'entities' && <Entities projectId={project.id} items={entities} refresh={() => loadWorkspace(selectedSceneId)} />}
            {activeModule === 'threads' && <Threads projectId={project.id} items={threads} refresh={() => loadWorkspace(selectedSceneId)} />}
            {activeModule === 'review' && <ReviewEmpty hasScenes={dashboard.scenes > 0} onWrite={() => setActiveModule('manuscript')} />}
          </>
        )}
      </section>
    </main>
  );
}

function LoadingState() {
  return <div className="live-state" aria-live="polite"><RefreshCw className="spin" size={22} /><strong>正在整理作品</strong></div>;
}

function ErrorState({ message, retry }) {
  return <div className="live-state"><CircleAlert size={23} /><strong>无法打开作品</strong><p>{message}</p><button className="secondary-button" onClick={retry}><RefreshCw size={15} />重试</button></div>;
}

function Dashboard({ project, data, tree, threads, onOpenScene, onStart }) {
  const scenes = tree.nodes.filter((node) => node.type === 'SCENE');
  return <div className="live-page live-scroll">
    <header className="live-page-header"><div><span className="eyebrow">作品概览</span><h1>{project.title}</h1><p>{project.description || '从一个场景开始，逐步建立你的长篇。'}</p></div><button className="primary-button" onClick={onStart}><FileText size={16} />进入正文</button></header>
    <section className="metric-strip" aria-label="作品统计">
      <div><span>总字数</span><strong>{data.words.toLocaleString('zh-CN')}</strong></div>
      <div><span>场景</span><strong>{data.scenes}</strong><small>{data.confirmedScenes} 个已确认</small></div>
      <div><span>故事资料</span><strong>{data.entities}</strong></div>
      <div><span>开放线索</span><strong>{data.openThreads}</strong></div>
    </section>
    <div className="overview-grid">
      <section className="plain-section"><div className="section-title"><div><h2>最近场景</h2><p>{data.volumes} 部 · {data.chapters} 章</p></div></div>
        {scenes.length ? <div className="live-row-list">{scenes.slice(-6).reverse().map((scene) => <button key={scene.id} onClick={() => onOpenScene(scene.id)}><FileText size={16} /><span><strong>{scene.title}</strong><small>{scene.document?.currentRevision.wordCount || 0} 字</small></span><ChevronRight size={15} /></button>)}</div> : <EmptyInline icon={FileText} title="还没有正文" action="创建第一个场景" onAction={onStart} />}
      </section>
      <section className="plain-section"><div className="section-title"><div><h2>待推进线索</h2><p>写作时保持方向</p></div></div>
        {threads.length ? <ul className="thread-brief">{threads.slice(0, 5).map((thread) => <li key={thread.id}><i className={`thread-status ${thread.status.toLowerCase()}`} /><span><strong>{thread.title}</strong><small>{threadStatuses[thread.status] || thread.status}</small></span></li>)}</ul> : <EmptyInline icon={ListTree} title="暂无线索" />}
      </section>
    </div>
  </div>;
}

function Manuscript({ projectId, tree, selectedSceneId, onSelect, onChanged }) {
  const [documentData, setDocumentData] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [text, setText] = useState('');
  const [plan, setPlan] = useState({});
  const [saveState, setSaveState] = useState('idle');
  const [message, setMessage] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [mobilePanel, setMobilePanel] = useState(null);
  const dirty = useRef(false);
  const editVersion = useRef(0);
  const baseRevisionId = useRef(null);
  const selectedNode = tree.nodes.find((node) => node.id === selectedSceneId);

  async function loadDocument() {
    if (!selectedSceneId) { setDocumentData(null); setText(''); return; }
    setMessage('');
    try {
      const [nextDocument, nextRevisions] = await Promise.all([api.document(selectedSceneId), api.revisions(selectedSceneId)]);
      setDocumentData(nextDocument);
      setRevisions(nextRevisions);
      const blocks = nextDocument.document.currentRevision.content || [];
      setText(blocks.map((block) => block.text).join('\n\n'));
      setPlan(selectedNode?.scenePlan || {});
      baseRevisionId.current = nextDocument.document.currentRevision.id;
      dirty.current = false;
      setSaveState('saved');
    } catch (requestError) { setMessage(requestError.message); }
  }

  useEffect(() => { loadDocument(); }, [selectedSceneId]);

  useEffect(() => {
    if (!dirty.current || !selectedSceneId || !baseRevisionId.current || saveState === 'conflict') return undefined;
    const versionAtSchedule = editVersion.current;
    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        const blocks = [{ id: crypto.randomUUID(), type: 'paragraph', text }];
        const result = await api.saveDraft(selectedSceneId, { baseRevisionId: baseRevisionId.current, blocks }, key('web:autosave'));
        baseRevisionId.current = result.revision.id;
        setDocumentData((current) => current ? { ...current, document: { ...current.document, currentRevision: result.revision, currentRevisionId: result.revision.id } } : current);
        if (editVersion.current === versionAtSchedule) { dirty.current = false; setSaveState('saved'); }
        else setSaveState('idle');
        setRevisions(await api.revisions(selectedSceneId));
      } catch (requestError) {
        setMessage(requestError.message);
        setSaveState(requestError.code === 'DRAFT_CONFLICT' ? 'conflict' : 'error');
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [text, selectedSceneId]);

  function changeText(value) {
    setText(value);
    dirty.current = true;
    editVersion.current += 1;
    if (saveState !== 'conflict') setSaveState('idle');
  }

  async function savePlan() {
    try { setPlan(await api.updatePlan(selectedSceneId, plan)); setMessage('场景计划已保存'); }
    catch (requestError) { setMessage(requestError.message); }
  }

  async function restore(revisionId) {
    try {
      await api.restoreRevision(selectedSceneId, { revisionId, baseRevisionId: baseRevisionId.current }, key('web:restore'));
      await loadDocument();
    } catch (requestError) { setMessage(requestError.message); }
  }

  async function moveScene(direction) {
    const chapter = tree.nodes.find((node) => node.id === selectedNode.parentId);
    const siblings = tree.nodes.filter((node) => node.parentId === chapter.id && node.type === 'SCENE').sort((a, b) => a.position - b.position);
    const from = siblings.findIndex((node) => node.id === selectedSceneId);
    const to = from + direction;
    if (to < 0 || to >= siblings.length) return;
    const sceneIds = siblings.map((node) => node.id);
    [sceneIds[from], sceneIds[to]] = [sceneIds[to], sceneIds[from]];
    try { await api.reorderScenes(chapter.id, { sceneIds, expectedVersion: chapter.version }); await onChanged(selectedSceneId); }
    catch (requestError) { setMessage(requestError.message); }
  }

  return <div className="manuscript-workspace">
    <aside className={`manuscript-tree-panel ${mobilePanel === 'tree' ? 'mobile-open' : ''}`}><div className="panel-heading"><div><span>作品目录</span><small>{tree.nodes.filter((node) => node.type === 'SCENE').length} 个场景</small></div><div className="panel-actions"><button className="icon-button small" aria-label="新建目录项" data-tooltip="新建" onClick={() => setShowCreate(true)}><Plus size={15} /></button><button className="icon-button small mobile-panel-close" aria-label="关闭目录" onClick={() => setMobilePanel(null)}><X size={15} /></button></div></div>
      <Tree nodes={tree.nodes} selectedSceneId={selectedSceneId} onSelect={(id) => { onSelect(id); setMobilePanel(null); }} />
    </aside>
    {selectedSceneId && documentData ? <section className="draft-column">
      <header className="draft-header"><div><span className="eyebrow">正在写作</span><h1>{documentData.scene.title}</h1></div><div className={`autosave-state ${saveState}`}>
        {saveState === 'saving' ? <RefreshCw className="spin" size={14} /> : saveState === 'conflict' || saveState === 'error' ? <CircleAlert size={14} /> : <Check size={14} />}
        {saveState === 'saving' ? '保存中' : saveState === 'conflict' ? '发现新版本' : saveState === 'error' ? '保存失败' : saveState === 'idle' ? '等待保存' : '已保存'}
      </div></header>
      {saveState === 'conflict' && <div className="conflict-banner"><span><strong>其他窗口已经保存了更新</strong>当前内容没有覆盖新版本。</span><button className="secondary-button" onClick={loadDocument}><RefreshCw size={14} />载入最新版</button></div>}
      <div className="draft-actions"><span>{countWords(text)} 字</span><div><button className="icon-button small mobile-panel-trigger" aria-label="打开作品目录" data-tooltip="目录" onClick={() => setMobilePanel('tree')}><BookOpen size={15} /></button><button className="icon-button small mobile-panel-trigger" aria-label="打开场景计划" data-tooltip="计划" onClick={() => setMobilePanel('plan')}><ListTree size={15} /></button><button className="icon-button small" aria-label="场景上移" data-tooltip="上移" onClick={() => moveScene(-1)}><ArrowUp size={15} /></button><button className="icon-button small" aria-label="场景下移" data-tooltip="下移" onClick={() => moveScene(1)}><ArrowDown size={15} /></button></div></div>
      <textarea className="draft-editor" aria-label="场景正文" value={text} onChange={(event) => changeText(event.target.value)} placeholder="从这个场景的第一句话开始……" />
    </section> : <EmptyManuscript onCreate={() => setShowCreate(true)} />}
    <aside className={`scene-inspector ${mobilePanel === 'plan' ? 'mobile-open' : ''}`}><div className="panel-heading"><div><span>场景计划</span><small>写作锚点</small></div><div className="panel-actions">{selectedSceneId && <button className="icon-button small" aria-label="保存场景计划" data-tooltip="保存计划" onClick={savePlan}><Save size={15} /></button>}<button className="icon-button small mobile-panel-close" aria-label="关闭场景计划" onClick={() => setMobilePanel(null)}><X size={15} /></button></div></div>
      {selectedSceneId ? <><div className="plan-form"><PlanField label="目标" name="goal" value={plan.goal} setPlan={setPlan} /><PlanField label="阻碍" name="obstacle" value={plan.obstacle} setPlan={setPlan} /><PlanField label="转折" name="turn" value={plan.turn} setPlan={setPlan} /><PlanField label="结果" name="result" value={plan.result} setPlan={setPlan} /><div className="plan-pair"><PlanField label="视角" name="pov" value={plan.pov} setPlan={setPlan} /><PlanField label="地点" name="location" value={plan.location} setPlan={setPlan} /></div></div>
        <div className="revision-section"><div className="subheading"><span>修订记录</span><small>{revisions.length}</small></div>{revisions.map((revision, index) => <div className="revision-row" key={revision.id}><Clock3 size={14} /><span><strong>{index === 0 ? '当前版本' : `${revision.wordCount} 字`}</strong><small>{new Date(revision.createdAt).toLocaleString('zh-CN')}</small></span>{index > 0 && <button className="icon-button small" aria-label="恢复此版本" data-tooltip="恢复" onClick={() => restore(revision.id)}><RotateCcw size={14} /></button>}</div>)}</div></> : <p className="panel-empty">选择一个场景后编辑计划。</p>}
      {message && <div className="inspector-message" role="status">{message}</div>}
    </aside>
    {showCreate && <CreateNodeDialog projectId={projectId} nodes={tree.nodes} onClose={() => setShowCreate(false)} onCreated={(node) => { setShowCreate(false); onChanged(node.type === 'SCENE' ? node.id : selectedSceneId); }} />}
  </div>;
}

function Tree({ nodes, selectedSceneId, onSelect }) {
  const volumes = nodes.filter((node) => node.type === 'VOLUME').sort((a, b) => a.position - b.position);
  if (!volumes.length) return <div className="tree-empty"><BookOpen size={20} /><span>目录还是空的</span></div>;
  return <div className="live-tree">{volumes.map((volume) => <div key={volume.id}><strong><BookOpen size={14} />{volume.title}</strong>{nodes.filter((node) => node.parentId === volume.id && node.type === 'CHAPTER').sort((a, b) => a.position - b.position).map((chapter) => <div key={chapter.id} className="tree-chapter"><span>{chapter.title}</span>{nodes.filter((node) => node.parentId === chapter.id && node.type === 'SCENE').sort((a, b) => a.position - b.position).map((scene) => <button key={scene.id} className={scene.id === selectedSceneId ? 'active' : ''} onClick={() => onSelect(scene.id)}><FileText size={13} /><span>{scene.title}</span><small>{scene.document?.currentRevision.wordCount || 0}</small></button>)}</div>)}</div>)}</div>;
}

function CreateNodeDialog({ projectId, nodes, onClose, onCreated }) {
  const defaultType = nodes.some((node) => node.type === 'VOLUME') ? nodes.some((node) => node.type === 'CHAPTER') ? 'SCENE' : 'CHAPTER' : 'VOLUME';
  const [type, setType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [parentId, setParentId] = useState('');
  const [error, setError] = useState('');
  const parents = nodes.filter((node) => (type === 'CHAPTER' && node.type === 'VOLUME') || (type === 'SCENE' && node.type === 'CHAPTER'));
  useEffect(() => { setParentId(parents[0]?.id || ''); }, [type]);
  async function submit(event) {
    event.preventDefault();
    try { onCreated(await api.createNode(projectId, { type, title, ...(type !== 'VOLUME' ? { parentId } : {}) })); }
    catch (requestError) { setError(requestError.message); }
  }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="live-dialog" onSubmit={submit}><header><div><span className="eyebrow">作品目录</span><h2>新建内容</h2></div><button type="button" className="icon-button" aria-label="关闭" onClick={onClose}><X size={17} /></button></header><label><span>类型</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="VOLUME">分部</option><option value="CHAPTER" disabled={!nodes.some((node) => node.type === 'VOLUME')}>章节</option><option value="SCENE" disabled={!nodes.some((node) => node.type === 'CHAPTER')}>场景</option></select></label>{type !== 'VOLUME' && <label><span>归属</span><select value={parentId} onChange={(event) => setParentId(event.target.value)} required>{parents.map((node) => <option value={node.id} key={node.id}>{node.title}</option>)}</select></label>}<label><span>名称</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder={type === 'SCENE' ? '例如：雨中的来访者' : ''} required /></label>{error && <div className="form-error">{error}</div>}<footer><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button"><Plus size={15} />创建</button></footer></form></div>;
}

function PlanField({ label, name, value = '', setPlan }) {
  return <label><span>{label}</span><textarea rows={2} value={value || ''} onChange={(event) => setPlan((current) => ({ ...current, [name]: event.target.value }))} /></label>;
}

function Entities({ projectId, items, refresh }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'CHARACTER', name: '', summary: '' });
  const [error, setError] = useState('');
  async function create(event) { event.preventDefault(); try { await api.createEntity(projectId, form); setShowForm(false); setForm({ type: 'CHARACTER', name: '', summary: '' }); await refresh(); } catch (requestError) { setError(requestError.message); } }
  async function update(id, payload) { try { await api.updateEntity(id, payload); await refresh(); } catch (requestError) { setError(requestError.message); } }
  async function archive(id) { try { await api.archiveEntity(id); await refresh(); } catch (requestError) { setError(requestError.message); } }
  return <div className="live-page live-scroll"><header className="live-page-header"><div><span className="eyebrow">故事资料</span><h1>人物与世界</h1><p>集中维护写作时需要保持一致的事实。</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={16} />新建资料</button></header>{error && <div className="page-notice">{error}</div>}{showForm && <InlineEntityForm form={form} setForm={setForm} submit={create} cancel={() => setShowForm(false)} />}{items.length ? <div className="catalog-list">{items.map((item) => <article key={item.id}><div className="catalog-icon">{item.type === 'CHARACTER' ? <Users size={17} /> : item.type === 'LOCATION' ? <MapPin size={17} /> : <Tag size={17} />}</div><div><span className="type-label">{entityTypes[item.type]}</span><h2>{item.name}</h2><p>{item.summary || '暂无说明'}</p></div><div className="catalog-actions"><select aria-label={`${item.name} 状态`} value={item.status} onChange={(event) => update(item.id, { status: event.target.value })}><option value="DRAFT">草拟</option><option value="CONFIRMED">已确认</option></select><button className="icon-button" aria-label={`归档 ${item.name}`} data-tooltip="归档" onClick={() => archive(item.id)}><Archive size={16} /></button></div></article>)}</div> : <EmptyPage icon={Users} title="还没有故事资料" copy="先记录一个人物、地点或关键物件。" action="新建资料" onAction={() => setShowForm(true)} />}</div>;
}

function InlineEntityForm({ form, setForm, submit, cancel }) {
  return <form className="inline-create" onSubmit={submit}><select aria-label="资料类型" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{Object.entries(entityTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input autoFocus aria-label="名称" placeholder="名称" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /><input aria-label="简要说明" placeholder="简要说明" value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /><button className="primary-button"><Check size={15} />添加</button><button type="button" className="icon-button" aria-label="取消" onClick={cancel}><X size={16} /></button></form>;
}

function Threads({ projectId, items, refresh }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'MYSTERY', title: '', description: '' });
  const [error, setError] = useState('');
  async function create(event) { event.preventDefault(); try { await api.createThread(projectId, form); setShowForm(false); setForm({ type: 'MYSTERY', title: '', description: '' }); await refresh(); } catch (requestError) { setError(requestError.message); } }
  async function update(id, payload) { try { await api.updateThread(id, payload); await refresh(); } catch (requestError) { setError(requestError.message); } }
  async function archive(id) { try { await api.archiveThread(id); await refresh(); } catch (requestError) { setError(requestError.message); } }
  return <div className="live-page live-scroll"><header className="live-page-header"><div><span className="eyebrow">故事线索</span><h1>铺设与回收</h1><p>跟踪谜团、关系和关键物件的推进状态。</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={16} />新建线索</button></header>{error && <div className="page-notice">{error}</div>}{showForm && <form className="inline-create" onSubmit={create}><select aria-label="线索类型" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{Object.entries(threadTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input autoFocus aria-label="线索名称" placeholder="线索名称" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /><input aria-label="线索说明" placeholder="计划如何推进" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /><button className="primary-button"><Check size={15} />添加</button><button type="button" className="icon-button" aria-label="取消" onClick={() => setShowForm(false)}><X size={16} /></button></form>}{items.length ? <div className="thread-table"><div className="thread-table-head"><span>线索</span><span>类型</span><span>状态</span><span /></div>{items.map((item) => <div className="thread-table-row" key={item.id}><span><strong>{item.title}</strong><small>{item.description || '暂无说明'}</small></span><span>{threadTypes[item.type]}</span><select aria-label={`${item.title} 状态`} value={item.status} onChange={(event) => update(item.id, { status: event.target.value })}>{Object.entries(threadStatuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><button className="icon-button" aria-label={`归档 ${item.title}`} data-tooltip="归档" onClick={() => archive(item.id)}><Archive size={16} /></button></div>)}</div> : <EmptyPage icon={ListTree} title="还没有故事线索" copy="记录一个需要在后文回应的问题。" action="新建线索" onAction={() => setShowForm(true)} />}</div>;
}

function ReviewEmpty({ hasScenes, onWrite }) {
  return <div className="live-page live-scroll"><header className="live-page-header"><div><span className="eyebrow">审阅</span><h1>章节检查</h1><p>这里不会伪造尚未生成的分析结果。</p></div></header><EmptyPage icon={Sparkles} title={hasScenes ? '审阅能力将在下一阶段接入' : '先完成一个场景'} copy={hasScenes ? 'Phase 1 已保存正文和修订历史，为后续一致性检查准备了可靠底稿。' : '有正文后才能进行有效审阅。'} action="返回正文" onAction={onWrite} /></div>;
}

function EmptyInline({ icon: Icon, title, action, onAction }) { return <div className="empty-inline"><Icon size={19} /><span>{title}</span>{action && <button className="text-button" onClick={onAction}>{action}<ChevronRight size={14} /></button>}</div>; }
function EmptyPage({ icon: Icon, title, copy, action, onAction }) { return <div className="empty-page"><span><Icon size={23} /></span><h2>{title}</h2><p>{copy}</p><button className="primary-button" onClick={onAction}><Plus size={15} />{action}</button></div>; }
function EmptyManuscript({ onCreate }) { return <section className="draft-column draft-empty"><span><FileText size={24} /></span><h2>从第一个场景开始</h2><p>依次创建分部、章节和场景。</p><button className="primary-button" onClick={onCreate}><Plus size={15} />新建目录项</button></section>; }
function countWords(text) { return text.match(/[\p{Script=Han}]|[A-Za-z0-9]+/gu)?.length || 0; }
