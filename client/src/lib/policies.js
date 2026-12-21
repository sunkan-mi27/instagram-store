import { CONTACT_EMAIL, WHATSAPP_DISPLAY } from "./brand";

// ---- Edit these to change the promises on the Returns page ----
const ISSUE_WINDOW = "48 hours"; // how long to report a damaged or wrong item
const RETURN_WINDOW = "7 days"; // how long to return an unworn item
// ----------------------------------------------------------------

const contact = `WhatsApp ${WHATSAPP_DISPLAY} or email ${CONTACT_EMAIL}`;

export const POLICIES = {
  delivery: {
    title: "Delivery",
    sections: [
      { h: "Where we deliver", p: ["We deliver to every state in Nigeria."] },
      {
        h: "How long it takes",
        p: ["Delivery takes 3 to 5 days from our store to your doorstep."],
      },
      {
        h: "Delivery fees",
        p: [
          "The fee depends on your state. You see it at checkout, before you pay. Lagos has our lowest fee.",
          "From time to time we offer free delivery above a certain order value. If it applies to you, checkout shows it.",
        ],
      },
      {
        h: "Pickup",
        p: [
          "You can choose pickup at checkout instead of delivery. There is no delivery fee for pickup, and we will message you on WhatsApp with the details.",
        ],
      },
      {
        h: "Staying in touch",
        p: [
          `We contact you using the phone number and email you give at checkout, so please make sure they are correct. Questions about your order? ${contact}.`,
        ],
      },
    ],
  },
  returns: {
    title: "Returns and exchanges",
    sections: [
      {
        h: "Something is not right",
        p: [
          `If your item arrives damaged, or is not what you ordered, contact us within ${ISSUE_WINDOW} of receiving it. Send photos and your order reference on ${contact}, and we will put it right.`,
        ],
      },
      {
        h: "Changed your mind",
        p: [
          `You can return an item within ${RETURN_WINDOW} of delivery if it is unworn, unwashed, and still has its tags. Contact us first so we can arrange it.`,
        ],
      },
      {
        h: "Refunds and exchanges",
        p: [
          "Once we receive and check your item, we will either exchange it (if your size or colour is available) or refund you to the way you paid.",
        ],
      },
      {
        h: "A small note on colour",
        p: [
          "Colours can look slightly different on different screens. We show our pieces as accurately as we can.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy",
    sections: [
      {
        h: "What we collect",
        p: [
          "When you order we collect your name, phone number, email, delivery address and what you bought. We use this only to process your order, deliver it, send your receipt, and contact you about it.",
        ],
      },
      {
        h: "Payments",
        p: [
          "Payments are handled by Paystack. We never see or store your card details.",
        ],
      },
      {
        h: "Who sees your information",
        p: [
          "We share only what is needed with the services that help us run the shop, such as Paystack for payment and our hosting and database providers, and with delivery partners to deliver your order. We never sell your information.",
        ],
      },
      {
        h: "Your device",
        p: [
          "Your shopping bag is saved in your browser so it is still there when you come back. Clearing your browser data removes it.",
        ],
      },
      {
        h: "Your choices",
        p: [
          `To see, correct or delete your information, contact us on ${contact}.`,
        ],
      },
    ],
  },
  terms: {
    title: "Terms of use",
    sections: [
      {
        h: "Orders",
        p: [
          "Your order is confirmed once your payment is received. Items are sold while stock lasts. If something sells out before we can ship it, we will contact you and refund you.",
        ],
      },
      {
        h: "Prices and payment",
        p: [
          "Prices are in Nigerian naira (₦). You pay securely online through Paystack.",
        ],
      },
      {
        h: "Delivery and returns",
        p: ["Our Delivery and Returns pages are part of these terms."],
      },
      {
        h: "Product information",
        p: [
          "We do our best to describe and photograph every item accurately. Small differences in colour or fit can happen.",
        ],
      },
      { h: "Questions", p: [`${contact}.`] },
    ],
  },
};
