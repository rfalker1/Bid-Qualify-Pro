import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import logoPath from "@assets/Bidqualifypro_icon_1770833367281.png";
import {
  ClipboardCheck,
  Users,
  BarChart3,
  Shield,
  Zap,
  ArrowRight,
  Check,
  Star,
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <img src={logoPath} alt="BidQualify Pro" className="h-8 w-auto" />
            <span className="font-semibold text-lg hidden sm:inline" data-testid="text-brand-name">
              BidQualify Pro
            </span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
            <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">How It Works</a>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login">Get Started</Button>
          </a>
        </div>
      </nav>

      <section className="pt-28 pb-20 px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Badge variant="secondary" className="text-xs">
              <Zap className="w-3 h-3 mr-1" /> 30-Day Free Trial
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight font-serif">
              Qualify Every Bid.{" "}
              <span className="text-primary">Win Smarter.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
              Stop wasting time on bad-fit clients. BidQualify Pro helps contractors
              score and prioritize leads based on what really matters -- so you bid
              on the jobs worth winning.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a href="/api/login">
                <Button size="lg" data-testid="button-hero-cta">
                  Start Free Trial <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
              <a href="#how-it-works">
                <Button variant="outline" size="lg" data-testid="button-learn-more">
                  Learn More
                </Button>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Check className="w-4 h-4 text-primary" /> No credit card required</span>
              <span className="flex items-center gap-1"><Check className="w-4 h-4 text-primary" /> Cancel anytime</span>
            </div>
          </div>
          <div className="hidden lg:flex justify-center">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-br from-primary/20 via-transparent to-primary/10 rounded-2xl blur-xl" />
              <Card className="relative p-6 space-y-4 w-80">
                <div className="flex items-center gap-3 pb-2 border-b">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Star className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Client Score</p>
                    <p className="text-xs text-muted-foreground">John D. - Roofing</p>
                  </div>
                  <Badge className="ml-auto">87/110</Badge>
                </div>
                {[
                  { label: "Quality", value: 9 },
                  { label: "Price", value: 7 },
                  { label: "Communication", value: 8 },
                  { label: "Completion Speed", value: 6 },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className="font-semibold">{item.value}/10</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${item.value * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-6 bg-card/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold font-serif mb-3">Everything You Need to Qualify Bids</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Built specifically for contractors who want to focus on the jobs that matter most.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: ClipboardCheck,
                title: "Smart Scoring",
                desc: "Rate potential clients across 11 criteria from quality to communication. Instantly see if a job is worth pursuing.",
              },
              {
                icon: Users,
                title: "Client Intake Forms",
                desc: "Collect client info, project details, photos, and payment preferences through shareable forms or manual entry.",
              },
              {
                icon: BarChart3,
                title: "Job Estimates",
                desc: "Build line-item estimates with descriptions and pricing. Generate professional breakdowns for every project.",
              },
              {
                icon: Shield,
                title: "Team Access",
                desc: "Business plans let your team submit qualification data so everyone can evaluate leads together.",
              },
              {
                icon: Zap,
                title: "Public Links",
                desc: "Share a link with potential clients so they can submit their own project details and photos directly.",
              },
              {
                icon: Star,
                title: "All Data, Anytime",
                desc: "Access all client data, scores, and estimates from anywhere. Never lose track of a lead again.",
              },
            ].map((f) => (
              <Card key={f.title} className="p-6 space-y-3">
                <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold font-serif mb-3">How It Works</h2>
            <p className="text-muted-foreground">Three simple steps to smarter bidding.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "1", title: "Add Client Info", desc: "Enter client details or share a public form link for them to fill out." },
              { step: "2", title: "Score the Lead", desc: "Use the 11 qualification sliders to rate what the client values most." },
              { step: "3", title: "Decide & Estimate", desc: "See the score, decide if it's worth pursuing, and build your estimate." },
            ].map((s) => (
              <div key={s.step} className="text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg mx-auto">
                  {s.step}
                </div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 px-6 bg-card/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold font-serif mb-3">Simple, Transparent Pricing</h2>
            <p className="text-muted-foreground">Start with a 30-day free trial. No credit card required.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <Card className="p-6 space-y-4">
              <div>
                <h3 className="font-bold text-lg">Solo</h3>
                <p className="text-sm text-muted-foreground">For individual contractors</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold">$10</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <ul className="space-y-2 text-sm">
                {["Unlimited clients", "11-point scoring system", "Job estimates", "Public intake forms", "Photo uploads", "All data accessible anytime"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <a href="/api/login" className="block">
                <Button variant="outline" className="w-full" data-testid="button-solo-plan">
                  Start Free Trial
                </Button>
              </a>
            </Card>
            <Card className="p-6 space-y-4 border-primary/50 relative">
              <Badge className="absolute -top-3 left-6">Most Popular</Badge>
              <div>
                <h3 className="font-bold text-lg">Business</h3>
                <p className="text-sm text-muted-foreground">For teams and growing businesses</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold">$23</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <ul className="space-y-2 text-sm">
                {["Everything in Solo", "Multiple team members", "Team qualification submissions", "Shared client database", "Business reporting", "Priority support"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <a href="/api/login" className="block">
                <Button className="w-full" data-testid="button-business-plan">
                  Start Free Trial
                </Button>
              </a>
            </Card>
          </div>
        </div>
      </section>

      <footer className="py-8 px-6 border-t">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src={logoPath} alt="BidQualify Pro" className="h-6 w-auto" />
            <span className="text-sm text-muted-foreground">BidQualify Pro</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} BidQualify Pro. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
