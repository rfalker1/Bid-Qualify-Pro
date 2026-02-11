import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicLink } from "@shared/schema";
import { Link2, Plus, Copy, Trash2, ExternalLink } from "lucide-react";

export default function LinksPage() {
  const { toast } = useToast();

  const { data: links, isLoading } = useQuery<PublicLink[]>({
    queryKey: ["/api/links"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/links");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/links"] });
      toast({ title: "Link created" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/links/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/links"] });
      toast({ title: "Link deleted" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/form/${token}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Copied!", description: "Link copied to clipboard." });
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-links-title">Public Links</h1>
          <p className="text-muted-foreground text-sm">
            Share these links with potential clients so they can submit project info directly.
          </p>
        </div>
        <Button
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
          data-testid="button-create-link"
        >
          <Plus className="w-4 h-4 mr-2" /> Create Link
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : !links || links.length === 0 ? (
        <Card className="p-8 text-center">
          <Link2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium mb-1">No public links yet</p>
          <p className="text-sm text-muted-foreground mb-4">
            Create a link to share with potential clients.
          </p>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            data-testid="button-create-first-link"
          >
            <Plus className="w-4 h-4 mr-2" /> Create First Link
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {links.map((link) => (
            <Card key={link.id} className="p-4" data-testid={`card-link-${link.id}`}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Link2 className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <code className="text-xs bg-muted px-2 py-1 rounded truncate block">
                      {window.location.origin}/form/{link.token}
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={link.active ? "default" : "secondary"} className="text-xs">
                      {link.active ? "Active" : "Inactive"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Created {link.createdAt ? new Date(link.createdAt).toLocaleDateString() : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => copyLink(link.token)}
                    data-testid={`button-copy-link-${link.id}`}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <a
                    href={`/form/${link.token}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="icon" variant="ghost" data-testid={`button-open-link-${link.id}`}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </a>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(link.id)}
                    data-testid={`button-delete-link-${link.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
