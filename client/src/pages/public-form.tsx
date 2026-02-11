import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { CONTRACTING_TYPES, PAYMENT_METHODS } from "@shared/schema";
import logoPath from "@assets/Bidqualifypro_icon_1770833367281.png";
import { Send, CheckCircle, Upload } from "lucide-react";

const publicFormSchema = z.object({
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

type PublicFormValues = z.infer<typeof publicFormSchema>;

export default function PublicForm() {
  const [, params] = useRoute("/form/:token");
  const token = params?.token;
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);

  const { data: linkInfo, isLoading, error } = useQuery<{ contractorId: string; active: boolean }>({
    queryKey: ["/api/public/link", token],
    enabled: !!token,
  });

  const form = useForm<PublicFormValues>({
    resolver: zodResolver(publicFormSchema),
    defaultValues: {
      name: "",
      address: "",
      email: "",
      phone: "",
      bidsReceived: undefined,
      completionDate: "",
      contractingType: "",
      preferredPayment: "",
      notes: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: PublicFormValues) => {
      const res = await fetch(`/api/public/submit/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Submission failed");
      const client = await res.json();

      if (selectedFiles && selectedFiles.length > 0) {
        const formData = new FormData();
        Array.from(selectedFiles).slice(0, 3).forEach((f) => formData.append("photos", f));
        await fetch(`/api/public/photos/${client.id}/${token}`, {
          method: "POST",
          body: formData,
        });
      }

      return client;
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

  if (error || !linkInfo?.active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <p className="font-semibold mb-2">Link Unavailable</p>
          <p className="text-sm text-muted-foreground">This form link is no longer active or does not exist.</p>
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
            Your project information has been submitted. The contractor will review your details and get back to you.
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
          <h1 className="text-2xl font-bold" data-testid="text-public-form-title">Project Information</h1>
          <p className="text-sm text-muted-foreground">
            Fill out this form to share your project details with the contractor.
          </p>
        </div>

        <Card className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => submitMutation.mutate(data))} className="space-y-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Full name" {...field} data-testid="input-public-name" />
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
                        <Input type="email" placeholder="email@example.com" {...field} data-testid="input-public-email" />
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
                        <Input placeholder="(555) 123-4567" {...field} data-testid="input-public-phone" />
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
                      <Input placeholder="123 Main St, City, State" {...field} data-testid="input-public-address" />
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
                          <SelectTrigger data-testid="select-public-type">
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
                          <SelectTrigger data-testid="select-public-payment">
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
                        <Input type="number" min={0} placeholder="0" {...field} data-testid="input-public-bids" />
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
                        <Input type="date" {...field} data-testid="input-public-date" />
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
                      <Textarea placeholder="Describe your project..." {...field} data-testid="input-public-notes" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div>
                <label className="text-sm font-medium">Photos (up to 3)</label>
                <div className="mt-2">
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed rounded-md p-6 cursor-pointer text-sm text-muted-foreground">
                    <Upload className="w-5 h-5" />
                    <span>{selectedFiles ? `${selectedFiles.length} file(s) selected` : "Click to upload photos"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setSelectedFiles(e.target.files)}
                      data-testid="input-public-photos"
                    />
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={submitMutation.isPending}
                data-testid="button-submit-public"
              >
                <Send className="w-4 h-4 mr-2" />
                {submitMutation.isPending ? "Submitting..." : "Submit Project Info"}
              </Button>
            </form>
          </Form>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Powered by BidQualify Pro
        </p>
      </div>
    </div>
  );
}
