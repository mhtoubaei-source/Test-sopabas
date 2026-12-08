import React, { useState } from 'react';
import { NexusProvider, useNexus } from './store/NexusContext';
import { AppShell } from './components/layout/AppShell';
import { QuickCreateModal, type QuickCreateMode } from './components/shared/QuickCreateModal';
import { DashboardView } from './components/modules/DashboardView';
import { GoalsView } from './components/modules/GoalsView';
import { ProjectsView } from './components/modules/ProjectsView';
import { TasksView } from './components/modules/TasksView';
import { CalendarView } from './components/modules/CalendarView';
import { PlannerView } from './components/modules/PlannerView';
import { StudyView } from './components/modules/StudyView';
import { HabitsView } from './components/modules/HabitsView';
import { FocusView } from './components/modules/FocusView';
import { NotesView } from './components/modules/NotesView';
import { AnalyticsView } from './components/modules/AnalyticsView';
import { AIAssistantView } from './components/modules/AIAssistantView';
import { SettingsView } from './components/modules/SettingsView';

const NexusWorkspace: React.FC = () => {
  const { activeModule } = useNexus();
  const [quickCreateMode, setQuickCreateMode] = useState<QuickCreateMode>(null);

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardView onQuickCreate={setQuickCreateMode} />;
      case 'goals':
        return <GoalsView />;
      case 'projects':
        return <ProjectsView />;
      case 'tasks':
        return <TasksView />;
      case 'calendar':
        return <CalendarView />;
      case 'planner':
        return <PlannerView />;
      case 'study':
        return <StudyView />;
      case 'habits':
        return <HabitsView />;
      case 'focus':
        return <FocusView />;
      case 'notes':
        return <NotesView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'ai':
        return <AIAssistantView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView onQuickCreate={setQuickCreateMode} />;
    }
  };

  return (
    <AppShell onQuickCreate={setQuickCreateMode}>
      {renderModule()}
      <QuickCreateModal mode={quickCreateMode} onClose={() => setQuickCreateMode(null)} />
    </AppShell>
  );
};

export default function App() {
  return (
    <NexusProvider>
      <NexusWorkspace />
    </NexusProvider>
  );
}
