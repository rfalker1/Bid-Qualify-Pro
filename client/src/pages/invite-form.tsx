import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CONTRACTING_TYPES, PAYMENT_METHODS, QUALIFICATION_LABELS } from "@shared/schema";
import logoPath from "@assets/Bidqualifypro_icon_1770833367281.png";
import { Send, CheckCircle, Upload, User, ClipboardCheck, Image } from "lucide-react";

const qualKeys = Object.keys(QUALIFICATION_LABELS) as Array<keyof typeof QUALIFICATION_LABELS>;

const inviteFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().optional(),
  email: z.string().min(1, "Email is required").email("Invalid email"),
  phone: z.string().min(1, "Phone number is required"),
  bidsReceived: z.coerce.number().min(0).optional(),
  completionDate: z.string().optional(),
  contractingType: z.string().optional(),
  preferredPayment: z.string().optional(),
  notes: z.string().optional(),
});

type InviteFormValues = z.infer<typeof inviteFormSchema>;

export default function InviteForm() {
  const [, params] = useRoute("/invite/:token");
  const token = params?.token;
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [tab, setTab] = useState("info");
  const [qualValues, setQualValues] = useState<Record<string, number>>(() => {
    const vals: Record<string, number> = {};
    qualKeys.forEach((k) => { vals[k] = 5; });
    return vals;
  });

  const { data: inviteInfo, isLoading, error } = useQuery<{ contractorId: string; email: string; status: string }>({
    queryKey: ["/api/invite", token],
    enabled: !!token,
  });

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteFormSchema),
    defaultValues: {
      name: "",
      address: "",
      email: inviteInfo?.email || "",
      phone: "",
      bidsReceived: undefined,
      completionDate: "",
      contractingType: "",
      preferredPayment: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (inviteInfo?.email) {
      form.setValue("email", inviteInfo.email);
    }
  }, [inviteInfo?.email]);

  const submitMutation = useMutation({
    mutationFn: async (data: InviteFormValues) => {
      const formData = new FormData();

      const payload = {
        ...data,
        qualifications: qualValues,
      };

      formData.append("data", JSON.stringify(payload));

      if (selectedFiles) {
        Array.from(selectedFiles).slice(0, 3).forEach((f) => formData.append("photos", f));
      }

      const res = await fetch(`/api/invite/${token}/submit`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Submission failed" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error || !inviteInfo || inviteInfo.status === "completed") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <p className="font-semibold mb-2">
            {inviteInfo?.status === "completed" ? "Already Submitted" : "Invite Unavailable"}
          </p>
          <p className="text-sm text-muted-foreground">
            {inviteInfo?.status === "completed"
              ? "You have already submitted your project information. Thank you!"
              : "This invite link is no longer active or does not exist."}
          </p>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="p-8 text-center max-w-md">
          <CheckCircle className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Thank You!</h2>
          <p className="text-sm text-muted-foreground">
            Your project information, preferences, and photos have been submitted. The contractor will review your details and get back to you.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <img src={logoPath} alt="BidQualify Pro" className="h-10 mx-auto" />
          <h1 className="text-2xl font-bold" data-testid="text-invite-form-title">Project Information</h1>
          <p className="text-sm text-muted-foreground">
            Fill out the sections below to share your project details, preferences, and photos.
          </p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="info" data-testid="tab-invite-info">
              <User className="w-4 h-4 mr-1.5" /> Info
            </TabsTrigger>
            <TabsTrigger value="qualify" data-testid="tab-invite-qualify">
              <ClipboardCheck className="w-4 h-4 mr-1.5" /> Qualify
            </TabsTrigger>
            <TabsTrigger value="photos" data-testid="tab-invite-photos">
              <Image className="w-4 h-4 mr-1.5" /> Photos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="mt-4">
            <Card className="p-6">
              <Form {...form}>
                <div className="space-y-5">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Full name" {...field} data-testid="input-invite-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="email@example.com" {...field} data-testid="input-invite-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone *</FormLabel>
                          <FormControl>
                            <Input placeholder="(555) 123-4567" {...field} data-testid="input-invite-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Address</FormLabel>
                        <FormControl>
                          <Input placeholder="123 Main St, City, State" {...field} data-testid="input-invite-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="contractingType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type of Work</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-invite-type">
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CONTRACTING_TYPES.map((t) => (
                                <SelectItem key={t} value={t}>{t}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="preferredPayment"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred Payment</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-invite-payment">
                                <SelectValue placeholder="Select method" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PAYMENT_METHODS.map((m) => (
                                <SelectItem key={m} value={m}>{m}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="bidsReceived"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bids Already Received</FormLabel>
                          <FormControl>
                            <Input type="number" min={0} placeholder="0" {...field} data-testid="input-invite-bids" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="completionDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Completion Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-invite-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe your project..." {...field} data-testid="input-invite-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end">
                    <Button type="button" onClick={() => setTab("qualify")} data-testid="button-invite-next-qualify">
                      Next: Preferences
                    </Button>
                  </div>
                </div>
              </Form>
            </Card>
          </TabsContent>

          <TabsContent value="qualify" className="mt-4">
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="font-semibold mb-1">Your Preferences</h2>
                <p className="text-sm text-muted-foreground">
                  Rate the following criteria on a scale of 1-10 based on your priorities.
                </p>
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
                            data-testid="toggle-invite-noSmoking"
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
                          <span className="text-sm font-bold tabular-nums w-6 text-right" data-testid={`text-invite-qual-${key}`}>
                            {qualValues[key] ?? 5}
                          </span>
                        </div>
                        <Slider
                          min={1}
                          max={10}
                          step={1}
                          value={[qualValues[key] ?? 5]}
                          onValueChange={([v]) => setQualValues((prev) => ({ ...prev, [key]: v }))}
                          data-testid={`slider-invite-${key}`}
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

              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setTab("info")} data-testid="button-invite-back-info">
                  Back
                </Button>
                <Button type="button" onClick={() => setTab("photos")} data-testid="button-invite-next-photos">
                  Next: Photos
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="photos" className="mt-4">
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="font-semibold mb-1">Project Photos</h2>
                <p className="text-sm text-muted-foreground">
                  Upload up to 3 photos of your project site or any relevant materials.
                </p>
              </div>

              <label className="flex items-center justify-center gap-2 border-2 border-dashed rounded-md p-8 cursor-pointer text-sm text-muted-foreground">
                <Upload className="w-5 h-5" />
                <span>{selectedFiles ? `${selectedFiles.length} file(s) selected` : "Click to upload photos"}</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setSelectedFiles(e.target.files)}
                  data-testid="input-invite-photos"
                />
              </label>

              {selectedFiles && selectedFiles.length > 3 && (
                <p className="text-sm text-destructive">Only the first 3 photos will be uploaded.</p>
              )}

              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setTab("qualify")} data-testid="button-invite-back-qualify">
                  Back
                </Button>
                <Button
                  onClick={() => form.handleSubmit((data) => submitMutation.mutate(data))()}
                  disabled={submitMutation.isPending}
                  data-testid="button-invite-submit"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitMutation.isPending ? "Submitting..." : "Submit All Information"}
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        <p className="text-center text-xs text-muted-foreground">
          Powered by BidQualify Pro
        </p>
      </div>
    </div>
  );
}
