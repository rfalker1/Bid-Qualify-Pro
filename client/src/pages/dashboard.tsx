import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import type { Client, Qualification } from "@shared/schema";
import {
  Users,
  UserPlus,
  TrendingUp,
  ArrowRight,
  ClipboardCheck,
} from "lucide-react";

function getScoreColor(score: number, max: number) {
  const pct = score / max;
  if (pct >= 0.7) return "text-green-600 dark:text-green-400";
  if (pct >= 0.4) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

export default function Dashboard() {
  const { data: clients, isLoading: clientsLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: qualifications, isLoading: qualsLoading } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
  });

  const totalClients = clients?.length ?? 0;
  const qualifiedClients = qualifications?.length ?? 0;
  const avgScore =
    qualifications && qualifications.length > 0
      ? Math.round(
          qualifications.reduce((s, q) => s + (q.totalScore ?? 0), 0) /
            qualifications.length
        )
      : 0;

  const recentClients = clients?.slice(-5).reverse() ?? [];

  const qualMap = new Map<string, Qualification>();
  qualifications?.forEach((q) => qualMap.set(q.clientId, q));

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
              <p className="text-xs text-muted-foreground">Avg Score</p>
              {qualsLoading ? (
                <Skeleton className="h-8 w-16 mt-1" />
              ) : (
                <p className={`text-3xl font-bold ${avgScore > 0 ? getScoreColor(avgScore, 110) : ""}`} data-testid="text-avg-score">
                  {avgScore > 0 ? `${avgScore}/110` : "--"}
                </p>
              )}
            </div>
            <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
          </div>
        </Card>
      </div>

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
                <Card className="p-4 hover-elevate cursor-pointer" data-testid={`card-client-${client.id}`}>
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
                      {qual ? (
                        <span className={`font-bold ${getScoreColor(qual.totalScore ?? 0, 110)}`} data-testid={`text-score-${client.id}`}>
                          {qual.totalScore}/110
                        </span>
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
