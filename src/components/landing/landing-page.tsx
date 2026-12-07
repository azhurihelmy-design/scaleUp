"use client";

import { SiteHeader } from "@/components/landing/site-header";
import { Hero } from "@/components/landing/hero";
import { PricingComparison } from "@/components/landing/pricing-comparison";
import { Problems } from "@/components/landing/problems";
import { HowItWorks } from "@/components/landing/how-it-works";
import { ToolsGrid } from "@/components/landing/tools-grid";
import { HppHighlight } from "@/components/landing/hpp-highlight";
import { DashboardPreview } from "@/components/landing/dashboard-preview";
import { BusinessTypes } from "@/components/landing/business-types";
import { Testimonials } from "@/components/landing/testimonials";
import { PricingCard } from "@/components/landing/pricing-card";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { SiteFooter } from "@/components/landing/site-footer";

export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 overflow-x-clip">
        <Hero />
        <PricingComparison />
        <Problems />
        <HowItWorks />
        <ToolsGrid />
        <HppHighlight />
        <DashboardPreview />
        <BusinessTypes />
        <Testimonials />
        <PricingCard />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
