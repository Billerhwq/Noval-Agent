import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, LogOut, Plus } from 'lucide-react';
import App from './App.jsx';
import LiveProjectApp from './LiveProjectApp.jsx';
import { api } from './api.js';

const emptyAuth = { email: '', password: '', displayName: '' };

export default function AuthGate() {
  const demoMode = new URLSearchParams(window.location.search).get('demo') === '1';
  const [status, setStatus] = useState(demoMode ? 'demo' : 'loading');
  const [session, setSession] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);

  useEffect(() => {
    if (demoMode) return;
    api.restore()
      .then(async (restored) => {
        setSession(restored);
        const [workspaceList, projectList] = await Promise.all([api.listWorkspaces(), api.listProjects()]);
        setWorkspaces(workspaceList);
        setProjects(projectList);
        setStatus('projects');
      })
      .catch(() => setStatus('auth'));
  }, [demoMode]);

  async function onAuthenticated(nextSession) {
    setSession(nextSession);
    const [workspaceList, projectList] = await Promise.all([api.listWorkspaces(), api.listProjects()]);
    setWorkspaces(workspaceList);
    setProjects(projectList);
    setStatus('projects');
  }

  async function logout() {
    await api.logout();
    setSession(null);
    setProjects([]);
    setWorkspaces([]);
    setActiveProject(null);
    setStatus('auth');
  }

  if (status === 'demo') return <App />;
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'auth') return <AuthScreen onAuthenticated={onAuthenticated} />;
  if (activeProject) {
    return <LiveProjectApp project={activeProject} user={session.user} onBack={() => setActiveProject(null)} onLogout={logout} />;
  }

  return (
    <ProjectPicker
      user={session.user}
      workspaces={workspaces}
      projects={projects}
      onProjectCreated={(project) => {
        setProjects((current) => [project, ...current]);
        setActiveProject(project);
      }}
      onOpen={setActiveProject}
      onLogout={logout}
    />
  );
}

function LoadingScreen() {
  return (
    <main className="access-loading" aria-live="polite">
      <span className="brand-mark"><BookOpen size={19} /></span>
      <strong>正在恢复创作空间</strong>
    </main>
  );
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(emptyAuth);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const session = mode === 'login'
        ? await api.login({ email: form.email, password: form.password })
        : await api.register(form);
      await onAuthenticated(session);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="access-shell">
      <section className="access-brand-panel">
        <div className="access-brand"><span className="brand-mark"><BookOpen size={19} /></span><strong>长篇创作台</strong></div>
        <div className="access-statement">
          <h1>让每一次改写<br />都有清楚的来处。</h1>
          <p>作品、草稿和正式事实保存在你的创作空间中。</p>
        </div>
        <div className="access-folds" aria-hidden="true"><i /><i /><i /></div>
      </section>
      <section className="access-form-panel">
        <div className="access-form-wrap">
          <div className="access-mode" role="tablist" aria-label="账户操作">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>登录</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>注册</button>
          </div>
          <div className="access-heading"><h2>{mode === 'login' ? '继续创作' : '创建账户'}</h2><p>{mode === 'login' ? '登录后返回你的作品。' : '注册后会创建一个个人创作空间。'}</p></div>
          <form className="access-form" onSubmit={submit}>
            {mode === 'register' && <label><span>称呼</span><input autoComplete="name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} maxLength={80} required /></label>}
            <label><span>邮箱</span><input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength={320} required /></label>
            <label><span>密码</span><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={10} maxLength={128} required /></label>
            {mode === 'register' && <p className="field-help">至少 10 位，并包含字母和数字。</p>}
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button access-submit" disabled={submitting}>{submitting ? '请稍候' : mode === 'login' ? '登录' : '注册并继续'}<ArrowRight size={16} /></button>
          </form>
        </div>
      </section>
    </main>
  );
}

function ProjectPicker({ user, workspaces, projects, onProjectCreated, onOpen, onLogout }) {
  const [creating, setCreating] = useState(projects.length === 0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const workspace = workspaces[0];

  async function createProject(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const project = await api.createProject({ workspaceId: workspace.id, title, description: description || undefined });
      onProjectCreated(project);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="project-gate">
      <header className="project-gate-header">
        <div className="access-brand"><span className="brand-mark"><BookOpen size={18} /></span><strong>长篇创作台</strong></div>
        <div><span>{user.displayName}</span><button className="icon-button" aria-label="退出登录" data-tooltip="退出登录" onClick={onLogout}><LogOut size={17} /></button></div>
      </header>
      <section className="project-gate-content">
        <div className="project-gate-title"><div><h1>作品</h1><p>{workspace?.name}</p></div>{projects.length > 0 && <button className="primary-button" onClick={() => setCreating(true)}><Plus size={16} />新建作品</button>}</div>
        {creating ? (
          <form className="project-create-form" onSubmit={createProject}>
            <div className="project-create-heading"><div><h2>新建作品</h2><p>先建立作品容器，章节和正文将在作品内管理。</p></div>{projects.length > 0 && <button type="button" className="icon-button" aria-label="取消新建" onClick={() => setCreating(false)}><ArrowLeft size={17} /></button>}</div>
            <label><span>作品名称</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required /></label>
            <label><span>作品简介 <small>选填</small></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={4} /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button" disabled={submitting || !workspace}>{submitting ? '正在创建' : '创建作品'}<ArrowRight size={16} /></button>
          </form>
        ) : (
          <div className="project-list">
            {projects.map((project) => <button key={project.id} onClick={() => onOpen(project)}><span className="project-cover-mark"><BookOpen size={20} /></span><div><strong>{project.title}</strong><p>{project.description || '暂无简介'}</p><small>更新于 {new Date(project.updatedAt).toLocaleDateString('zh-CN')}</small></div><ArrowRight size={17} /></button>)}
          </div>
        )}
      </section>
    </main>
  );
}

