"use client";
import { AgentApp } from "@/components/agent/AgentApp";
import { Phone } from "@/components/ui";

// Agent phone on its own, full screen (for filming on a real phone).
export default function AgentPage() {
  return (
    <Phone bare>
      <AgentApp />
    </Phone>
  );
}
