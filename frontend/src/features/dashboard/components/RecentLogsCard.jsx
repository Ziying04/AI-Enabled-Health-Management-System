// features/dashboard/components/RecentLogsCard.jsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import { Activity, Pill, ArrowRight } from "lucide-react";

export default function RecentLogsCard({ recentLogs, onViewAll }) {
  return (
    <Card className="shadow-card h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="w-5 h-5 text-green-600" />
          Recent Logs
        </CardTitle>
        <CardDescription>Manual habit & medication logs</CardDescription>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col gap-4">
        {recentLogs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground py-8">
            <p>No recent logs</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentLogs.map((log) => {
              const isMedication = log.type === 'medication';
              return (
                <div key={log.id} className="flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    {/* Icon Circle */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isMedication 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-blue-100 text-blue-600'
                    }`}>
                      {isMedication ? <Pill className="w-5 h-5" /> : <Activity className="w-5 h-5" />}
                    </div>
                    
                    {/* Text Info */}
                    <div>
                      <p className="font-semibold text-slate-900">{log.habit}</p>
                      <p className="text-xs text-muted-foreground">{log.time}</p>
                    </div>
                  </div>

                  {/* Value Pill */}
                  <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 font-normal">
                    {log.value} {log.unit}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Link */}
        <div className="mt-auto pt-4 text-center sm:text-right">
            <Button 
                variant="link" 
                className="p-0 h-auto text-slate-800 font-semibold hover:text-green-600 hover:no-underline"
                onClick={onViewAll}
            >
                View All Logs 
                <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}