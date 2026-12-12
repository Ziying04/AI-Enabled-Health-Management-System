// pages/HabitTrackerPage.jsx
import { useEffect } from "react";
import { 
  useSearchParams, 
  Routes, 
  Route, 
  Navigate, 
  useLocation, 
  useNavigate 
} from "react-router-dom";
import { format } from "date-fns";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Badge } from "../components/ui/badge";
import { CheckCircle2, Pill, Activity, Target, Watch, HeartPulse } from "lucide-react";
import { useToast } from "../components/use-toast";

// Import custom hooks
import { useHabits } from "../features/habit-tracker/hooks/useHabits";
import { useMedications } from "../features/habit-tracker/hooks/useMedications";
import { useWearables } from "../features/habit-tracker/hooks/useWearables";
import { useSymptoms } from "../features/habit-tracker/hooks/useSymptoms";

// Import tab components
import HabitsTab from "../features/habit-tracker/components/HabitsTab";
import MedicationsTab from "../features/habit-tracker/components/MedicationsTab";
import WearablesTab from "../features/habit-tracker/components/WearablesTab";
import CalendarTab from "../features/habit-tracker/components/CalendarTab";
import SymptomsTab from "../features/habit-tracker/components/SymptomsTab";

export default function HabitTrackerPage({ token }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const { toast, Toasts } = useToast();
  
  // FIX 1: Get setSearchParams so we can update the URL properly
  const [searchParams, setSearchParams] = useSearchParams();
  
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = location.pathname.split("/").pop(); 
  const activeTab = currentPath === "habittracker" ? "habits" : currentPath;

  
  const { search } = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(search);
    const status = params.get("fitbit_status");

    if (status === "connected") {
      toast({ 
        title: "Fitbit Connected!", 
        description: "Your Fitbit has been connected successfully." 
      });

      // Use React Router to remove the param.
      // This works safely with your existing routes/tabs.
      params.delete("fitbit_status");
      setSearchParams(params, { replace: true });
    }
  }, [search]);

  // Use all custom hooks
  const habits = useHabits(token);
  const medications = useMedications(token);
  const wearables = useWearables(token); 
  const symptomsLogic = useSymptoms(token);

  const todayMedLogs = medications.getMedLogsForDate(new Date());
  const takenMeds = todayMedLogs.filter(l => l.taken).length;
  const completedHabits = habits.templates.filter(t => habits.getProgress(t) >= 100).length;

  return (
    <div className="space-y-6 p-6">
      <habits.Toasts /> 
      <symptomsLogic.Toasts /> 
      <medications.Toasts />
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Habit Tracker</h1>
          <p className="text-muted-foreground mt-1">
            Track habits, medications, and health metrics in one place
          </p>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-full px-4 py-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {completedHabits} Habits Done
          </Badge>
          
          <Badge className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-full px-4 py-1">
            <Pill className="w-3.5 h-3.5" />
            {takenMeds}/{todayMedLogs.length} Meds Taken
          </Badge>
          
          {wearables.fitbitConnected && (
            <Badge className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-full px-4 py-1">
              <Watch className="w-3.5 h-3.5" />
              1 Device(s)
            </Badge>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs 
        value={activeTab} 
        onValueChange={(val) => {
          const targetPath = val === "habits" 
            ? "/habittracker" 
            : `/habittracker/${val}`;
          navigate(targetPath);
        }} 
        className="space-y-6"
      >
        <TabsList className="w-full bg-slate-100 p-1.5 rounded-xl h-auto flex gap-1">
          <TabsTrigger 
            value="habits" 
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-all duration-200 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm data-[state=active]:font-semibold flex items-center justify-center gap-2 hover:cursor-pointer"
          >
            <Target className="w-4 h-4" />
            <span>Habits</span>
          </TabsTrigger>
          
          <TabsTrigger 
            value="medications" 
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-all duration-200 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm data-[state=active]:font-semibold flex items-center justify-center gap-2 hover:cursor-pointer"
          >
            <Pill className="w-4 h-4" />
            <span>Medications</span>
          </TabsTrigger>
          
          <TabsTrigger 
            value="wearables" 
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-all duration-200 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm data-[state=active]:font-semibold flex items-center justify-center gap-2 hover:cursor-pointer "
          >
            <Activity className="w-4 h-4" />
            <span>Wearables</span>
          </TabsTrigger>

          <TabsTrigger 
            value="symptoms" 
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-all duration-200 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm data-[state=active]:font-semibold flex items-center justify-center gap-2 hover:cursor-pointer"
          >
            <HeartPulse className="w-4 h-4" />
            <span>Symptoms</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <Routes>
            <Route index element={<Navigate to="habits" replace />} />
            <Route path="habits" element={
              <HabitsTab 
                habits={habits}
              />
            } />
            <Route path="medications" element={
              <MedicationsTab 
                medications={medications}
                today={today}
              />
            } />
            <Route path="wearables" element={
              <WearablesTab wearables={wearables} />
            } />
            <Route path="symptoms" element={
              <SymptomsTab
                symptoms={symptomsLogic}
                today={today}
              />
            } />
            <Route path="calendar" element={
              <CalendarTab 
                habits={habits}
                medications={medications}
                symptoms={symptomsLogic}
              />
            } />
            <Route path="*" element={<Navigate to="" replace />} />
          </Routes>
        </div>
      </Tabs>
    </div>
  );
}