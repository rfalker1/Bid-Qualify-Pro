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
import type { Client } from "@shared/schema";
import { BID_STAGE_LABELS } from "@shared/schema";
import { Users, UserPlus, Search, ArrowRight, Trash2 } from "lucide-react";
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


export default function ClientsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const { data: clients, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client deleted", description: "The client has been removed." });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const filtered = clients?.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.contractingType?.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-clients-title">Clients</h1>
          <p className="text-muted-foreground text-sm">Manage and qualify your leads.</p>
        </div>
        <Link href="/clients/new">
          <Button data-testid="button-add-client-top">
            <UserPlus className="w-4 h-4 mr-2" /> Add Client
          </Button>
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search clients..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-clients"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium mb-1">
            {search ? "No matching clients" : "No clients yet"}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            {search
              ? "Try a different search term."
              : "Add your first client to get started."}
          </p>
          {!search && (
            <Link href="/clients/new">
              <Button data-testid="button-add-first-client">
                <UserPlus className="w-4 h-4 mr-2" /> Add Client
              </Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((client) => (
              <Card
                key={client.id}
                className={`p-4 ${
                  client.bidStage === "bid_accepted" || client.bidStage === "job_completed"
                    ? "border-green-500 dark:border-green-400 bg-green-50 dark:bg-green-950/30"
                    : client.bidStage === "bid_denied" || client.bidStage === "bid_rejected"
                    ? "border-red-500 dark:border-red-400 bg-red-50 dark:bg-red-950/30"
                    : ""
                }`}
                data-testid={`card-client-${client.id}`}
              >
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <Link href={`/clients/${client.id}`} className="flex-1 min-w-0 hover-elevate cursor-pointer">
                    <p className="font-medium truncate">{client.name}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {client.contractingType && (
                        <Badge variant="secondary" className="text-xs">
                          {client.contractingType}
                        </Badge>
                      )}
                      {client.phone && (
                        <span className="text-xs text-muted-foreground">{client.phone}</span>
                      )}
                      {client.email && (
                        <span className="text-xs text-muted-foreground">{client.email}</span>
                      )}
                    </div>
                  </Link>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <Badge
                      variant={
                        client.bidStage === "bid_accepted" || client.bidStage === "job_completed" ? "default" :
                        client.bidStage === "bid_denied" || client.bidStage === "bid_rejected" ? "destructive" :
                        "secondary"
                      }
                      className="text-xs"
                      data-testid={`badge-bid-stage-${client.id}`}
                    >
                      {BID_STAGE_LABELS[client.bidStage || "qualifying"] || "Qualifying"}
                    </Badge>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          data-testid={`button-delete-client-${client.id}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Client</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete <strong>{client.name}</strong>? This will permanently remove all their data including qualifications and estimates.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteClientMutation.mutate(client.id)}
                            data-testid={`button-confirm-delete-${client.id}`}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Link href={`/clients/${client.id}`}>
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    </Link>
                  </div>
                </div>
              </Card>
          ))}
        </div>
      )}
    </div>
  );
}
