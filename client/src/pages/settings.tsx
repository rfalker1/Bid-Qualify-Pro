import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import type { Contractor } from "@shared/schema";
import { Settings as SettingsIcon, Save, Crown } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: contractor, isLoading } = useQuery<Contractor>({
    queryKey: ["/api/contractor"],
  });

  const [businessName, setBusinessName] = useState("");

  useEffect(() => {
    if (contractor?.businessName) {
      setBusinessName(contractor.businessName);
    }
  }, [contractor]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/contractor", { businessName });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contractor"] });
      toast({ title: "Settings saved" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const trialEnd = contractor?.trialStartDate
    ? new Date(new Date(contractor.trialStartDate).getTime() + 30 * 24 * 60 * 60 * 1000)
    : null;
  const trialDaysLeft = trialEnd
    ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;
  const isTrialActive = contractor?.plan === "trial" && trialDaysLeft > 0;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>
        <p className="text-muted-foreground text-sm">Manage your account and subscription.</p>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <SettingsIcon className="w-5 h-5 text-muted-foreground" />
          <h2 className="font-semibold">Account</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Name</p>
            <p className="font-medium" data-testid="text-account-name">
              {user?.firstName} {user?.lastName}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Email</p>
            <p className="font-medium" data-testid="text-account-email">{user?.email || "--"}</p>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <Crown className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Subscription</h2>
        </div>
        {isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={isTrialActive ? "default" : "secondary"} className="text-sm" data-testid="text-plan-badge">
                {contractor?.plan === "trial"
                  ? "Free Trial"
                  : contractor?.plan === "solo"
                  ? "Solo - $10/mo"
                  : contractor?.plan === "business"
                  ? "Business - $23/mo"
                  : "Free Trial"}
              </Badge>
              {isTrialActive && (
                <span className="text-sm text-muted-foreground" data-testid="text-trial-days">
                  {trialDaysLeft} days remaining
                </span>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Card className="p-4 space-y-2">
                <p className="font-semibold">Solo</p>
                <p className="text-2xl font-bold">$10<span className="text-sm text-muted-foreground font-normal">/mo</span></p>
                <p className="text-xs text-muted-foreground">For individual contractors</p>
                <Button
                  variant={contractor?.plan === "solo" ? "secondary" : "outline"}
                  size="sm"
                  className="w-full"
                  disabled={contractor?.plan === "solo"}
                  onClick={() => {
                    toast({ title: "Payment integration coming soon", description: "Plan upgrade will be available shortly." });
                  }}
                  data-testid="button-select-solo"
                >
                  {contractor?.plan === "solo" ? "Current Plan" : "Select Solo"}
                </Button>
              </Card>
              <Card className="p-4 space-y-2 border-primary/50">
                <p className="font-semibold">Business</p>
                <p className="text-2xl font-bold">$23<span className="text-sm text-muted-foreground font-normal">/mo</span></p>
                <p className="text-xs text-muted-foreground">For teams, multiple employees</p>
                <Button
                  variant={contractor?.plan === "business" ? "secondary" : "default"}
                  size="sm"
                  className="w-full"
                  disabled={contractor?.plan === "business"}
                  onClick={() => {
                    toast({ title: "Payment integration coming soon", description: "Plan upgrade will be available shortly." });
                  }}
                  data-testid="button-select-business"
                >
                  {contractor?.plan === "business" ? "Current Plan" : "Select Business"}
                </Button>
              </Card>
            </div>
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="font-semibold">Business Information</h2>
        <div className="space-y-2">
          <label className="text-sm font-medium">Business Name</label>
          <Input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Your business name"
            data-testid="input-business-name"
          />
        </div>
        <Button
          onClick={() => updateMutation.mutate()}
          disabled={updateMutation.isPending}
          data-testid="button-save-settings"
        >
          <Save className="w-4 h-4 mr-2" />
          {updateMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </Card>
    </div>
  );
}
