import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/landing/LegalDocument";

export const metadata: Metadata = {
  title: "Privacy Policy | Squareclouds Studio",
  description: "What Squareclouds Studio collects when you visit our website or order through Discord, and how we use it.",
};

const sections: LegalSection[] = [
  {
    heading: "What we collect",
    items: [
      "Website: standard server logs (IP address, browser, pages visited, time), kept for security and to keep the site running. The public website does not use advertising cookies.",
      "Orders on Discord: your Discord user ID, username and display name; your answers in the order form; the time you accepted our Terms of Service; and the messages and files you send in your order ticket.",
      "Email: what you send us at contact@squarecloudsmc.com.",
      "Payments: payments are handled by the payment provider (for example PayPal). We receive the payment confirmation, not your card details.",
    ],
  },
  {
    heading: "How we use it",
    items: [
      "To handle your order: talk with you, share your brief with the team working on it, deliver the work and keep a record of the order.",
      "Messages in your ticket are relayed to the team members working on your order. Artists do not see your Discord name; our managers do.",
      "When an order is closed, a transcript of the ticket is stored in a private archive that only our managers can see.",
    ],
  },
  {
    heading: "How long we keep it",
    items: [
      "Order records and transcripts: as long as needed for support, disputes and our accounts.",
      "Backups of our order database are kept for 7 days.",
    ],
  },
  {
    heading: "Who we share it with",
    paragraphs: [
      "Only the team members working on your order, and the services we use to run it (Discord, our hosting provider and the payment provider). We do not sell your data.",
    ],
  },
  {
    heading: "Your rights",
    paragraphs: [
      "You can ask us what we hold about you, ask for a correction, or ask us to delete it (unless we must keep it, for example for accounting). Write to contact@squarecloudsmc.com.",
    ],
  },
  {
    heading: "Changes",
    paragraphs: ["We may update this policy; the date at the top shows the latest version."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      updated="21 December 2026"
      intro={[
        "This policy explains what Squareclouds Studio (\"we\") collects when you visit squarecloudsmc.com or order from us through Discord, and how we use it.",
      ]}
      sections={sections}
    />
  );
}
