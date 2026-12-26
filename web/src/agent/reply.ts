/** Sentences built by code from tool data, so prices and consent wording are never invented. */
import type { Order, Preview } from '@twiggy/contracts';

const lines = (items: { quantity: number; name: string; line_total: number }[]) =>
  items.map((item) => `- ${item.quantity} × ${item.name}: ₹${item.line_total}`).join('\n');

export function previewReply(preview: Preview, hinglish: boolean): string {
  const head = hinglish
    ? `${preview.restaurant.name} se aapka order:`
    : `Your order from ${preview.restaurant.name}:`;
  const total = hinglish
    ? `Total ₹${preview.total}, cash on delivery. Delivery ${preview.delivery_address} par, lagbhag ${preview.eta_minutes} minute mein.`
    : `Total ₹${preview.total}, cash on delivery. Delivers to ${preview.delivery_address} in about ${preview.eta_minutes} minutes.`;
  const high = preview.requires_high_value_approval
    ? hinglish
      ? '\nYeh ₹2,000 se zyada hai, isliye main ek baar aur poochunga.'
      : '\nThis is above ₹2,000, so I will ask you once more.'
    : '';
  const ask = hinglish ? 'Order place kar doon? (yes / no)' : 'Shall I place it? (yes / no)';
  return `${head}\n${lines(preview.items)}\n${total}${high}\n\n${ask}`;
}

export const highValueReply = (total: number, hinglish: boolean): string =>
  hinglish
    ? `Yeh order ₹${total} ka hai, jo ₹2,000 se zyada hai. Kya aap is amount ko approve karte hain? (yes / no)`
    : `This order is ₹${total}, which is above ₹2,000. Do you approve this amount? (yes / no)`;

export const budgetReply = (total: number, limit: number, hinglish: boolean): string =>
  hinglish
    ? `Isse total ₹${total} ho jayega, aapki ₹${limit} ki limit se zyada. Phir bhi add karoon? (yes / no), ya main sasta option dhoondh doon.`
    : `That would bring the total to ₹${total}, over your ₹${limit} limit. Add it anyway? (yes / no), or I can look for something cheaper.`;

export const placedReply = (order: Order, hinglish: boolean): string =>
  hinglish
    ? `Order ho gaya! ${order.restaurant.name} se ₹${order.total} ka order, lagbhag ${order.eta_minutes} minute mein. Aap ise live track kar sakte hain.`
    : `Order placed: ₹${order.total} from ${order.restaurant.name}, arriving in about ${order.eta_minutes} minutes. You can track it live.`;

export const declinedReply = (hinglish: boolean): string =>
  hinglish
    ? 'Theek hai, order place nahi kiya. Cart waisa hi hai.'
    : 'Okay, I have not placed it. Your cart is unchanged.';

export const VAGUE_QUESTION = {
  English:
    'Happy to. Do you feel like something spicy, something light, or a particular dish or cuisine?',
  Hinglish: 'Zaroor. Kuch teekha chahiye, halka, ya koi khaas dish ya cuisine?',
  Hindi: 'ज़रूर। कुछ तीखा चाहिए, हल्का, या कोई खास डिश या क्विज़ीन?',
};
