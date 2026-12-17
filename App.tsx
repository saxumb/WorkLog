
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import EntryPanel from './components/EntryPanel';
import Dashboard from './components/Dashboard';
import ProjectManager from './components/ProjectManager';
import SettingsManager from './components/SettingsManager';
import EditActivityModal from './components/EditActivityModal';
import ConfirmModal from './components/ConfirmModal';
import { Activity, Project, View, PredefinedActivity, WeeklyWorkHours, CustomHoliday } from './types';
import { NAV_ITEMS, COLORS } from './constants';
import { toLocalDateString } from './services/utils';

const INITIAL_PROJECTS: Project[] = [
  { id: '1', name: 'Sviluppo Web Interno', client: 'Azienda X', color: 'bg-blue-500' },
  { id: '2', name: 'Manutenzione Server', client: 'Cloud Service', color: 'bg-emerald-500' }
];

const DEFAULT_WEEKLY_HOURS: WeeklyWorkHours = {
  monday: 8, tuesday: 8, wednesday: 8, thursday: 8, friday: 8, saturday: 0, sunday: 0
};

const App: React.FC = () => {
  const [view, setView] = useState<View>('dashboard');
  
  // Data State
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem('wl_projects');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : INITIAL_PROJECTS;
    } catch (e) {
      console.error("Error parsing projects:", e);
      return INITIAL_PROJECTS;
    }
  });
  const [activities, setActivities] = useState<Activity[]>(() => {
    try {
      const saved = localStorage.getItem('wl_activities');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error("Error parsing activities:", e);
      return [];
    }
  });
  const [predefinedActivities, setPredefinedActivities] = useState<PredefinedActivity[]>(() => {
    try {
      const saved = localStorage.getItem('wl_predefined');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error("Error parsing predefined activities:", e);
      return [];
    }
  });
  const [weeklyWorkHours, setWeeklyWorkHours] = useState<WeeklyWorkHours>(() => {
    const saved = localStorage.getItem('wl_weekly_hours');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed === 'object') return parsed;
      } catch (e) {}
    }
    // Fallback for migration from old dailyWorkHours
    const oldDaily = localStorage.getItem('wl_daily_hours');
    if (oldDaily) {
      const hours = parseFloat(oldDaily);
      return { ...DEFAULT_WEEKLY_HOURS, monday: hours, tuesday: hours, wednesday: hours, thursday: hours, friday: hours };
    }
    return DEFAULT_WEEKLY_HOURS;
  });
  const [companyLogo, setCompanyLogo] = useState<string | null>(() => localStorage.getItem('wl_company_logo'));
  const [companyHeader, setCompanyHeader] = useState<string>(() => localStorage.getItem('wl_company_header') || '');
  const [customHolidays, setCustomHolidays] = useState<CustomHoliday[]>(() => {
    try {
      const saved = localStorage.getItem('wl_custom_holidays');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error("Error parsing custom holidays:", e);
      return [];
    }
  });

  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Persistence
  useEffect(() => localStorage.setItem('wl_projects', JSON.stringify(projects)), [projects]);
  useEffect(() => localStorage.setItem('wl_activities', JSON.stringify(activities)), [activities]);
  useEffect(() => localStorage.setItem('wl_predefined', JSON.stringify(predefinedActivities)), [predefinedActivities]);
  useEffect(() => localStorage.setItem('wl_weekly_hours', JSON.stringify(weeklyWorkHours)), [weeklyWorkHours]);
  useEffect(() => {
    if (companyLogo) localStorage.setItem('wl_company_logo', companyLogo);
    else localStorage.removeItem('wl_company_logo');
  }, [companyLogo]);
  useEffect(() => {
    localStorage.setItem('wl_company_header', companyHeader);
  }, [companyHeader]);
  useEffect(() => {
    localStorage.setItem('wl_custom_holidays', JSON.stringify(customHolidays));
  }, [customHolidays]);

  // Actions
  const addProject = (p: Omit<Project, 'id'>) => {
    const lastColor = projects.length > 0 ? projects[projects.length - 1].color : null;
    const availableColors = COLORS.filter(c => c !== lastColor);
    const randomColor = availableColors[Math.floor(Math.random() * availableColors.length)];
    setProjects(prev => [...prev, { ...p, id: Date.now().toString(), color: randomColor }]);
  };

  const updateProject = (updated: Project) => {
    setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  const deleteProject = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Elimina Commessa',
      message: 'Sei sicuro di voler eliminare questa commessa? Tutte le attività associate rimarranno ma non avranno più un riferimento al progetto.',
      onConfirm: () => {
        setProjects(prev => prev.filter(p => p.id !== id));
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const addPredefined = (pa: Omit<PredefinedActivity, 'id'>) => setPredefinedActivities(prev => [...prev, { ...pa, id: Date.now().toString() }]);
  
  const deletePredefined = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Elimina dal Glossario',
      message: 'Sei sicuro di voler eliminare questa attività dal glossario? Non potrai più selezionarla rapidamente.',
      onConfirm: () => {
        setPredefinedActivities(prev => prev.filter(pa => pa.id !== id));
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const addCustomHoliday = (holiday: Omit<CustomHoliday, 'id'>) => {
    setCustomHolidays(prev => [...prev, { ...holiday, id: Date.now().toString() }]);
  };

  const deleteCustomHoliday = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Elimina Festività',
      message: 'Sei sicuro di voler eliminare questa festività personalizzata? Il giorno tornerà ad essere conteggiato come lavorativo secondo le ore settimanali.',
      onConfirm: () => {
        setCustomHolidays(prev => prev.filter(h => h.id !== id));
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const deleteActivity = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Elimina Attività',
      message: 'Sei sicuro di voler eliminare questa attività dal registro? Questa azione non può essere annullata.',
      onConfirm: () => {
        setActivities(prev => prev.filter(a => a.id !== id));
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const startTimer = (projectId: string, activityCode: string, description: string) => {
    const newActivity: Activity = { id: Date.now().toString(), projectId, activityCode, description: description || "", startTime: new Date().toISOString(), endTime: null, durationSeconds: 0 };
    setActivities(prev => [...prev, newActivity]);
  };

  const stopTimer = () => {
    setActivities(prev => prev.map(a => {
      if (!a.endTime) {
        const end = new Date();
        const start = new Date(a.startTime);
        const diff = Math.max(Math.floor((end.getTime() - start.getTime()) / 1000), 900);
        return { ...a, endTime: end.toISOString(), durationSeconds: diff };
      }
      return a;
    }));
  };

  const addManualActivity = (projectId: string, activityCode: string, description: string, dateStr: string, durationSeconds: number, type?: 'work' | 'vacation' | 'sick') => {
    const date = new Date(dateStr); date.setHours(18, 0, 0);
    const endTime = date.toISOString();
    const startTime = new Date(date.getTime() - durationSeconds * 1000).toISOString();
    const newActivity: Activity = { id: Date.now().toString(), projectId, activityCode, description, startTime, endTime, durationSeconds, type: type || 'work' };
    setActivities(prev => [...prev, newActivity]);
  };

  const importFullData = (data: any, shouldConfirm: boolean) => {
    const performImport = () => {
      if (data.projects) localStorage.setItem('wl_projects', JSON.stringify(data.projects));
      if (data.activities) localStorage.setItem('wl_activities', JSON.stringify(data.activities));
      if (data.predefined) localStorage.setItem('wl_predefined', JSON.stringify(data.predefined));
      if (data.weeklyHours) localStorage.setItem('wl_weekly_hours', JSON.stringify(data.weeklyHours));
      if (data.customHolidays) localStorage.setItem('wl_custom_holidays', JSON.stringify(data.customHolidays));
      window.location.reload();
    };

    if (shouldConfirm) {
      setConfirmConfig({
        isOpen: true,
        title: 'Ripristina Backup',
        message: 'Sei sicuro di voler ripristinare i dati dal file di backup? Questa operazione sovrascriverà tutti i dati correnti e ricaricherà la pagina.',
        onConfirm: performImport
      });
    } else {
      performImport();
    }
  };

  const navigateToLog = (date?: string) => {
    setSelectedDate(date || null);
    setView('log');
  };

  const handleSetView = (newView: View) => {
    setSelectedDate(newView === 'log' ? toLocalDateString(new Date()) : null);
    setView(newView);
  };

  const activeActivity = activities.find(a => !a.endTime) || null;

  return (
    <Layout currentView={view} setView={handleSetView} activeTimerId={activeActivity?.id || null}>
      <div className="space-y-6">
        {(activeActivity || view === 'log') && (
          <EntryPanel initialDate={selectedDate} projects={projects} activeActivity={activeActivity} activities={activities} predefinedActivities={predefinedActivities} weeklyWorkHours={weeklyWorkHours} onStart={startTimer} onStop={stopTimer} onManualAdd={addManualActivity} />
        )}

        {view === 'dashboard' && (
          <Dashboard 
            activities={activities} 
            projects={projects} 
            predefinedActivities={predefinedActivities} 
            weeklyWorkHours={weeklyWorkHours} 
            customHolidays={customHolidays}
            companyLogo={companyLogo} 
            companyHeader={companyHeader}
            onDeleteActivity={deleteActivity} 
            onEditActivity={(a) => setEditingActivity(a)} 
            onAddActivity={addManualActivity}
            onNavigateToEntry={navigateToLog} 
          />
        )}
        {view === 'projects' && <ProjectManager projects={projects} onAdd={addProject} onDelete={deleteProject} onUpdate={updateProject} />}
        {view === 'options' && (
          <SettingsManager 
            weeklyWorkHours={weeklyWorkHours} 
            customHolidays={customHolidays}
            predefinedActivities={predefinedActivities} 
            projects={projects} 
            activities={activities} 
            companyLogo={companyLogo}
            companyHeader={companyHeader}
            onUpdateWeeklyHours={setWeeklyWorkHours} 
            onAddHoliday={addCustomHoliday}
            onDeleteHoliday={deleteCustomHoliday}
            onUpdateLogo={setCompanyLogo}
            onUpdateHeader={setCompanyHeader}
            onAddPredefined={addPredefined} 
            onDeletePredefined={deletePredefined} 
            onImportFullData={importFullData} 
            onManualExport={() => { const d = { projects, activities, predefined: predefinedActivities, weeklyHours: weeklyWorkHours, customHolidays }; const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'worklog_backup.json'; link.click(); }}
          />
        )}
      </div>
      {editingActivity && <EditActivityModal activity={editingActivity} projects={projects} predefinedActivities={predefinedActivities} onSave={(updated) => { setActivities(prev => prev.map(a => a.id === updated.id ? updated : a)); setEditingActivity(null); }} onClose={() => setEditingActivity(null)} />}
      <ConfirmModal 
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </Layout>
  );
};

export default App;
