// features/habit-tracker/components/WearablesTab.jsx
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Alert, AlertDescription } from "../../../components/ui/alert";
import { Link2, RefreshCw, Activity, Footprints, Heart, Flame, Clock, Unlink, Watch } from "lucide-react";
import AIAnalyticsDisplay from "./AIAnalyticsDisplay";

export default function WearablesTab({ wearables }) {
  const {
    fitbitConnected,
    fitbitData,
    fitbitSummaries,
    fitbitDevices,
    isSyncing,
    isCheckingStatus,
    connectToFitbit,
    syncFitbitData,
    disconnectFitbit,
  } = wearables;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Wearables Integration</h2>
          <p className="text-sm text-slate-500 mt-1">
            Connect your fitness tracker to sync health metrics and insights
          </p>
        </div>
      </div>

      {!fitbitConnected && !isCheckingStatus ? (
        /* Not Connected State */
        <Card className="border-slate-200/80 bg-gradient-to-br from-white to-slate-50/50 shadow-sm rounded-2xl">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner">
              ⌚
            </div>
            <h3 className="font-bold text-xl mb-2 text-slate-800">Connect Your Fitbit</h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto leading-relaxed">
              Sync your health data automatically including steps, heart rate, calories burned, 
              active minutes, sleep, and distance.
            </p>
            <Button 
              onClick={connectToFitbit}
              className="gradient-primary shadow-health px-6 py-5 rounded-xl font-semibold"
            >
              <Link2 className="w-5 h-5 mr-2" />
              Connect Fitbit Account
            </Button>
          </CardContent>
        </Card>
      ) : isCheckingStatus ? (
        /* Checking Status Loader */
        <Card className="border-slate-100 shadow-sm rounded-2xl">
          <CardContent className="py-16 text-center">
            <RefreshCw className="w-10 h-10 mx-auto mb-4 animate-spin text-indigo-500" />
            <p className="text-slate-600 font-semibold">Checking connection status...</p>
            <p className="text-xs text-slate-400 mt-1">Please wait a moment</p>
          </CardContent>
        </Card>
      ) : (
        /* Connected Two-Column Layout */
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          
          {/* Main Content Area (Left/Top) */}
          <div className="flex-1 w-full space-y-6">
            
            {/* Today's Health Metrics Card */}
            {fitbitData && (
              <Card className="border-slate-200/80 shadow-sm rounded-2xl bg-white overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                  <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    Today's Health Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {/* Steps */}
                    {fitbitData.steps !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/60 to-blue-50 border border-indigo-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <Footprints className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Steps</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {typeof fitbitData.steps === 'number' 
                              ? fitbitData.steps.toLocaleString() 
                              : fitbitData.steps}
                          </p>
                          <p className="text-[10px] text-indigo-500/80 font-medium mt-1">Daily Activity</p>
                        </div>
                      </div>
                    )}

                    {/* Heart Rate */}
                    {fitbitData.heartRate !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-rose-50/60 to-red-50 border border-rose-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-rose-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <Heart className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Heart Rate</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {fitbitData.heartRate} <span className="text-xs font-semibold text-rose-600">bpm</span>
                          </p>
                          <p className="text-[10px] text-rose-500/80 font-medium mt-1">Real-time Pulse</p>
                        </div>
                      </div>
                    )}

                    {/* Calories */}
                    {fitbitData.calories !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50/60 to-orange-50 border border-amber-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <Flame className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Calories</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {typeof fitbitData.calories === 'number'
                              ? fitbitData.calories.toLocaleString()
                              : fitbitData.calories} <span className="text-xs font-semibold text-amber-600">kcal</span>
                          </p>
                          <p className="text-[10px] text-amber-500/80 font-medium mt-1">Burned Today</p>
                        </div>
                      </div>
                    )}

                    {/* Active Minutes */}
                    {fitbitData.activeMinutes !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50/60 to-teal-50 border border-emerald-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <Activity className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Active Time</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {fitbitData.activeMinutes} <span className="text-xs font-semibold text-emerald-600">min</span>
                          </p>
                          <p className="text-[10px] text-emerald-500/80 font-medium mt-1">Exercise Duration</p>
                        </div>
                      </div>
                    )}

                    {/* Sleep Hours */}
                    {fitbitData.sleepHours !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-violet-50/60 to-purple-50 border border-violet-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-violet-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <span className="text-lg text-white">🌙</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-violet-600 uppercase tracking-wider">Sleep</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {fitbitData.sleepHours} <span className="text-xs font-semibold text-violet-600">hrs</span>
                          </p>
                          <p className="text-[10px] text-violet-500/80 font-medium mt-1">Last Night</p>
                        </div>
                      </div>
                    )}

                    {/* Distance */}
                    {fitbitData.distance !== undefined && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-sky-50/60 to-cyan-50 border border-sky-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-sky-500 flex items-center justify-center shadow-sm flex-shrink-0">
                          <span className="text-lg text-white">🏃</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">Distance</p>
                          <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                            {fitbitData.distance} <span className="text-xs font-semibold text-sky-600">km</span>
                          </p>
                          <p className="text-[10px] text-sky-500/80 font-medium mt-1">Traveled Today</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Last synced: Just now</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AI Analytics Dashboard */}
            {fitbitSummaries && fitbitSummaries.length > 0 && (
              <AIAnalyticsDisplay type="wearables" data={fitbitSummaries} />
            )}

          </div>

          {/* Settings & Device Status Sidebar */}
          <div className="w-full lg:w-80 flex-shrink-0 space-y-4">
            
            {/* Connection Info & Settings Card */}
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-5 py-4">
                <CardTitle className="text-sm font-bold text-slate-800">Connection Details</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-5">
                
                {/* Integration status */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Service</span>
                  <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-full font-bold text-[10px] px-2.5 py-0.5 gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Active
                  </Badge>
                </div>

                {/* Synced Hardware Devices list */}
                {fitbitDevices && fitbitDevices.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Synced Hardware</h4>
                    <div className="space-y-2">
                      {fitbitDevices.map((device, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center flex-shrink-0">
                            <Watch className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{device.deviceVersion}</p>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">
                              Sync: {device.lastSyncTime ? new Date(device.lastSyncTime).toLocaleDateString() : 'Never'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Operations buttons */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <Button 
                    onClick={syncFitbitData} 
                    disabled={isSyncing}
                    className="w-full gradient-primary shadow-health py-2.5 rounded-xl font-semibold"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Syncing...' : 'Sync Device Data'}
                  </Button>
                  
                  <Button 
                    variant="outline"
                    onClick={disconnectFitbit}
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 py-2.5 rounded-xl font-semibold transition-colors"
                  >
                    <Unlink className="w-4 h-4 mr-2" />
                    Disconnect Account
                  </Button>
                </div>

              </CardContent>
            </Card>

          </div>

        </div>
      )}
    </div>
  );
}