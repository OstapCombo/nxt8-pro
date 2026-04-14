import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { MarqueeTicker } from '../components/MarqueeTicker';
import { LeftPanel } from '../components/LeftPanel';
import { CenterPanel } from '../components/CenterPanel';
import { RightPanel } from '../components/RightPanel';
import { ChatBot } from '../components/ChatBot';
import { BurgerMenu } from '../components/BurgerMenu';
import { MobileHome } from '../components/MobileHome';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const token = localStorage.getItem('nxt_token');
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    const load = async () => {
      if (token && user) {
        try {
          const [dashRes, tasksRes, notifsRes] = await Promise.all([
            axios.get(`${API}/dashboard`, { headers: authHeaders, withCredentials: true }),
            axios.get(`${API}/tasks`, { headers: authHeaders, withCredentials: true }),
            axios.get(`${API}/notifications`, { headers: authHeaders, withCredentials: true }),
          ]);
          setDashboard(dashRes.data);
          setTasks(tasksRes.data);
          setNotifications(notifsRes.data);
          return;
        } catch (err) {
          console.error('Auth dashboard error:', err);
        }
      }
      try {
        const { data } = await axios.get(`${API}/demo`);
        setDashboard(data.dashboard);
        setTasks(data.tasks);
        setNotifications(data.notifications);
      } catch (err) {
        console.error('Demo load error:', err);
      }
    };
    if (!loading) load();
  }, [user, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const addTask = useCallback(async (title, priority, amount) => {
    if (!token) return null;
    try {
      const { data } = await axios.post(`${API}/tasks`, { title, priority, amount: amount || 0 }, { headers: authHeaders, withCredentials: true });
      setTasks(prev => [data, ...prev]);
      return data;
    } catch (err) {
      console.error('Add task error:', err);
      return null;
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateTask = useCallback(async (taskId, updates) => {
    if (!token) return;
    try {
      await axios.put(`${API}/tasks/${taskId}`, updates, { headers: authHeaders, withCredentials: true });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
    } catch (err) {
      console.error('Update task error:', err);
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const deleteTask = useCallback(async (taskId) => {
    if (!token) return;
    try {
      await axios.delete(`${API}/tasks/${taskId}`, { headers: authHeaders, withCredentials: true });
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch (err) {
      console.error('Delete task error:', err);
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a1628' }}>
        <div className="text-center">
          <div className="text-2xl font-bold mono text-white mb-2">NXT8</div>
          <div className="text-xs text-[#3a5a7a] mono pulse-glow">loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page" className="min-h-screen flex flex-col">
      {/* Desktop */}
      <div className="hidden lg:flex flex-col min-h-screen" style={{ background: '#0a0a0a' }}>
        <MarqueeTicker data={dashboard} />
        <div className="flex-1 grid grid-cols-12 gap-0" style={{ height: 'calc(100vh - 36px)' }}>
          <div className="col-span-3 border-r border-[#1a1a1a] overflow-hidden">
            <LeftPanel user={user} tasks={tasks} dashboard={dashboard} />
          </div>
          <div className="col-span-5 border-r border-[#1a1a1a] overflow-hidden">
            <CenterPanel dashboard={dashboard} />
          </div>
          <div className="col-span-4 overflow-hidden">
            <RightPanel notifications={notifications} />
          </div>
        </div>
        {user && <ChatBot />}
      </div>

      {/* Mobile */}
      <div className="lg:hidden">
        <MobileHome
          user={user}
          dashboard={dashboard}
          tasks={tasks}
          notifications={notifications}
          onAddTask={addTask}
          onUpdateTask={updateTask}
          onDeleteTask={deleteTask}
        />
      </div>

      <BurgerMenu />
    </div>
  );
}
