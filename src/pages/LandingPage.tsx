import { Navbar } from "@/components/spectral/Navbar";
import { Hero } from "@/components/spectral/Hero";
import { Stats } from "@/components/spectral/Stats";
import { Features } from "@/components/spectral/Features";
import { HowItWorks } from "@/components/spectral/HowItWorks";
import { TechStack } from "@/components/spectral/TechStack";
import { LiveDemo } from "@/components/spectral/LiveDemo";
import { UseCases } from "@/components/spectral/UseCases";
import { ApiTeaser } from "@/components/spectral/ApiTeaser";
import { Footer } from "@/components/spectral/Footer";
import { useReveal } from "@/components/spectral/useReveal";
import { useEffect } from "react";

const LandingPage = () => {
  useReveal();

  useEffect(() => {
    document.title = "Spectral Integrity — Voice Firewall | Real-time Deepfake Voice Detection";
    const meta = document.querySelector('meta[name="description"]') || (() => {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      document.head.appendChild(m);
      return m;
    })();
    meta.setAttribute(
      "content",
      "Voice Firewall detects AI-generated speech in real time using MFCC spectral analysis and SVM classification. Sub-second latency, 95%+ accuracy.",
    );
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <Hero />
        <Stats />
        <Features />
        <HowItWorks />
        <TechStack />
        <LiveDemo />
        <UseCases />
        <ApiTeaser />
      </main>
      <Footer />
    </div>
  );
};

export default LandingPage;
