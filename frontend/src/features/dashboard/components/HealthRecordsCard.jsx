// features/dashboard/components/HealthRecordsCard.jsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import { FileText, Calendar, ArrowRight } from "lucide-react";

export default function HealthRecordsCard({ recentRecords, onViewAll }) {
  
  // Helper for Badge Styles based on your image
  const getStatusStyle = (status) => {
    switch(status.toLowerCase()) {
      case 'normal': return "bg-green-100 text-green-700 hover:bg-green-200 border-0";
      case 'completed': return "bg-blue-100 text-blue-700 hover:bg-blue-200 border-0";
      case 'pending': return "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-0";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  return (
    <Card className="shadow-card h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileText className="w-5 h-5 text-orange-500" />
          Health Records
        </CardTitle>
        <CardDescription>Recent documents & reports</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-4">
        {recentRecords.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground py-8">
            <p>No recent records</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentRecords.map((record) => (
              <div key={record.id} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Icon Circle - Orange for documents */}
                  <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  
                  {/* Text Info */}
                  <div>
                    <p className="font-semibold text-slate-900">{record.title}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {record.date}
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <Badge className={`${getStatusStyle(record.status)} font-medium`}>
                  {record.status}
                </Badge>
              </div>
            ))}
          </div>
        )}

        {/* Footer Link */}
        <div className="mt-auto pt-4 text-center sm:text-right">
            <Button 
                variant="link" 
                className="p-0 h-auto text-slate-800 font-semibold hover:text-orange-600 hover:no-underline"
                onClick={onViewAll}
            >
                View All Records 
                <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}