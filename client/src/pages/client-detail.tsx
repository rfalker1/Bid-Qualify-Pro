import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Client, Qualification, JobEstimate, EstimateItem } from "@shared/schema";
import { QUALIFICATION_LABELS, BID_STAGE_LABELS } from "@shared/schema";
import {
  ArrowLeft,
  Save,
  Trash2,
  Plus,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  Image,
  Upload,
  CheckCircle2,
  XCircle,
  Clock,
  ClipboardCheck,
  FileText,
  ThumbsUp,
  ThumbsDown,
  Edit3,
  ChevronRight,
} from "lucide-react";

const qualKeys = Object.keys(QUALIFICATION_LABELS) as Array<keyof typeof QUALIFICATION_LABELS>;

function ScoreBar({ value, max = 10 }: { value: number; max?: number }) {
  const pct = (value / max) * 100;
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden">
      <div
        className="h-full bg-primary rounded-full transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function ClientDetail() {
  const [, params] = useRoute("/clients/:id");
  const [, navigate] = useLocation();
  const clientId = params?.id;
  const { toast } = useToast();
  const [tab, setTab] = useState("info");
  const [showSchedule, setShowSchedule] = useState(false);
  const [bidDate, setBidDate] = useState("");
  const [bidTime, setBidTime] = useState("");

  const { data: client, isLoading: clientLoading } = useQuery<Client>({
    queryKey: ["/api/clients", clientId],
    enabled: !!clientId,
  });

  const { data: qualification, isLoading: qualLoading } = useQuery<Qualification | null>({
    queryKey: ["/api/qualifications", clientId],
    enabled: !!clientId,
  });

  const { data: estimate } = useQuery<JobEstimate | null>({
    queryKey: ["/api/estimates", clientId],
    enabled: !!clientId,
  });

  const [qualValues, setQualValues] = useState<Record<string, number>>(() => {
    const vals: Record<string, number> = {};
    qualKeys.forEach((k) => { vals[k] = 5; });
    return vals;
  });
  const [estimateItems, setEstimateItems] = useState<EstimateItem[]>([]);

  useEffect(() => {
    if (qualification) {
      const vals: Record<string, number> = {};
      qualKeys.forEach((k) => {
        vals[k] = (qualification as any)[k] ?? 5;
      });
      setQualValues(vals);
    }
  }, [qualification]);

  useEffect(() => {
    if (estimate) {
      setEstimateItems((estimate.items as EstimateItem[]) || []);
    }
  }, [estimate]);

  const saveQualMutation = useMutation({
    mutationFn: async () => {
      const body = { clientId, ...qualValues };
      const res = await apiRequest("POST", "/api/qualifications", body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications", clientId] });
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      toast({ title: "Scores saved" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const saveEstimateMutation = useMutation({
    mutationFn: async () => {
      const total = estimateItems.reduce((s, i) => s + (Number(i.price) || 0), 0);
      const body = { clientId, items: estimateItems, totalPrice: total.toFixed(2) };
      const res = await apiRequest("POST", "/api/estimates", body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/estimates", clientId] });
      toast({ title: "Estimate saved" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (files: FileList) => {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("photos", f));
      const res = await fetch(`/api/clients/${clientId}/photos`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId] });
      toast({ title: "Photos uploaded" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/clients/${clientId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client deleted", description: "The client and all their data have been removed." });
      navigate("/clients");
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const bidStageMutation = useMutation({
    mutationFn: async (data: { bidStage: string; scheduledBidDate?: string; scheduledBidTime?: string }) => {
      const res = await apiRequest("PATCH", `/api/clients/${clientId}/bid-stage`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setShowSchedule(false);
      setBidDate("");
      setBidTime("");
      toast({ title: "Bid stage updated" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const estimateTotal = estimateItems.reduce((s, i) => s + (Number(i.price) || 0), 0);

  if (clientLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center">
        <p className="text-muted-foreground">Client not found.</p>
        <Link href="/clients"><Button variant="outline" className="mt-4">Back to Clients</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <Link href="/clients">
          <Button size="icon" variant="ghost" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold truncate" data-testid="text-client-detail-name">{client.name}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {client.contractingType && <Badge variant="secondary">{client.contractingType}</Badge>}
            {qualification && (
              <Badge variant="default">Scored</Badge>
            )}
            <Badge
              variant={
                client.bidStage === "bid_accepted" ? "default" :
                client.bidStage === "bid_denied" || client.bidStage === "bid_rejected" ? "destructive" :
                "secondary"
              }
              data-testid="badge-bid-stage"
            >
              {BID_STAGE_LABELS[client.bidStage || "qualifying"] || "Qualifying"}
            </Badge>
          </div>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="icon" variant="ghost" className="text-destructive" data-testid="button-delete-client">
              <Trash2 className="w-4 h-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Client</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete <strong>{client.name}</strong> and all their data? This includes qualification scores, estimates, and photos. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate()}
                className="bg-destructive text-destructive-foreground"
                data-testid="button-confirm-delete"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card className="p-5 space-y-4">
        <h2 className="font-semibold" data-testid="text-bid-pipeline-title">Bid Pipeline</h2>

        <div className="flex items-center gap-1 flex-wrap" data-testid="bid-stage-tracker">
          {[
            { stage: "qualifying", icon: ClipboardCheck, label: "Qualifying" },
            { stage: "bid_scheduled", icon: Clock, label: "Bid Scheduled" },
            { stage: "site_visit_completed", icon: CheckCircle2, label: "Site Visit Done" },
            { stage: "bid_completed", icon: FileText, label: "Bid Completed" },
            { stage: "bid_accepted", icon: ThumbsUp, label: "Bid Accepted" },
            { stage: "job_completed", icon: CheckCircle2, label: "Job Completed" },
          ].map((step, idx, arr) => {
            const stageOrder = ["qualifying", "bid_scheduled", "site_visit_completed", "bid_completed", "bid_accepted", "job_completed"];
            const currentIdx = stageOrder.indexOf(client.bidStage || "qualifying");
            const stepIdx = stageOrder.indexOf(step.stage);
            const isActive = client.bidStage === step.stage;
            const isDone = stepIdx < currentIdx && client.bidStage !== "bid_denied" && client.bidStage !== "bid_rejected" && client.bidStage !== "bid_needs_edit";
            const isDenied = client.bidStage === "bid_denied";
            const isRejected = client.bidStage === "bid_rejected";
            const needsEdit = client.bidStage === "bid_needs_edit";

            return (
              <div key={step.stage} className="flex items-center gap-1">
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : isDone
                      ? "bg-primary/20 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                  data-testid={`bid-stage-${step.stage}`}
                >
                  <step.icon className="w-3.5 h-3.5" />
                  {step.label}
                </div>
                {idx < arr.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {(client.bidStage === "bid_denied") && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-destructive/10 text-destructive text-sm" data-testid="bid-stage-denied-banner">
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span>Bid request was denied. A notification email was sent to the client.</span>
          </div>
        )}

        {(client.bidStage === "bid_rejected") && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-destructive/10 text-destructive text-sm" data-testid="bid-stage-rejected-banner">
            <ThumbsDown className="w-4 h-4 flex-shrink-0" />
            <span>The client has rejected the bid.</span>
          </div>
        )}

        {(client.bidStage === "bid_needs_edit") && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 text-sm" data-testid="bid-stage-needs-edit-banner">
            <Edit3 className="w-4 h-4 flex-shrink-0" />
            <span>The bid needs to be edited and resent to the client.</span>
          </div>
        )}

        {client.scheduledBidDate && client.bidStage === "bid_scheduled" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="bid-scheduled-info">
            <Calendar className="w-4 h-4" />
            <span>Scheduled: {client.scheduledBidDate}{client.scheduledBidTime ? ` at ${client.scheduledBidTime}` : ""}</span>
          </div>
        )}

        {showSchedule && (
          <div className="space-y-3 p-3 rounded-md border" data-testid="schedule-bid-form">
            <p className="text-sm font-medium">Schedule Bid Visit</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Date</label>
                <Input
                  type="date"
                  value={bidDate}
                  onChange={(e) => setBidDate(e.target.value)}
                  data-testid="input-bid-date"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Time</label>
                <Input
                  type="time"
                  value={bidTime}
                  onChange={(e) => setBidTime(e.target.value)}
                  data-testid="input-bid-time"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  if (!bidDate) {
                    toast({ title: "Date required", description: "Please select a date for the bid visit.", variant: "destructive" });
                    return;
                  }
                  bidStageMutation.mutate({ bidStage: "bid_scheduled", scheduledBidDate: bidDate, scheduledBidTime: bidTime });
                }}
                disabled={bidStageMutation.isPending}
                data-testid="button-confirm-schedule"
              >
                {bidStageMutation.isPending ? "Scheduling..." : "Schedule Bid"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowSchedule(false)} data-testid="button-cancel-schedule">
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {client.bidStage === "qualifying" && (
            <>
              <Button
                size="sm"
                onClick={() => setShowSchedule(true)}
                disabled={showSchedule}
                data-testid="button-schedule-bid"
              >
                <Clock className="w-4 h-4 mr-1" />
                Schedule Bid
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="destructive" data-testid="button-deny-bid">
                    <XCircle className="w-4 h-4 mr-1" />
                    Deny Bid Request
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Deny Bid Request</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to deny this bid request for <strong>{client.name}</strong>? An email will be sent to the client informing them that you have decided not to pursue this opportunity.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-testid="button-cancel-deny">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => bidStageMutation.mutate({ bidStage: "bid_denied" })}
                      className="bg-destructive text-destructive-foreground"
                      data-testid="button-confirm-deny"
                    >
                      {bidStageMutation.isPending ? "Denying..." : "Deny & Send Email"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}

          {client.bidStage === "bid_scheduled" && (
            <Button
              size="sm"
              onClick={() => bidStageMutation.mutate({ bidStage: "site_visit_completed" })}
              disabled={bidStageMutation.isPending}
              data-testid="button-complete-site-visit"
            >
              <CheckCircle2 className="w-4 h-4 mr-1" />
              {bidStageMutation.isPending ? "Updating..." : "Mark Site Visit Completed"}
            </Button>
          )}

          {client.bidStage === "site_visit_completed" && (
            <Button
              size="sm"
              onClick={() => bidStageMutation.mutate({ bidStage: "bid_completed" })}
              disabled={bidStageMutation.isPending}
              data-testid="button-complete-bid"
            >
              <FileText className="w-4 h-4 mr-1" />
              {bidStageMutation.isPending ? "Updating..." : "Mark Bid Completed"}
            </Button>
          )}

          {client.bidStage === "bid_completed" && (
            <>
              <Button
                size="sm"
                onClick={() => bidStageMutation.mutate({ bidStage: "bid_accepted" })}
                disabled={bidStageMutation.isPending}
                data-testid="button-accept-bid"
              >
                <ThumbsUp className="w-4 h-4 mr-1" />
                Bid Accepted
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => bidStageMutation.mutate({ bidStage: "bid_rejected" })}
                disabled={bidStageMutation.isPending}
                data-testid="button-reject-bid"
              >
                <ThumbsDown className="w-4 h-4 mr-1" />
                Bid Denied
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => bidStageMutation.mutate({ bidStage: "bid_needs_edit" })}
                disabled={bidStageMutation.isPending}
                data-testid="button-needs-edit"
              >
                <Edit3 className="w-4 h-4 mr-1" />
                Needs Edit
              </Button>
            </>
          )}

          {client.bidStage === "bid_accepted" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  disabled={bidStageMutation.isPending}
                  data-testid="button-job-completed"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Mark Job Completed
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Complete Job</AlertDialogTitle>
                  <AlertDialogDescription>
                    Mark this job as completed for <strong>{client.name}</strong>? The client will be automatically moved to your archived list.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel data-testid="button-cancel-job-complete">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => bidStageMutation.mutate({ bidStage: "job_completed" })}
                    data-testid="button-confirm-job-complete"
                  >
                    {bidStageMutation.isPending ? "Completing..." : "Complete & Archive"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {client.bidStage === "bid_needs_edit" && (
            <Button
              size="sm"
              onClick={() => bidStageMutation.mutate({ bidStage: "bid_completed" })}
              disabled={bidStageMutation.isPending}
              data-testid="button-resend-bid"
            >
              <FileText className="w-4 h-4 mr-1" />
              {bidStageMutation.isPending ? "Updating..." : "Mark Bid Resent"}
            </Button>
          )}

          {client.bidStage === "job_completed" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-green-500/10 text-green-700 dark:text-green-400 text-sm" data-testid="bid-stage-job-completed-banner">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Job completed. This client has been archived.</span>
            </div>
          )}
        </div>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="info" data-testid="tab-info">Info</TabsTrigger>
          <TabsTrigger value="qualify" data-testid="tab-qualify">Qualify</TabsTrigger>
          <TabsTrigger value="estimate" data-testid="tab-estimate">Estimate</TabsTrigger>
          <TabsTrigger value="photos" data-testid="tab-photos">Photos</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-4 space-y-4">
          <Card className="p-5 space-y-4">
            <h2 className="font-semibold">Client Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {client.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span data-testid="text-detail-email">{client.email}</span>
                </div>
              )}
              {client.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span data-testid="text-detail-phone">{client.phone}</span>
                </div>
              )}
              {client.address && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span data-testid="text-detail-address">{client.address}</span>
                </div>
              )}
              {client.completionDate && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span>Target: {client.completionDate}</span>
                </div>
              )}
              {client.preferredPayment && (
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span>Payment: {client.preferredPayment}</span>
                </div>
              )}
              {client.bidsReceived !== null && client.bidsReceived !== undefined && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Bids received: </span>
                  <span className="font-medium">{client.bidsReceived}</span>
                </div>
              )}
            </div>
            {client.notes && (
              <div className="pt-2 border-t text-sm">
                <p className="text-muted-foreground mb-1">Notes</p>
                <p>{client.notes}</p>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="qualify" className="mt-4 space-y-4">
          <Card className="p-5 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold">Qualification Scores</h2>
            </div>
            <div className="space-y-6">
              {qualKeys.map((key) => (
                <div key={key} className="space-y-2">
                  {key === "noSmoking" ? (
                    <div className="flex items-center justify-between gap-4 py-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <label className="text-sm font-medium cursor-help underline decoration-dotted">Smoking Preference</label>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs text-xs">
                          As the client do you care if the service providers smoke on or close proximity to the Jobsite (not their property such as a vehicle). Can elaborate more in special notes.
                        </TooltipContent>
                      </Tooltip>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{(qualValues[key] ?? 1) >= 6 ? "No Smoking" : "Smoking"}</span>
                        <Switch
                          checked={(qualValues[key] ?? 1) >= 6}
                          onCheckedChange={(checked) =>
                            setQualValues((prev) => ({ ...prev, [key]: checked ? 10 : 1 }))
                          }
                          data-testid="toggle-noSmoking"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        {key === "quality" || key === "completionSpeed" || key === "bidResponseSpeed" || key === "price" || key === "warranty" || key === "politicalAffiliation" || key === "communication" || key === "bidderOnJobsite" || key === "fluentEnglish" || key === "abilityToMonitor" ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <label className="text-sm font-medium cursor-help underline decoration-dotted">{QUALIFICATION_LABELS[key]}</label>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs text-xs">
                              {key === "quality"
                                ? "The degree to which a product or service meets or exceeds customer expectations and conforms to specified requirements, making it fit for its intended purpose."
                                : key === "completionSpeed"
                                ? "The rate at which an action, process, or task is finished, typically measured by the amount of time required to achieve a specific goal. It reflects the efficiency and timeliness of operations in various contexts, such as logistics, business, and daily tasks."
                                : key === "bidResponseSpeed"
                                ? "The duration it takes for a bidder to submit a bid in response after seeing the work in person."
                                : key === "price"
                                ? "Fair market cost for services that are to be provided."
                                : key === "warranty"
                                ? "A legally binding promise or assurance from a company/contractor guaranteeing the quality, character, or performance of a product for a specific period."
                                : key === "politicalAffiliation"
                                ? "The act of wearing clothing/accessories pertaining to political parties or talking about politics on jobsite/while providing service."
                                : key === "communication"
                                ? "Importance of ease of communication with contractor on jobsite and outside of jobsite."
                                : key === "bidderOnJobsite"
                                ? "Importance of the person you met with and supplied the bid to be constantly monitoring the jobsite or consistently working the jobsite."
                                : key === "fluentEnglish"
                                ? "Slider value ranges of how important it is to be able to communicate in English with all people on jobsite/service provider. 1 means it is okay not to be able to communicate in English with anyone on jobsite. 10 means it's very important to be able to communicate with everyone on jobsite/service provider."
                                : "The ability to oversee work. If you are wanting to be involved, constantly double check work, ask questions and be around during the service this would be important to you."}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <label className="text-sm font-medium">{QUALIFICATION_LABELS[key]}</label>
                        )}
                        <span className="text-sm font-bold tabular-nums w-6 text-right" data-testid={`text-qual-${key}`}>
                          {qualValues[key] ?? 5}
                        </span>
                      </div>
                      <Slider
                        min={1}
                        max={10}
                        step={1}
                        value={[qualValues[key] ?? 5]}
                        onValueChange={([v]) =>
                          setQualValues((prev) => ({ ...prev, [key]: v }))
                        }
                        data-testid={`slider-${key}`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">{key === "price" ? "Bargain" : key === "politicalAffiliation" ? "Not Triggered" : key === "completionSpeed" || key === "communication" || key === "bidderOnJobsite" || key === "abilityToMonitor" || key === "bidResponseSpeed" || key === "warranty" || key === "fluentEnglish" ? "Not Important" : "Below Average"}</span>
                        <span className="text-xs text-muted-foreground">{key === "price" ? "Above Market Price" : key === "politicalAffiliation" ? "Triggered" : key === "communication" ? "Very Important" : key === "completionSpeed" || key === "warranty" ? "Important" : key === "bidderOnJobsite" || key === "abilityToMonitor" || key === "bidResponseSpeed" || key === "fluentEnglish" ? "Important" : "Above Average"}</span>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            <Button
              onClick={() => saveQualMutation.mutate()}
              disabled={saveQualMutation.isPending}
              className="w-full"
              data-testid="button-save-qualification"
            >
              <Save className="w-4 h-4 mr-2" />
              {saveQualMutation.isPending ? "Saving..." : "Save Qualification Scores"}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="estimate" className="mt-4 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold">Job Estimate</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEstimateItems([...estimateItems, { description: "", price: 0 }])}
                data-testid="button-add-line-item"
              >
                <Plus className="w-4 h-4 mr-1" /> Add Item
              </Button>
            </div>

            {estimateItems.length === 0 ? (
              <div className="text-center py-8">
                <DollarSign className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No line items yet. Add items to build your estimate.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_120px_40px] gap-2 text-xs font-medium text-muted-foreground px-1">
                  <span>Description</span>
                  <span className="text-right">Price</span>
                  <span />
                </div>
                {estimateItems.map((item, i) => (
                  <div key={i} className="grid grid-cols-[1fr_120px_40px] gap-2 items-center">
                    <Input
                      value={item.description}
                      onChange={(e) => {
                        const updated = [...estimateItems];
                        updated[i] = { ...updated[i], description: e.target.value };
                        setEstimateItems(updated);
                      }}
                      placeholder="Line item description"
                      data-testid={`input-estimate-desc-${i}`}
                    />
                    <Input
                      type="number"
                      min={0}
                      step={0.01}
                      value={item.price || ""}
                      onChange={(e) => {
                        const updated = [...estimateItems];
                        updated[i] = { ...updated[i], price: Number(e.target.value) || 0 };
                        setEstimateItems(updated);
                      }}
                      placeholder="0.00"
                      className="text-right"
                      data-testid={`input-estimate-price-${i}`}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setEstimateItems(estimateItems.filter((_, j) => j !== i))}
                      data-testid={`button-remove-item-${i}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 border-t font-semibold">
                  <span>Total</span>
                  <span className="text-lg" data-testid="text-estimate-total">
                    ${estimateTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}

            <Button
              onClick={() => saveEstimateMutation.mutate()}
              disabled={saveEstimateMutation.isPending}
              className="w-full"
              data-testid="button-save-estimate"
            >
              <Save className="w-4 h-4 mr-2" />
              {saveEstimateMutation.isPending ? "Saving..." : "Save Estimate"}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="photos" className="mt-4 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold">Photos</h2>
              <label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      if (e.target.files.length > 3) {
                        toast({ title: "Max 3 photos", description: "You can upload up to 3 photos.", variant: "destructive" });
                        return;
                      }
                      uploadMutation.mutate(e.target.files);
                    }
                  }}
                  data-testid="input-upload-photos"
                />
                <Button size="sm" variant="outline" asChild>
                  <span className="cursor-pointer">
                    <Upload className="w-4 h-4 mr-1" /> Upload (max 3)
                  </span>
                </Button>
              </label>
            </div>
            {client.photos && client.photos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {client.photos.map((photo, i) => (
                  <div key={i} className="aspect-square rounded-md overflow-hidden bg-muted">
                    <img
                      src={photo}
                      alt={`Client photo ${i + 1}`}
                      className="w-full h-full object-cover"
                      data-testid={`img-photo-${i}`}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Image className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No photos yet. Upload up to 3 photos of the project.</p>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
