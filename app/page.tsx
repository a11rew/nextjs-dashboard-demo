import { faker } from "@faker-js/faker";
import { codeToHtml } from "shiki";
import { Dashboard, type Order } from "./dashboard";

export const dynamic = "force-dynamic";

const SNIPPET = `export async function getOrders(region: string) {
  const res = await fetch(\`/api/orders?region=\${region}\`);
  if (!res.ok) throw new Error(res.statusText);
  return (await res.json()) as Order[];
}`;

function makeOrders(count: number): Order[] {
  faker.seed(4946);
  return Array.from({ length: count }, () => ({
    id: faker.string.uuid(),
    customer: faker.company.name(),
    region: faker.helpers.arrayElement(["EMEA", "AMER", "APAC"]),
    amount: Number(faker.finance.amount({ min: 20, max: 5000 })),
    placedAt: faker.date.recent({ days: 90 }).toISOString(),
  }));
}

export default async function Home() {
  const [codeHtml, orders] = await Promise.all([
    codeToHtml(SNIPPET, { lang: "ts", theme: "github-light" }),
    Promise.resolve(makeOrders(500)),
  ]);

  return (
    <main>
      <h1>heavy-deps</h1>
      <p>Rendered on request at {new Date().toISOString()}.</p>
      <Dashboard orders={orders} />
      <h2>Highlighted on the server</h2>
      <div dangerouslySetInnerHTML={{ __html: codeHtml }} />
    </main>
  );
}
