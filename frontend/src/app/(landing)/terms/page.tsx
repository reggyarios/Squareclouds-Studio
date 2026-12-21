import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/landing/LegalDocument";

export const metadata: Metadata = {
  title: "Terms of Service | Squareclouds Studio",
  description: "The terms that apply to commissions ordered from Squareclouds Studio.",
};

const sections: LegalSection[] = [
  {
    heading: "Orders",
    items: [
      "Orders are placed through the order panel in our Discord server. Each order gets a private ticket where you talk with our team.",
      "An order is confirmed only when our team accepts it. We may decline an order, for example when it is outside what we make or when we cannot meet the requested timeline.",
      "You can have up to 3 active orders at the same time.",
      "The deadline you choose in the form is a target. We agree the final timeline with you after we accept the order.",
    ],
  },
  {
    heading: "Price and payment",
    items: [
      "The final price is agreed in your ticket before work starts. The budget in the form is only a guide.",
      "Payment: a 50% deposit before work starts, and the remaining 50% before the final files are delivered.",
      "We send the payment details in your ticket. Fees charged by your payment provider are paid by you.",
      "Work starts after the deposit is received. Final files are delivered after full payment.",
    ],
  },
  {
    heading: "Revisions",
    items: [
      "The price includes up to 3 rounds of minor revisions within the agreed brief.",
      "Further revisions, and changes that go beyond the original brief (a new idea, a different size or style, extra assets), are charged extra. We tell you the cost before doing them.",
    ],
  },
  {
    heading: "Cancellation and refunds",
    items: [
      "Before work starts, you can cancel and receive a full refund of anything you paid.",
      "After work has started, the deposit is non-refundable, because it covers work already done and time reserved for your project.",
      "If we cancel an order ourselves, we refund the payments for work not delivered.",
      "You can request a cancellation with the \"Request cancel\" button in your ticket.",
    ],
  },
  {
    heading: "Your content and references",
    items: [
      "You confirm that you have the right to use any reference, logo, skin, text or other material you give us, and that it does not infringe anyone's rights.",
      "We do not make content that is illegal or hateful, or that copies another creator's work without permission.",
    ],
  },
  {
    heading: "Ownership and portfolio",
    items: [
      "After full payment, you receive the full rights to use the delivered work, including commercially.",
      "Until full payment is received, all rights stay with Squareclouds.",
      "We may show the work in our portfolio and on our social media, unless you ask us in writing to keep it confidential (for example under an NDA).",
      "Minecraft Marketplace content must also follow Microsoft's and Mojang's Marketplace rules; we build it to meet them.",
    ],
  },
  {
    heading: "Communication",
    items: [
      "All order communication happens in your ticket. Messages there are shared with the team working on your order.",
      "Please reply within a reasonable time. If we receive no reply for a long period, we may pause the order.",
    ],
  },
  {
    heading: "Liability",
    items: [
      "We deliver the work as agreed in your ticket. We are not responsible for problems caused by third-party platforms, game updates, server software or changes made by others after delivery.",
      "Our total liability for an order is limited to the amount you paid for that order.",
    ],
  },
  {
    heading: "Changes to these Terms",
    paragraphs: ["We may update these Terms. The version shown when you submitted an order applies to that order."],
  },
  {
    heading: "Contact and governing law",
    paragraphs: [
      "Questions about these Terms: contact@squarecloudsmc.com.",
      "These Terms are governed by the laws of the Republic of Indonesia.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      title="Terms of Service"
      updated="21 December 2026"
      intro={[
        "These Terms apply to every commission ordered from Squareclouds Studio (\"Squareclouds\", \"we\"), Medan, Indonesia, through our Discord server or by email.",
        "By pressing \"I agree to the Terms of Service & Submit\" in our order form, you (\"the client\") accept these Terms for that order.",
      ]}
      sections={sections}
    />
  );
}
