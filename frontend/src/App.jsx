import { useEffect, useState } from 'react';

const COLUMNS = [
  { id: 'todo', title: 'Do zrobienia' },
  { id: 'in_progress', title: 'W trakcie' },
  { id: 'done', title: 'Zrobione' },
];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      if (!res.ok) throw new Error('Błąd pobierania zadań');
      const data = await res.json();
      setTasks(data);
      setError('');
    } catch (err) {
      setError('Nie udało się połączyć z API.');
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, status: 'todo' }),
      });
      if (!res.ok) throw new Error();
      const newTask = await res.json();
      setTasks([...tasks, newTask]);
      setTitle('');
      setDescription('');
    } catch {
      setError('Błąd podczas dodawania zadania.');
    }
  };

  const moveTask = async (task, newStatus) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setTasks(tasks.map((t) => (t.id === task.id ? updated : t)));
    } catch {
      setError('Błąd podczas aktualizacji statusu.');
    }
  };

  const deleteTask = async (id) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setTasks(tasks.filter((t) => t.id !== id));
    } catch {
      setError('Błąd podczas usuwania zadania.');
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Task Manager (CI/CD Kanban)</h1>
      </header>

      <form className="task-form" onSubmit={addTask}>
        <input
          type="text"
          placeholder="Tytuł zadania..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Opis (opcjonalnie)..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button type="submit">Dodaj zadanie</button>
      </form>

      {error && <p className="error">{error}</p>}

      <main className="board">
        {COLUMNS.map((col, colIndex) => (
          <section key={col.id} className="column">
            <h2>{col.title}</h2>
            <div className="cards">
              {tasks
                .filter((task) => task.status === col.id)
                .map((task) => (
                  <article key={task.id} className="card">
                    <h3>{task.title}</h3>
                    {task.description && <p>{task.description}</p>}
                    <div className="card-actions">
                      {colIndex > 0 && (
                        <button
                          onClick={() => moveTask(task, COLUMNS[colIndex - 1].id)}
                          title="Przesuń w lewo"
                        >
                          ←
                        </button>
                      )}
                      {colIndex < COLUMNS.length - 1 && (
                        <button
                          onClick={() => moveTask(task, COLUMNS[colIndex + 1].id)}
                          title="Przesuń w prawo"
                        >
                          →
                        </button>
                      )}
                      <button
                        className="delete-btn"
                        onClick={() => deleteTask(task.id)}
                        title="Usuń"
                      >
                        ✕
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}