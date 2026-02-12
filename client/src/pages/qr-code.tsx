import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { QrCode, Download, Copy } from "lucide-react";

export default function QRCodePage() {
  const { toast } = useToast();

  const { data: qrData, isLoading } = useQuery<{ qrDataUrl: string; publicUrl: string; token: string }>({
    queryKey: ["/api/contractor/qrcode"],
  });

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-qrcode-title">Your QR Code</h1>
        <p className="text-muted-foreground text-sm">Share this QR code so clients can submit their project details directly to you.</p>
      </div>

      <Card className="p-6 space-y-6" data-testid="card-qr-code">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Scannable QR Code</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Print this QR code on business cards, flyers, or add it to your website. When scanned, potential clients will be taken to your intake form where they can submit their project details, contact info, and photos.
        </p>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Skeleton className="h-64 w-64" />
          </div>
        ) : qrData ? (
          <div className="flex flex-col items-center gap-6">
            <div className="bg-white p-4 rounded-md border">
              <img
                src={qrData.qrDataUrl}
                alt="Your unique QR code"
                className="w-64 h-64"
                data-testid="img-qr-code"
              />
            </div>

            <div className="w-full space-y-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Public intake form link</p>
                <p className="text-sm font-mono break-all" data-testid="text-public-url">{qrData.publicUrl}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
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
                  data-testid="button-download-qr"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = qrData.qrDataUrl;
                    a.download = "bidqualifypro-qrcode.png";
                    a.click();
                  }}
                >
                  <Download className="w-4 h-4 mr-2" /> Download QR Code
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
