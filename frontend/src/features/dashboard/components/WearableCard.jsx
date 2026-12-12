// features/dashboard/components/WearableCard.jsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { 
  Watch, Clock, Footprints, Heart, Flame, Moon, Activity, ArrowRight 
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function WearableCard({ wearableData, isConnected, isLoading, lastSynced, onManageWearables }) {
  const getTimeAgo = () => {
    if (!lastSynced) return "Never";
    return formatDistanceToNow(new Date(lastSynced), { addSuffix: true });
  };

  if (isLoading) {
    return (
      <Card className="shadow-card h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Watch className="w-5 h-5 text-blue-600" />
            Wearable Data
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center text-muted-foreground">
            <Activity className="w-8 h-8 mx-auto mb-2 animate-pulse" />
            <p>Loading...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isConnected || !wearableData) {
    return (
      <Card className="shadow-card h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Watch className="w-5 h-5 text-blue-600" />
            Wearable Data
          </CardTitle>
          <CardDescription>No device connected</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Watch className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
          <Button onClick={onManageWearables} variant="outline">
            Connect Device
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card h-full flex flex-col">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Watch className="w-5 h-5 text-blue-600" />
          Wearable Data
        </CardTitle>
        <CardDescription className="flex items-center gap-1 text-xs">
          <Clock className="w-3 h-3" />
          Last synced: {getTimeAgo()}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6 flex-1">
        {/* 2x2 Grid for Main Metrics */}
        <div className="grid grid-cols-2 gap-y-6 gap-x-4">
          
          {/* Steps */}
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-muted-foreground">
                <Footprints className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Steps</span>
             </div>
             <p className="text-2xl font-bold text-slate-900">
                {wearableData.steps?.toLocaleString() || 0}
             </p>
          </div>

          {/* Heart Rate */}
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-muted-foreground">
                <Heart className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Heart Rate</span>
             </div>
             <p className="text-2xl font-bold text-slate-900">
                {wearableData.heartRate || "--"} <span className="text-sm font-normal text-muted-foreground">bpm</span>
             </p>
          </div>

          {/* Calories */}
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-muted-foreground">
                <Flame className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Calories</span>
             </div>
             <p className="text-2xl font-bold text-slate-900">
                {wearableData.calories?.toLocaleString() || 0}
             </p>
          </div>

          {/* Sleep */}
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-muted-foreground">
                <Moon className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Sleep</span>
             </div>
             <p className="text-2xl font-bold text-slate-900">
                {wearableData.sleepHours || "--"} <span className="text-sm font-normal text-muted-foreground">hrs</span>
             </p>
          </div>
        </div>

        {/* Active Minutes - Highlight Box */}
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 flex flex-col gap-1">
           <div className="flex items-center gap-2 text-blue-600">
              <Activity className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase">Active Minutes</span>
           </div>
           <p className="text-2xl font-bold text-blue-700">
              {wearableData.activeMinutes || 0} <span className="text-lg font-normal">min</span>
           </p>
        </div>

        {/* Footer Link */}
        <div className="pt-2 text-right">
            <Button 
                variant="link" 
                className="p-0 h-auto text-slate-800 font-semibold hover:text-blue-600 hover:no-underline"
                onClick={onManageWearables}
            >
                Manage Wearables 
                <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}