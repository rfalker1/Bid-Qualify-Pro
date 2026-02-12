import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import type { Client } from "@shared/schema";
import { BID_STAGE_LABELS } from "@shared/schema";
import { Archive, RotateCcw, Trash2 } from "lucide-react";

export default function ArchivedClients() {
  const { toast } = useToast();

  const { data: archivedClients, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients/archived/list"],
  });

  const unarchiveMutation = useMutation({
    mutationFn: async (clientId: string) => {
      const res = await apiRequest("PATCH", `/api/clients/${clientId}/unarchive`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients/archived/list"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client restored", description: "Client has been moved back to your active clients." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to restore client.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (clientId: string) => {
      const res = await apiRequest("DELETE", `/api/clients/${clientId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients/archived/list"] });
      toast({ title: "Client deleted", description: "Archived client has been permanently deleted." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete client.", variant: "destructive" });
    },
  });

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Archive className="w-5 h-5 text-muted-foreground" />
        <h1 className="text-xl font-semibold" data-testid="text-archived-title">Archived Clients</h1>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : !archivedClients?.length ? (
        <Card className="p-8 text-center">
          <Archive className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground" data-testid="text-no-archived">No archived clients yet.</p>
          <p className="text-sm text-muted-foreground mt-1">Clients are archived automatically when their job is marked as completed.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {archivedClients.map((client) => (
            <Card
              key={client.id}
              className="p-4 border-green-500 dark:border-green-400 bg-green-50 dark:bg-green-950/30"
              data-testid={`card-archived-client-${client.id}`}
            >
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <Link href={`/clients/${client.id}`} className="flex-1 min-w-0 hover-elevate cursor-pointer">
                  <p className="font-medium truncate" data-testid={`text-archived-name-${client.id}`}>{client.name}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {client.contractingType && (
                      <Badge variant="secondary" className="text-xs">{client.contractingType}</Badge>
                    )}
                    {client.email && (
                      <span className="text-xs text-muted-foreground">{client.email}</span>
                    )}
                    {client.phone && (
                      <span className="text-xs text-muted-foreground">{client.phone}</span>
                    )}
                  </div>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant="default" className="text-xs" data-testid={`badge-archived-stage-${client.id}`}>
                    {BID_STAGE_LABELS[client.bidStage || "job_completed"] || "Job Completed"}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => unarchiveMutation.mutate(client.id)}
                    disabled={unarchiveMutation.isPending}
                    data-testid={`button-unarchive-${client.id}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        data-testid={`button-delete-archived-${client.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Archived Client</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to permanently delete <strong>{client.name}</strong>? This action cannot be undone and will remove all associated data.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel data-testid="button-cancel-delete-archived">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(client.id)}
                          className="bg-destructive text-destructive-foreground"
                          data-testid="button-confirm-delete-archived"
                        >
                          Delete Permanently
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
