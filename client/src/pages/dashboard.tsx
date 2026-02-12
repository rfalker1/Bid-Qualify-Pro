import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Client, Qualification, ClientInvite } from "@shared/schema";
import { BID_STAGE_LABELS } from "@shared/schema";
import {
  Users,
  UserPlus,
  TrendingUp,
  ArrowRight,
  ClipboardCheck,
  Mail,
  Send,
  Clock,
  CheckCircle,
  QrCode,
  Download,
  Copy,
} from "lucide-react";


export default function Dashboard() {
  const { toast } = useToast();
  const [inviteEmail, setInviteEmail] = useState("");

  const { data: clients, isLoading: clientsLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: qualifications, isLoading: qualsLoading } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
  });

  const { data: invites } = useQuery<ClientInvite[]>({
    queryKey: ["/api/invites"],
  });

  const { data: qrData, isLoading: qrLoading } = useQuery<{ qrDataUrl: string; publicUrl: string; token: string }>({
    queryKey: ["/api/contractor/qrcode"],
  });

  const sendInviteMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("POST", "/api/invites", { email });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invites"] });
      setInviteEmail("");
      toast({ title: "Invite sent", description: "The customer will receive an email with a link to fill out their information." });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const totalClients = clients?.length ?? 0;
  const qualifiedClients = qualifications?.length ?? 0;

  const recentClients = clients?.slice(-5).reverse() ?? [];

  const qualMap = new Map<string, Qualification>();
  qualifications?.forEach((q) => qualMap.set(q.clientId, q));

  const recentInvites = invites?.slice(0, 5) ?? [];

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of your client pipeline.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-1">
            <div>
              <p className="text-xs text-muted-foreground">Total Clients</p>
              {clientsLoading ? (
                <Skeleton className="h-8 w-16 mt-1" />
              ) : (
                <p className="text-3xl font-bold" data-testid="text-total-clients">{totalClients}</p>
              )}
            </div>
            <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between gap-1">
            <div>
              <p className="text-xs text-muted-foreground">Qualified</p>
              {qualsLoading ? (
                <Skeleton className="h-8 w-16 mt-1" />
              ) : (
                <p className="text-3xl font-bold" data-testid="text-qualified-clients">{qualifiedClients}</p>
              )}
            </div>
            <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
              <ClipboardCheck className="w-5 h-5 text-primary" />
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between gap-1">
            <div>
              <p className="text-xs text-muted-foreground">Scored</p>
              {qualsLoading ? (
                <Skeleton className="h-8 w-16 mt-1" />
              ) : (
                <p className="text-3xl font-bold" data-testid="text-scored-count">
                  {qualifiedClients}
                </p>
              )}
            </div>
            <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Invite Customer</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Send an email invitation so your customer can fill out their own project details, preferences, and photos.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inviteEmail.trim()) sendInviteMutation.mutate(inviteEmail.trim());
          }}
          className="flex gap-2"
        >
          <Input
            type="email"
            placeholder="customer@email.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
            data-testid="input-invite-email"
          />
          <Button type="submit" disabled={sendInviteMutation.isPending} data-testid="button-send-invite">
            <Send className="w-4 h-4 mr-2" />
            {sendInviteMutation.isPending ? "Sending..." : "Send Invite"}
          </Button>
        </form>

        {recentInvites.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            <p className="text-xs text-muted-foreground font-medium">Recent Invites</p>
            {recentInvites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 text-sm" data-testid={`invite-row-${inv.id}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <span className="truncate">{inv.email}</span>
                </div>
                <Badge variant={inv.status === "completed" ? "default" : "outline"} className="text-xs flex-shrink-0">
                  {inv.status === "completed" ? (
                    <><CheckCircle className="w-3 h-3 mr-1" /> Completed</>
                  ) : (
                    <><Clock className="w-3 h-3 mr-1" /> Pending</>
                  )}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-4" data-testid="card-qr-code">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Your QR Code</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Share this QR code on your website, business cards, or printed materials. When scanned, clients can submit their project details directly to you.
        </p>
        {qrLoading ? (
          <div className="flex justify-center py-4">
            <Skeleton className="h-48 w-48" />
          </div>
        ) : qrData ? (
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="bg-white p-3 rounded-md border">
              <img
                src={qrData.qrDataUrl}
                alt="Your unique QR code"
                className="w-48 h-48"
                data-testid="img-qr-code"
              />
            </div>
            <div className="flex flex-col gap-3 flex-1 min-w-0">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Public intake form link</p>
                <p className="text-sm font-mono truncate" data-testid="text-public-url">{qrData.publicUrl}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="button-copy-link"
                  onClick={() => {
                    navigator.clipboard.writeText(qrData.publicUrl);
                    toast({ title: "Link copied", description: "Public form link copied to clipboard." });
                  }}
                >
                  <Copy className="w-4 h-4 mr-2" /> Copy Link
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="button-download-qr"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = qrData.qrDataUrl;
                    a.download = "bidqualifypro-qrcode.png";
                    a.click();
                  }}
                >
                  <Download className="w-4 h-4 mr-2" /> Download QR
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Recent Clients</h2>
        <Link href="/clients/new">
          <Button size="sm" data-testid="button-add-client">
            <UserPlus className="w-4 h-4 mr-2" /> Add Client
          </Button>
        </Link>
      </div>

      {clientsLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : recentClients.length === 0 ? (
        <Card className="p-8 text-center">
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium mb-1">No clients yet</p>
          <p className="text-sm text-muted-foreground mb-4">
            Add your first client to start qualifying leads.
          </p>
          <Link href="/clients/new">
            <Button data-testid="button-add-first-client">
              <UserPlus className="w-4 h-4 mr-2" /> Add First Client
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {recentClients.map((client) => {
            const qual = qualMap.get(client.id);
            return (
              <Link key={client.id} href={`/clients/${client.id}`}>
                <Card
                  className={`p-4 hover-elevate cursor-pointer ${
                    client.bidStage === "bid_accepted"
                      ? "border-green-500 dark:border-green-400 bg-green-50 dark:bg-green-950/30"
                      : client.bidStage === "bid_denied" || client.bidStage === "bid_rejected"
                      ? "border-red-500 dark:border-red-400 bg-red-50 dark:bg-red-950/30"
                      : ""
                  }`}
                  data-testid={`card-client-${client.id}`}
                >
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" data-testid={`text-client-name-${client.id}`}>{client.name}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {client.contractingType && (
                          <Badge variant="secondary" className="text-xs">{client.contractingType}</Badge>
                        )}
                        {client.email && (
                          <span className="text-xs text-muted-foreground">{client.email}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <Badge
                        variant={
                          client.bidStage === "bid_accepted" ? "default" :
                          client.bidStage === "bid_denied" || client.bidStage === "bid_rejected" ? "destructive" :
                          "secondary"
                        }
                        className="text-xs"
                        data-testid={`badge-bid-stage-${client.id}`}
                      >
                        {BID_STAGE_LABELS[client.bidStage || "qualifying"] || "Qualifying"}
                      </Badge>
                      {qual ? (
                        <Badge variant="default" data-testid={`text-score-${client.id}`}>Scored</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Not scored</span>
                      )}
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {recentClients.length > 0 && (
        <div className="text-center">
          <Link href="/clients">
            <Button variant="outline" size="sm" data-testid="button-view-all-clients">
              View All Clients <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
