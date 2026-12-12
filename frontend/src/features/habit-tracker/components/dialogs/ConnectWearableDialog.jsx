// features/habit-tracker/components/dialogs/ConnectWearableDialog.jsx
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Watch, Link2, Unlink } from "lucide-react";
import { getDeviceIcon } from "../../constants";

export default function ConnectWearableDialog({ open, onOpenChange, devices, onToggleConnection }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Watch className="w-5 h-5" />
            Manage Wearable Devices
          </DialogTitle>
          <DialogDescription>Connect your smartwatch or fitness tracker to sync health data</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid gap-3">
            {devices.map(device => (
              <div 
                key={device.id}
                className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                  device.connected ? 'bg-primary/5 border-primary/30' : 'hover:bg-muted/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${
                    device.connected ? 'bg-primary/20' : 'bg-muted'
                  }`}>
                    {getDeviceIcon(device.type)}
                  </div>
                  <div>
                    <p className="font-medium">{device.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {device.connected ? (
                        <span className="text-green-600 flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-green-500" />
                          Connected
                        </span>
                      ) : 'Not connected'}
                    </p>
                  </div>
                </div>
                <Button
                  variant={device.connected ? "outline" : "default"}
                  size="sm"
                  onClick={() => onToggleConnection(device.id)}
                  className={!device.connected ? "gradient-primary shadow-health" : ""}
                >
                  {device.connected ? (
                    <>
                      <Unlink className="w-4 h-4 mr-1" />
                      Disconnect
                    </>
                  ) : (
                    <>
                      <Link2 className="w-4 h-4 mr-1" />
                      Connect
                    </>
                  )}
                </Button>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Connected devices will sync health metrics. This data is view-only and can be used for AI health insights.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}