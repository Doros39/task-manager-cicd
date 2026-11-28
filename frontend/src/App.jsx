import { useEffect, useState } from 'react';

const COLUMNS = [
  { id: 'todo', title: 'Do zrobienia', dotClass: 'dot-todo' },
  { id: 'in_progress', title: 'W trakcie', dotClass: 'dot-progress' },
  { id: 'done', title: 'Zrobione', dotClass: 'dot-done' },
];

const PRIORITIES = {
  low: { label: 'Niski', className: 'badge-low' },
  medium: { label: 'Średni', className: 'badge-medium' },
  high: { label: 'Wysoki', className: 'badge-high' },
};

export default function App() {
  // Stan autoryzacji
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authForm, setAuthForm] = useState({ username: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Stan tablicy
  const [tasks, setTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [boardError, setBoardError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
  });

  // Stan Drag & Drop
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setTasks([]);
  };

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  });

  const fetchTasks = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/tasks', { headers: authHeaders() });
      if (res.status === 401 || res.status === 403) {
        logout();
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTasks(data);
      setBoardError('');
    } catch {
      setBoardError('Nie udało się pobrać zadań z serwera.');
    }
  };

  useEffect(() => {
    if (token) {
      fetchTasks();
    }
  }, [token]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const payload =
      authMode === 'login'
        ? { email: authForm.email, password: authForm.password }
        : authForm;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Wystąpił błąd uwierzytelniania.');
        setAuthLoading(false);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setAuthForm({ username: '', email: '', password: '' });
    } catch {
      setAuthError('Brak połączenia z serwerem API.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(newTask),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setTasks([created, ...tasks]);
      setNewTask({ title: '', description: '', priority: 'medium', status: 'todo' });
      setIsModalOpen(false);
    } catch {
      setBoardError('Nie udało się dodać zadania.');
    }
  };

  const moveTask = async (taskId, newStatus) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;

    // Optymistyczna aktualizacja UI (natychmiastowy ruch karty)
    const previousTasks = [...tasks];
    setTasks(tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setTasks((curr) => curr.map((t) => (t.id === taskId ? updated : t)));
    } catch {
      setTasks(previousTasks);
      setBoardError('Błąd podczas przenoszenia zadania.');
    }
  };

  const deleteTask = async (id) => {
    const previousTasks = [...tasks];
    setTasks(tasks.filter((t) => t.id !== id));

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
    } catch {
      setTasks(previousTasks);
      setBoardError('Błąd podczas usuwania zadania.');
    }
  };

  // Obsługa Drag & Drop
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    if (dragOverCol !== colId) setDragOverCol(colId);
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    if (draggedTaskId !== null) {
      moveTask(draggedTaskId, colId);
    }
    setDraggedTaskId(null);
    setDragOverCol(null);
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'short',
    });
  };

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';

  // === EKRAN LOGOWANIA / REJESTRACJI ===
  if (!token || !user) {
    return (
      <div className="auth-wrapper">
        <div className="auth-glow" />
        <div className="auth-card">
          <div className="brand-header">
            <div className="brand-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="3" y="3" width="7" height="18" rx="2" />
                <rect x="14" y="3" width="7" height="11" rx="2" />
              </svg>
            </div>
            <div>
              <h1>TaskFlow</h1>
              <p>System zarządzania zadaniami CI/CD</p>
            </div>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === 'login' ? 'active' : ''}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
            >
              Logowanie
            </button>
            <button
              type="button"
              className={authMode === 'register' ? 'active' : ''}
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
            >
              Rejestracja
            </button>
          </div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <div className="form-group">
                <label>Nazwa użytkownika</label>
                <input
                  type="text"
                  placeholder="np. Dorian Schmidt"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Adres e-mail</label>
              <input
                type="email"
                placeholder="twoj@email.pl"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Hasło</label>
              <input
                type="password"
                placeholder="Minimum 6 znaków"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                required
              />
            </div>

            {authError && <div className="alert-error">{authError}</div>}

            <button type="submit" className="btn-primary btn-full" disabled={authLoading}>
              {authLoading
                ? 'Przetwarzanie...'
                : authMode === 'login'
                ? 'Zaloguj się do tablicy'
                : 'Utwórz konto'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Filtrowanie zadań
  const filteredTasks = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // === GŁÓWNA TABLICA KANBAN ===
  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-left">
          <div className="brand-icon small">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="3" y="3" width="7" height="18" rx="2" />
              <rect x="14" y="3" width="7" height="11" rx="2" />
            </svg>
          </div>
          <span className="brand-name">TaskFlow</span>
          <span className="workspace-pill">Kanban Workspace</span>
        </div>

        <div className="navbar-center">
          <div className="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              placeholder="Szukaj zadań..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="navbar-right">
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
            <span>+</span> Nowe zadanie
          </button>

          <div className="user-menu">
            <div className="avatar" title={user.email}>
              {getInitials(user.username)}
            </div>
            <span className="username">{user.username}</span>
            <button className="btn-ghost" onClick={logout} title="Wyloguj się">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="board-container">
        {boardError && <div className="alert-error board-alert">{boardError}</div>}

        <div className="board-grid">
          {COLUMNS.map((col, colIndex) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isOver = dragOverCol === col.id;

            return (
              <section
                key={col.id}
                className={`column ${isOver ? 'column-drag-over' : ''}`}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => handleDrop(e, col.id)}
              >
                <div className="column-header">
                  <div className="column-title">
                    <span className={`status-dot ${col.dotClass}`} />
                    <h2>{col.title}</h2>
                    <span className="count-badge">{colTasks.length}</span>
                  </div>
                  <button
                    className="btn-icon-subtle"
                    title="Dodaj w tej kolumnie"
                    onClick={() => {
                      setNewTask({ ...newTask, status: col.id });
                      setIsModalOpen(true);
                    }}
                  >
                    +
                  </button>
                </div>

                <div className="cards-list">
                  {colTasks.length === 0 ? (
                    <div className="empty-column">
                      Przeciągnij kartę tutaj lub kliknij „+”
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const prio = PRIORITIES[task.priority] || PRIORITIES.medium;
                      return (
                        <article
                          key={task.id}
                          className={`task-card ${draggedTaskId === task.id ? 'dragging' : ''}`}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverCol(null);
                          }}
                        >
                          <div className="card-top">
                            <span className={`priority-badge ${prio.className}`}>
                              {prio.label}
                            </span>
                            <button
                              className="delete-icon"
                              onClick={() => deleteTask(task.id)}
                              title="Usuń zadanie"
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 6h18" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              </svg>
                            </button>
                          </div>

                          <h3 className="card-title">{task.title}</h3>
                          {task.description && (
                            <p className="card-desc">{task.description}</p>
                          )}

                          <div className="card-footer">
                            <span className="card-date">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                              </svg>
                              {formatDate(task.created_at)}
                            </span>

                            <div className="card-moves">
                              {colIndex > 0 && (
                                <button
                                  onClick={() => moveTask(task.id, COLUMNS[colIndex - 1].id)}
                                  title={`Przenieś do: ${COLUMNS[colIndex - 1].title}`}
                                >
                                  ←
                                </button>
                              )}
                              {colIndex < COLUMNS.length - 1 && (
                                <button
                                  onClick={() => moveTask(task.id, COLUMNS[colIndex + 1].id)}
                                  title={`Przenieś do: ${COLUMNS[colIndex + 1].title}`}
                                >
                                  →
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* MODAL DODAWANIA ZADANIA */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Nowe zadanie</h2>
              <button className="btn-icon-subtle" onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="modal-form">
              <div className="form-group">
                <label>Tytuł zadania</label>
                <input
                  type="text"
                  placeholder="np. Konfiguracja skanera Trivy"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label>Opis (opcjonalnie)</label>
                <textarea
                  rows="3"
                  placeholder="Dodaj szczegóły techniczne lub notatki..."
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Priorytet</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                  >
                    <option value="low">Niski</option>
                    <option value="medium">Średni</option>
                    <option value="high">Wysoki</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Kolumna początkowa</label>
                  <select
                    value={newTask.status}
                    onChange={(e) => setNewTask({ ...newTask, status: e.target.value })}
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Anuluj
                </button>
                <button type="submit" className="btn-primary">
                  Utwórz zadanie
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}