// pages/Dashboard.jsx
import "../features/dashboard/Dashboard.css";
import { useDashboardData } from "../features/dashboard/hooks/useDashboardData";

import DashboardHero from "../features/dashboard/components/DashboardHero";
import ProfileSummaryCard from "../features/dashboard/components/ProfileSummaryCard";
import AIInsightsPanel from "../features/dashboard/components/AIInsightsPanel";
import VitalsStrip from "../features/dashboard/components/VitalsStrip";
import HabitProgressCard from "../features/dashboard/components/HabitProgressCard";
import MedicationAdherenceCard from "../features/dashboard/components/MedicationAdherenceCard";
import SymptomsCard from "../features/dashboard/components/SymptomsCard";
import HealthRecordsSummary from "../features/dashboard/components/HealthRecordsSummary";
import NotificationsCard from "../features/dashboard/components/NotificationsCard";
import QuickActions from "../features/dashboard/components/QuickActions";

export default function Dashboard({ token }) {
  const { profile, wearable, logs, records, ai, isLoading } = useDashboardData(token);

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="dashboard-page">
        <div className="dash-skeleton" style={{ height: 180, borderRadius: 16 }} />
        <div className="dash-grid-2">
          <div className="dash-skeleton" style={{ height: 260, borderRadius: 16 }} />
          <div className="dash-skeleton" style={{ height: 260, borderRadius: 16 }} />
        </div>
        <div className="dash-grid-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="dash-skeleton" style={{ height: 140, borderRadius: 12 }} />
          ))}
        </div>
        <div className="dash-grid-3">
          {[1,2,3].map(i => (
            <div key={i} className="dash-skeleton" style={{ height: 260, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* 1. Hero Banner */}
      <DashboardHero
        profile={profile}
        habits={logs.habits}
        medications={logs.medications}
        wearable={wearable}
        aiStatus={ai.syncStatus}
      />

      {/* 2. Profile + AI Insights Row */}
      <div className="dash-grid-2">
        <ProfileSummaryCard
          profile={profile.profile}
          bmi={profile.bmi}
          age={profile.age}
        />
        <AIInsightsPanel
          insightText={ai.insightText}
          clinicalSummary={ai.clinicalSummary}
          syncStatus={ai.syncStatus}
          isLoading={ai.isLoading}
        />
      </div>

      {/* 3. Wearable Vitals Strip */}
      <VitalsStrip
        wearableData={wearable.wearableData}
        isConnected={wearable.isConnected}
      />

      {/* 4. Habits, Medications, Symptoms Row */}
      <div className="dash-grid-3">
        <HabitProgressCard habits={logs.habits} />
        <MedicationAdherenceCard medications={logs.medications} />
        <SymptomsCard symptoms={logs.symptoms} />
      </div>

      {/* 5. Health Records + Notifications Row */}
      <div className="dash-grid-2-col">
        <HealthRecordsSummary records={records.recentRecords} />
        <NotificationsCard />
      </div>

      {/* 6. Quick Actions */}
      <QuickActions />
    </div>
  );
}