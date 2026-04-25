import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const ApiTeaser = () => (
  <section id="api" className="py-24 sm:py-32 relative bg-background-elevated/30 border-y border-border/60">
    <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
    <div className="container mx-auto px-4 sm:px-6 relative">
      <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
        <div className="reveal">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-primary mb-4">◆ API</p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            Integrate in <span className="gradient-text">minutes</span>.
          </h2>
          <p className="mt-5 text-muted-foreground text-base sm:text-lg leading-relaxed">
            One endpoint. Sub-second responses. Drop Voice Firewall into any pipeline with a single
            <span className="font-mono text-primary"> POST</span> request.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button variant="hero" size="lg">View Full API Docs <ArrowRight /></Button>
            <Button variant="ghostNeon" size="lg">Get API Key</Button>
          </div>
        </div>

        <div className="reveal" style={{ transitionDelay: "0.15s" }}>
          <div className="relative">
            
            <div className="relative rounded-xl overflow-hidden border border-border bg-background-elevated">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-background/60">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-threat" />
                  <span className="w-2 h-2 rounded-full bg-amber-400/70" />
                  <span className="w-2 h-2 rounded-full bg-safe" />
                  <span className="ml-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    terminal — bash
                  </span>
                </div>
                <span className="font-mono text-[10px] text-primary">⌘ COPY</span>
              </div>
              <pre className="p-5 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto">
<span className="text-muted-foreground"># Send audio to the firewall</span>
{"\n"}<span className="text-primary">$</span> curl -X POST <span className="text-accent-teal">https://api.spectral.ai/predict</span> \
{"\n"}    -H <span className="text-safe">"Authorization: Bearer $KEY"</span> \
{"\n"}    -F <span className="text-safe">"audio=@call_421.wav"</span>
{"\n"}
{"\n"}<span className="text-muted-foreground"># Response</span>
{"\n"}<span className="text-foreground">{"{"}</span>
{"\n"}  <span className="text-primary">"decision"</span>:    <span className="text-threat">"BLOCK"</span>,
{"\n"}  <span className="text-primary">"confidence"</span>:  <span className="text-accent-teal">0.95</span>,
{"\n"}  <span className="text-primary">"label"</span>:       <span className="text-threat">"fake"</span>,
{"\n"}  <span className="text-primary">"latency_ms"</span>:  <span className="text-accent-teal">953</span>
{"\n"}<span className="text-foreground">{"}"}</span>
              </pre>
              {/* scanline */}
              <div
                className="absolute inset-0 pointer-events-none opacity-40"
                style={{
                  background:
                    "repeating-linear-gradient(0deg, transparent 0px, transparent 3px, hsl(189 100% 50% / 0.04) 3px, hsl(189 100% 50% / 0.04) 4px)",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);
