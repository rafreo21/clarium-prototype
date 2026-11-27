// Money formatting that matches the conversation script:
// whole euros drop the cents ("€30", "€25"), others keep two ("€48.20").

const isWhole = (n) => Math.round(n * 100) % 100 === 0;

export function eur(n) {
  return isWhole(n) ? `€${Math.round(n)}` : `€${n.toFixed(2)}`;
}

// Always with cents ("€30.00"), for the money card on the decline screen,
// where the figures sit in one column.
export function eurCents(n) {
  return `€${n.toFixed(2)}`;
}

// French style for C10: "18,20 €", "25 €".
export function eurFr(n) {
  const num = isWhole(n) ? String(Math.round(n)) : n.toFixed(2).replace('.', ',');
  return `${num} €`;
}

// The overdraft example lives in data as one phrase
// ("about €0.40 if repaid in 30 days"). C3 needs its parts, so read them
// out of that phrase rather than typing the numbers again.
export function overdraftParts(d) {
  const text = d.overdraft.cost_example;
  const cost = (text.match(/€\d+(?:\.\d+)?/) || [''])[0];
  const days = (text.match(/(\d+)\s+days/) || ['', ''])[1];
  return { cost, days };
}
