import { SectionHeader } from "./Features";
import { Landmark, PhoneCall, Newspaper } from "lucide-react";

const cases = [
  {
    icon: Landmark,
    title: "Financial Fraud Prevention",
    desc: "Detect AI voice cloning in phone banking and customer verification calls before funds move.",
  },
  {
    icon: PhoneCall,
    title: "Call Center Security",
    desc: "Real-time screening of inbound calls for synthetic voice patterns before agents engage.",
  },
  {
    icon: Newspaper,
    title: "Media & Journalism",
    desc: "Verify authenticity of audio recordings and interview clips before publication.",
  },
];

export const UseCases = () => (
  <section className="py-24 sm:py-32 relative">
    <div className="container mx-auto px-4 sm:px-6">
      <SectionHeader
        eyebrow="◆ DEPLOYMENTS"
        title="Where Voice Firewall Operates"
        subtitle="Wherever a human voice carries authority — Voice Firewall verifies it."
      />

      <div className="mt-14 grid md:grid-cols-3 gap-5">
        {cases.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={c.title}
              className="reveal scan-line card-surface rounded-xl p-7 hover:border-primary/40 transition-all group"
              style={{ transitionDelay: `${i * 0.08}s` }}
            >
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/20 to-accent-teal/10 border border-primary/30 flex items-center justify-center mb-5 group-hover:glow-cyan-sm transition-all">
                <Icon size={22} className="text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold mb-2">{c.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  </section>
);
